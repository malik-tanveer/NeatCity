import io
import logging
from typing import Any

import httpx
from fastapi import APIRouter, HTTPException, UploadFile, status
from PIL import Image, UnidentifiedImageError

from app.auth import CurrentUser, assert_district_access, audit
from app.core.config import settings
from app.core.firebase import db
from app.routers.files import load_image_bytes
from app.schemas import AssistantChatRequest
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
        upstream_status = exc.response.status_code
        log.warning('AI adapter returned HTTP %s during image analysis', upstream_status)
        mapped_status = status.HTTP_503_SERVICE_UNAVAILABLE if upstream_status in {401, 403, 429, 503} else status.HTTP_502_BAD_GATEWAY
        raise HTTPException(mapped_status, detail or 'The configured image detection service rejected the request.') from exc
    except (httpx.HTTPError, ValueError) as exc:
        log.warning('Image detection service request failed: %s', type(exc).__name__)
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, 'Image detection service is unavailable. Start the adapter or check its configured URL.') from exc
    result = body.get('data') if isinstance(body, dict) else None
    if not isinstance(result, dict) or result.get('image_status') not in {'waste_detected', 'no_waste_detected'} or not isinstance(result.get('items'), list) or not isinstance(result.get('summary'), str):
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, 'Image detection service returned an invalid result.')
    return result


async def call_chat_adapter(payload: AssistantChatRequest, context: dict[str, Any]) -> str:
    if not settings.ai_model_base_url:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, 'The NeatCity assistant is not configured. Set AI_MODEL_BASE_URL and start the AI adapter.')
    try:
        headers = {'Authorization': f'Bearer {settings.ai_model_api_key}'} if settings.ai_model_api_key else None
        async with httpx.AsyncClient(timeout=httpx.Timeout(35, connect=5)) as client:
            response = await client.post(
                f"{settings.ai_model_base_url.rstrip('/')}/chat",
                json={'message': payload.message, 'history': [turn.model_dump() for turn in payload.history[-12:]], 'context': context},
                headers=headers,
            )
            response.raise_for_status()
            body = response.json()
    except httpx.TimeoutException as exc:
        raise HTTPException(status.HTTP_504_GATEWAY_TIMEOUT, 'The NeatCity assistant took too long to respond. Please try again.') from exc
    except httpx.HTTPStatusError as exc:
        upstream_status = exc.response.status_code
        log.warning('AI adapter returned HTTP %s during citizen chat', upstream_status)
        try:
            upstream = exc.response.json()
            detail = upstream.get('error', {}).get('message') if isinstance(upstream, dict) else None
        except ValueError:
            detail = None
        mapped_status = status.HTTP_503_SERVICE_UNAVAILABLE if upstream_status in {401, 403, 429, 503} else status.HTTP_502_BAD_GATEWAY
        raise HTTPException(mapped_status, detail or 'The configured AI assistant could not answer this request.') from exc
    except (httpx.HTTPError, ValueError) as exc:
        log.warning('Citizen AI chat request failed: %s', type(exc).__name__)
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, 'The AI assistant is unavailable. Start the adapter or check its configured URL.') from exc
    result = body.get('data') if isinstance(body, dict) else None
    answer = result.get('answer') if isinstance(result, dict) else None
    if not isinstance(answer, str) or not answer.strip():
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, 'The AI assistant returned an invalid response.')
    return answer.strip()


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
                    # /health only proves the adapter process is reachable; it does not
                    # validate provider credentials or complete a real inference call.
                    'status': 'configured_unverified' if status_val == 'adapter_ready' and key_ok else status_val,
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


@router.post('/chat')
async def citizen_assistant(payload: AssistantChatRequest, user: CurrentUser):
    if user.role != 'citizen':
        raise HTTPException(status.HTTP_403_FORBIDDEN, 'The personal assistant is available to Citizen accounts only.')

    complaint_docs = db().collection('complaints').where('reporter_uid', '==', user.uid).order_by('created_at', direction='DESCENDING').limit(20).get()
    complaints = []
    for snap in complaint_docs:
        complaint = snap.to_dict() or {}
        history = complaint.get('history') or []
        complaints.append({
            'id': snap.id,
            'title': complaint.get('title', ''),
            'status': complaint.get('status', 'unknown'),
            'district': complaint.get('district', ''),
            'area': complaint.get('area', ''),
            'created_at': complaint.get('created_at').isoformat() if hasattr(complaint.get('created_at'), 'isoformat') else None,
            'updated_at': complaint.get('updated_at').isoformat() if hasattr(complaint.get('updated_at'), 'isoformat') else None,
            'history': [
                {'status': event.get('status'), 'note': event.get('note', ''), 'at': event.get('at').isoformat() if hasattr(event.get('at'), 'isoformat') else None}
                for event in history[-12:] if isinstance(event, dict)
            ],
        })
    notification_docs = db().collection('users').document(user.uid).collection('notifications').order_by('created_at', direction='DESCENDING').limit(10).get()
    notifications = [
        {'title': (snap.to_dict() or {}).get('title', ''), 'body': (snap.to_dict() or {}).get('body', ''), 'read': bool((snap.to_dict() or {}).get('read', False))}
        for snap in notification_docs
    ]
    context = {
        'profile': {'name': user.name, 'district': user.district, 'area': user.area},
        'complaints': complaints,
        'notifications': notifications,
    }
    return {'data': {'answer': await call_chat_adapter(payload, context)}}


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
    content = load_image_bytes(metadata)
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
