import base64
import io
import logging
import uuid
from pathlib import Path

from fastapi import APIRouter, HTTPException, UploadFile, status
from fastapi.responses import Response
from google.api_core.exceptions import GoogleAPIError
from google.auth.exceptions import GoogleAuthError
from PIL import Image, UnidentifiedImageError

from app.auth import CurrentUser, assert_district_access, assert_staff_owns_task
from app.core.config import settings
from app.core.firebase import db
from app.services import get_or_404, utc_now

router = APIRouter(prefix='/files', tags=['Image files'])
log = logging.getLogger(__name__)
ALLOWED_FORMATS = {'JPEG': ('image/jpeg', '.jpg'), 'PNG': ('image/png', '.png'), 'WEBP': ('image/webp', '.webp')}
VIDEO_EXTENSIONS = {'.3gp', '.avi', '.m4v', '.mkv', '.mov', '.mp4', '.mpeg', '.mpg', '.webm', '.wmv'}
# Firestore document limit is 1 MiB. Keep headroom for metadata fields.
MAX_FIRESTORE_IMAGE_BYTES = 850 * 1024


def prepare_image_bytes(content: bytes, image_format: str) -> tuple[bytes, str, str]:
    """Compress/resize so the image fits in a single Firestore document (no Storage)."""
    if image_format in ALLOWED_FORMATS and len(content) <= MAX_FIRESTORE_IMAGE_BYTES:
        mime, ext = ALLOWED_FORMATS[image_format]
        return content, mime, ext

    try:
        image = Image.open(io.BytesIO(content))
        image.load()
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError) as exc:
        raise HTTPException(status.HTTP_415_UNSUPPORTED_MEDIA_TYPE, 'Upload a valid JPEG, PNG, or WebP image.') from exc

    if image.mode not in {'RGB', 'L'}:
        image = image.convert('RGB')

    max_edge = 1600
    width, height = image.size
    longest = max(width, height)
    if longest > max_edge:
        scale = max_edge / float(longest)
        image = image.resize((max(1, int(width * scale)), max(1, int(height * scale))), Image.Resampling.LANCZOS)

    for quality in (85, 75, 65, 55, 45, 35):
        buffer = io.BytesIO()
        image.save(buffer, format='JPEG', quality=quality, optimize=True)
        data = buffer.getvalue()
        if len(data) <= MAX_FIRESTORE_IMAGE_BYTES:
            return data, 'image/jpeg', '.jpg'

    raise HTTPException(
        status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
        'Image is too large to store. Use a clearer, smaller photo under 4 MB.',
    )


def load_image_bytes(meta: dict) -> bytes:
    """Read image bytes stored in Firestore (no Firebase Storage)."""
    raw = meta.get('content_bytes')
    if isinstance(raw, (bytes, bytearray)):
        return bytes(raw)
    if raw is not None and hasattr(raw, 'tobytes'):
        return raw.tobytes()

    encoded = meta.get('content_b64')
    if encoded:
        try:
            return base64.b64decode(encoded)
        except (TypeError, ValueError) as exc:
            raise HTTPException(status.HTTP_500_INTERNAL_SERVER_ERROR, 'Stored image data is unreadable.') from exc

    raise HTTPException(
        status.HTTP_503_SERVICE_UNAVAILABLE,
        'This image is unavailable. Upload a new photo — images are stored in Firestore (Firebase Storage is not used).',
    )


@router.post('/images', status_code=status.HTTP_201_CREATED)
async def upload_image(file: UploadFile, user: CurrentUser, purpose: str = 'complaint', district: str | None = None, task_id: str | None = None):
    if purpose not in {'complaint', 'before', 'after', 'profile'}:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, 'Unsupported image purpose.')
    if district:
        assert_district_access(user, district)
    task = None
    if purpose in {'before', 'after'}:
        if not task_id:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, 'A task ID is required for cleaning evidence.')
        task = get_or_404('tasks', task_id, 'Task')
        assert_district_access(user, task['district'])
        assert_staff_owns_task(user, task)
        if user.role != 'staff' or task.get('status') not in {'claimed', 'in_progress', 'rework_required'}:
            raise HTTPException(status.HTTP_409_CONFLICT, 'Evidence can only be uploaded by assigned staff during an active clean-up.')
    filename = (file.filename or '').lower()
    if (file.content_type or '').lower().startswith('video/') or Path(filename).suffix in VIDEO_EXTENSIONS:
        raise HTTPException(status.HTTP_415_UNSUPPORTED_MEDIA_TYPE, 'Video uploads are disabled. Upload JPEG, PNG, or WebP image evidence.')
    content = await file.read(settings.max_upload_bytes + 1)
    if not content or len(content) > settings.max_upload_bytes:
        raise HTTPException(status.HTTP_413_REQUEST_ENTITY_TOO_LARGE, f'Images must be smaller than {settings.max_upload_bytes // (1024 * 1024)} MB.')
    try:
        image = Image.open(io.BytesIO(content))
        image.verify()
        image_format = image.format
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError) as exc:
        raise HTTPException(status.HTTP_415_UNSUPPORTED_MEDIA_TYPE, 'Upload a valid JPEG, PNG, or WebP image.') from exc
    if image_format not in ALLOWED_FORMATS:
        raise HTTPException(status.HTTP_415_UNSUPPORTED_MEDIA_TYPE, 'Only JPEG, PNG, and WebP images are accepted.')

    stored_bytes, mime, _ext = prepare_image_bytes(content, str(image_format))
    file_id = uuid.uuid4().hex
    try:
        db().collection('file_metadata').document(file_id).set({
            'owner_uid': user.uid,
            'district': (task or {}).get('district') or district or user.district,
            'content_type': mime,
            'size_bytes': len(stored_bytes),
            'purpose': purpose,
            'storage_backend': 'firestore',
            # Raw bytes fit under the 1 MiB Firestore document limit (no Storage / Blaze needed).
            'content_bytes': stored_bytes,
            'created_at': utc_now(),
            'entity_type': 'task' if task else None,
            'entity_id': task_id if task else None,
        })
        if task:
            field = 'before_image_ids' if purpose == 'before' else 'after_image_ids'
            db().collection('tasks').document(task_id).update({field: list(task.get(field, [])) + [file_id], 'updated_at': utc_now()})
    except HTTPException:
        raise
    except (GoogleAPIError, GoogleAuthError, ValueError) as exc:
        message = str(exc).lower()
        if 'exceeds the maximum allowed size' in message or 'document too large' in message:
            raise HTTPException(
                status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                'Image is too large to store in Firestore. Use a smaller photo.',
            ) from exc
        log.warning('Firestore image save failed: %s', type(exc).__name__)
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            'Firebase could not save this image in Firestore. The image was not accepted; check Firebase configuration and try again.',
        ) from exc
    return {'data': {'id': file_id, 'content_type': mime, 'size_bytes': len(stored_bytes), 'purpose': purpose}}


@router.get('/images/{file_id}')
def download_image(file_id: str, user: CurrentUser):
    meta = get_or_404('file_metadata', file_id, 'Image')
    allowed = user.uid == meta.get('owner_uid') or user.role == 'admin'
    if not allowed and user.role == 'team_leader' and meta.get('district') == user.district:
        allowed = True
    if not allowed and user.role == 'staff':
        entity_type = meta.get('entity_type')
        entity_id = str(meta.get('entity_id') or '')
        if entity_type == 'task' and entity_id:
            task_snap = db().collection('tasks').document(entity_id).get()
            if task_snap.exists:
                allowed = (task_snap.to_dict() or {}).get('assignee_uid') == user.uid
        elif entity_type == 'complaint' and entity_id:
            # Single-field query avoids a composite index; filter assignee in memory.
            tasks = db().collection('tasks').where('complaint_id', '==', entity_id).limit(10).get()
            allowed = any((snap.to_dict() or {}).get('assignee_uid') == user.uid for snap in tasks)
    if not allowed and user.role == 'citizen' and meta.get('purpose') in {'before', 'after'} and meta.get('entity_type') == 'task':
        # Allow citizens to view before/after resolution evidence for their own complaints.
        task_id = str(meta.get('entity_id') or '')
        if task_id:
            task_snap = db().collection('tasks').document(task_id).get()
            if task_snap.exists:
                complaint_id = str((task_snap.to_dict() or {}).get('complaint_id') or '')
                if complaint_id:
                    c_snap = db().collection('complaints').document(complaint_id).get()
                    if c_snap.exists:
                        allowed = (c_snap.to_dict() or {}).get('reporter_uid') == user.uid
    if not allowed:
        raise HTTPException(status.HTTP_404_NOT_FOUND, 'Image was not found.')

    try:
        data = load_image_bytes(meta)
    except HTTPException:
        raise
    except Exception as exc:
        log.warning('Firestore image read failed: %s', type(exc).__name__)
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, 'Image could not be loaded from Firestore right now.') from exc

    return Response(
        data,
        media_type=meta.get('content_type', 'application/octet-stream'),
        headers={'Cache-Control': 'private, max-age=300', 'X-Content-Type-Options': 'nosniff'},
    )
