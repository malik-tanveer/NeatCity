import io
import logging
from typing import Any

import httpx
from fastapi import APIRouter, HTTPException, UploadFile, status
from PIL import Image, UnidentifiedImageError

from app.auth import CurrentUser, assert_district_access, audit
from app.core.config import settings
from app.core.firebase import bucket, db
from app.services import get_or_404, utc_now

router = APIRouter(prefix='/ai', tags=['AI waste detection and recycling'])
log = logging.getLogger(__name__)
ALLOWED_MIME = {'JPEG': 'image/jpeg', 'PNG': 'image/png', 'WEBP': 'image/webp'}


def validate_image(content: bytes, declared_type: str) -> str:
    if not content or len(content) > settings.max_upload_bytes:
        raise HTTPException(status.HTTP_413_REQUEST_ENTITY_TOO_LARGE, f'Images must be smaller than {settings.max_upload_bytes // (1024 * 1024)} MB.')
    try:
        image = Image.open(io.BytesIO(content))
        image.verify()
        image_format = image.format
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError) as exc:
        raise HTTPException(status.HTTP_415_UNSUPPORTED_MEDIA_TYPE, 'Upload a valid JPEG, PNG, or WebP image.') from exc
    actual_type = ALLOWED_MIME.get(str(image_format))
    if not actual_type or (declared_type and declared_type != actual_type):
        raise HTTPException(status.HTTP_415_UNSUPPORTED_MEDIA_TYPE, 'Upload a valid JPEG, PNG, or WebP image with a matching content type.')
    return actual_type


async def call_detection(content: bytes, content_type: str, filename: str) -> dict[str, Any]:
    if not settings.ai_model_base_url:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, 'Waste detection is not configured. Start the image-detection service and set AI_MODEL_BASE_URL.')
    try:
        headers = {'Authorization': f'Bearer {settings.ai_model_api_key}'} if settings.ai_model_api_key else None
        async with httpx.AsyncClient(timeout=httpx.Timeout(60, connect=5)) as client:
            response = await client.post(f"{settings.ai_model_base_url.rstrip('/')}/analyze", files={'file': (filename, content, content_type)}, headers=headers)
            response.raise_for_status()
            body = response.json()
    except httpx.TimeoutException as exc:
        raise HTTPException(status.HTTP_504_GATEWAY_TIMEOUT, 'Image analysis took too long. Please try again.') from exc
    except httpx.HTTPStatusError as exc:
        try:
            upstream = exc.response.json()
            detail = upstream.get('error', {}).get('message') if isinstance(upstream, dict) else None
        except ValueError:
            detail = None
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, detail or 'The configured image detection model rejected the request.') from exc
    except (httpx.HTTPError, ValueError) as exc:
        log.warning('Image detection service request failed: %s', type(exc).__name__)
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, 'Image detection service is unavailable or returned an invalid response.') from exc
    result = body.get('data') if isinstance(body, dict) else None
    if not isinstance(result, dict) or result.get('image_status') not in {'waste_detected', 'no_waste_detected'} or not isinstance(result.get('items'), list) or not isinstance(result.get('summary'), str):
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, 'Image detection service returned an invalid result.')
    return result


@router.get('/status')
async def ai_status(user: CurrentUser):
    if not settings.ai_model_base_url:
        return {'data': {'status': 'not_configured', 'adapter_reachable': False, 'key_configured': False, 'model': None}}
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(3, connect=2)) as client:
            response = await client.get(f"{settings.ai_model_base_url.rstrip('/')}/health")
            response.raise_for_status()
            body = response.json()
            info = body.get('data') if isinstance(body, dict) else {}
            status_val = info.get('status') if isinstance(info, dict) else 'unknown'
            key_ok = bool(info.get('key_configured')) if isinstance(info, dict) and 'key_configured' in info else (status_val == 'adapter_ready')
            return {
                'data': {
                    'status': 'ready' if status_val == 'adapter_ready' else status_val,
                    'adapter_reachable': True,
                    'key_configured': key_ok,
                    'model': info.get('model') if isinstance(info, dict) else None,
                    'human_verified': False,
                }
            }
    except (httpx.HTTPError, ValueError):
        return {
            'data': {
                'status': 'unreachable',
                'adapter_reachable': False,
                'key_configured': False,
                'model': None,
            }
        }


@router.post('/analyze')
async def analyze_uploaded_image(file: UploadFile, user: CurrentUser):
    content = await file.read(settings.max_upload_bytes + 1)
    content_type = validate_image(content, file.content_type or '')
    result = await call_detection(content, content_type, file.filename or 'waste-image')
    return {
        'data': {
            **result,
            'human_verified': False,
            'disclaimer': 'AI-assisted prediction for human review only. Not an official municipal decision.',
        }
    }


@router.post('/complaints/{complaint_id}/analyze')
async def analyze_complaint_image(complaint_id: str, user: CurrentUser):
    complaint = get_or_404('complaints', complaint_id, 'Complaint')
    if user.role == 'citizen' and complaint.get('reporter_uid') != user.uid:
        raise HTTPException(status.HTTP_404_NOT_FOUND, 'Complaint was not found.')
    assert_district_access(user, complaint['district'])
    image_id = str(complaint.get('image_path', ''))
    metadata = get_or_404('file_metadata', image_id, 'Complaint image')
    if metadata.get('owner_uid') != user.uid and user.role not in {'admin', 'team_leader'}:
        raise HTTPException(status.HTTP_404_NOT_FOUND, 'Complaint image was not found.')
    content = bucket().blob(metadata['storage_path']).download_as_bytes()
    content_type = validate_image(content, metadata.get('content_type', ''))
    result = await call_detection(content, content_type, image_id)
    stored = {
        **result,
        'status': 'complete',
        'human_verified': False,
        'disclaimer': 'AI-assisted prediction for human review only. Not an official municipal decision.',
        'model_version': result.get('model_version', 'configured-model'),
        'updated_at': utc_now(),
    }
    db().collection('complaints').document(complaint_id).update({'ai_analysis': stored})
    audit(user, 'complaint.ai_analysis_completed', 'complaint', complaint_id, {'model_version': stored['model_version']})
    return {'data': stored}
