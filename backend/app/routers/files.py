import io
import uuid
from pathlib import Path
from fastapi import APIRouter, HTTPException, UploadFile, status
from fastapi.responses import Response
from PIL import Image, UnidentifiedImageError

from app.auth import CurrentUser, assert_district_access, assert_staff_owns_task
from app.core.config import settings
from app.core.firebase import bucket, db
from app.services import get_or_404, utc_now

router = APIRouter(prefix='/files', tags=['Image files'])
ALLOWED_FORMATS = {'JPEG': ('image/jpeg', '.jpg'), 'PNG': ('image/png', '.png'), 'WEBP': ('image/webp', '.webp')}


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
    blob = bucket().blob(storage_path)
    blob.upload_from_string(content, content_type=mime, checksum='auto')
    db().collection('file_metadata').document(file_id).set({'owner_uid': user.uid, 'district': (task or {}).get('district') or district or user.district, 'storage_path': storage_path, 'content_type': mime, 'size_bytes': len(content), 'purpose': purpose, 'created_at': utc_now(), 'entity_type': 'task' if task else None, 'entity_id': task_id if task else None})
    if task:
        field = 'before_image_ids' if purpose == 'before' else 'after_image_ids'
        db().collection('tasks').document(task_id).update({field: list(task.get(field, [])) + [file_id], 'updated_at': utc_now()})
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
    data = bucket().blob(meta['storage_path']).download_as_bytes()
    return Response(data, media_type=meta.get('content_type', 'application/octet-stream'), headers={'Cache-Control': 'private, max-age=300', 'X-Content-Type-Options': 'nosniff'})
