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
from app.core.firebase import bucket, db
from app.services import get_or_404, utc_now

router = APIRouter(prefix='/files', tags=['Image files'])
log = logging.getLogger(__name__)
ALLOWED_FORMATS = {'JPEG': ('image/jpeg', '.jpg'), 'PNG': ('image/png', '.png'), 'WEBP': ('image/webp', '.webp')}
VIDEO_EXTENSIONS = {'.3gp', '.avi', '.m4v', '.mkv', '.mov', '.mp4', '.mpeg', '.mpg', '.webm', '.wmv'}


def storage_error(exc: Exception) -> HTTPException:
    """Return a safe, actionable response for failed Firebase Storage requests."""
    message = str(exc).lower()
    if 'accountdisabled' in message or ('billing account' in message and 'closed' in message):
        detail = (
            'Image upload is unavailable because this Firebase project billing account is closed. '
            'The image was not accepted. Ask the project owner to reactivate billing or configure '
            'a compatible image-storage provider.'
        )
    elif 'permission' in message or 'forbidden' in message or '403' in message:
        detail = (
            'Firebase Storage rejected this image upload. Check the project billing status and '
            'service-account permissions. The image was not accepted.'
        )
    else:
        detail = 'Firebase could not store or register this image. The image was not accepted; check Firebase configuration and try again.'
    log.warning('Firebase image storage request failed: %s', type(exc).__name__)
    return HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, detail)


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
    mime, ext = ALLOWED_FORMATS[image_format]
    file_id = uuid.uuid4().hex
    storage_path = f'neatcity/{user.uid}/{file_id}{ext}'
    try:
        blob = bucket().blob(storage_path)
        blob.upload_from_string(content, content_type=mime, checksum='auto')
        db().collection('file_metadata').document(file_id).set({'owner_uid': user.uid, 'district': (task or {}).get('district') or district or user.district, 'storage_path': storage_path, 'content_type': mime, 'size_bytes': len(content), 'purpose': purpose, 'created_at': utc_now(), 'entity_type': 'task' if task else None, 'entity_id': task_id if task else None})
        if task:
            field = 'before_image_ids' if purpose == 'before' else 'after_image_ids'
            db().collection('tasks').document(task_id).update({field: list(task.get(field, [])) + [file_id], 'updated_at': utc_now()})
    except HTTPException as exc:
        if exc.status_code == status.HTTP_503_SERVICE_UNAVAILABLE:
            raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, 'Image upload is unavailable because Firebase Admin credentials are missing or not configured. The image was not accepted.') from exc
        raise
    except (GoogleAPIError, GoogleAuthError, ValueError) as exc:
        raise storage_error(exc) from exc
    return {'data': {'id': file_id, 'content_type': mime, 'size_bytes': len(content), 'purpose': purpose}}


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
            # Allow staff to inspect the complaint photograph for a task assigned to them.
            tasks = db().collection('tasks').where('complaint_id', '==', entity_id).where('assignee_uid', '==', user.uid).limit(1).get()
            allowed = bool(list(tasks))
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
        data = bucket().blob(meta['storage_path']).download_as_bytes()
    except HTTPException as exc:
        if exc.status_code == status.HTTP_503_SERVICE_UNAVAILABLE:
            raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, 'Image download is unavailable because Firebase Admin credentials are missing or not configured.') from exc
        raise
    except (GoogleAPIError, GoogleAuthError, ValueError) as exc:
        log.warning('Firebase image download failed: %s', type(exc).__name__)
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, 'Firebase Storage is unavailable; this image cannot be loaded right now.') from exc
    return Response(data, media_type=meta.get('content_type', 'application/octet-stream'), headers={'Cache-Control': 'private, max-age=300', 'X-Content-Type-Options': 'nosniff'})
