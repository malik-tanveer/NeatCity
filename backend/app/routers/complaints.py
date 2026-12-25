from typing import Annotated
from fastapi import APIRouter, HTTPException, Query, status
from app.auth import AdminOnly, CurrentUser, OperationalReviewer, assert_district_access, audit
from app.core.firebase import db
from app.schemas import ComplaintCreate, ComplaintFeedback, StatusUpdate
from app.services import doc_data, get_or_404, scoped_documents, utc_now, write_notification

router = APIRouter(prefix='/complaints', tags=['Complaints'])


@router.post('', status_code=status.HTTP_201_CREATED)
def create_complaint(payload: ComplaintCreate, user: CurrentUser):
    if user.role != 'citizen':
        raise HTTPException(status.HTTP_403_FORBIDDEN, 'Only citizen accounts can submit a community complaint.')
    assert_district_access(user, payload.district)
    # The uploaded image path must have been issued by the secure image endpoint for this UID.
    image = db().collection('file_metadata').document(payload.image_path).get()
    if not image.exists or (image.to_dict() or {}).get('owner_uid') != user.uid:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, 'Upload a report photograph before submitting this complaint.')
    candidates = db().collection('complaints').where('district', '==', payload.district).where('category', '==', payload.category).where('status', 'in', ['submitted', 'under_review', 'approved', 'in_progress']).limit(100).get()
    possible_duplicates = []
    for item in candidates:
        existing = item.to_dict() or {}
        lat_diff = abs(float(existing.get('latitude', 0)) - payload.latitude)
        lng_diff = abs(float(existing.get('longitude', 0)) - payload.longitude)
        if lat_diff <= 0.0005 and lng_diff <= 0.0005:
            possible_duplicates.append({'id': item.id, 'title': existing.get('title', ''), 'area': existing.get('area', ''), 'status': existing.get('status', '')})
    ref = db().collection('complaints').document()
    doc = payload.model_dump()
    doc.update({'id': ref.id, 'reporter_uid': user.uid, 'reporter_name': user.name, 'status': 'submitted', 'supporters': 0, 'possible_duplicate_ids': [item['id'] for item in possible_duplicates], 'created_at': utc_now(), 'updated_at': utc_now(), 'history': [{'status': 'submitted', 'actor_uid': user.uid, 'at': utc_now()}]})
    ref.set(doc)
    db().collection('file_metadata').document(payload.image_path).update({'entity_type': 'complaint', 'entity_id': ref.id})
    audit(user, 'complaint.submitted', 'complaint', ref.id, {'district': payload.district, 'possible_duplicates': len(possible_duplicates)})
    # Notify authorized district leads; no citizen private data is included in map/API summaries.
    leads = db().collection('users').where('role', '==', 'team_leader').where('district', '==', payload.district).where('status', '==', 'active').limit(25).get()
    for lead in leads:
        write_notification(lead.id, 'New complaint received', f'{payload.title} · {payload.district}', 'complaint_submitted', ref.id)
    return {'data': doc, 'possible_duplicates': possible_duplicates}


@router.get('')
def list_complaints(user: CurrentUser, district: str | None = None, complaint_status: str | None = Query(default=None, alias='status'), category: str | None = None, cursor: str | None = None, limit: int = Query(default=25, ge=1, le=100)):
    snapshots = scoped_documents('complaints', user, district, limit, cursor)
    result = [doc_data(item) for item in snapshots]
    if complaint_status:
        result = [item for item in result if item.get('status') == complaint_status]
    if category:
        result = [item for item in result if item.get('category') == category]
    has_more = len(result) > limit
    result = result[:limit]
    return {'data': result, 'next_cursor': result[-1]['id'] if has_more and result else None}


@router.get('/{complaint_id}')
def get_complaint(complaint_id: str, user: CurrentUser):
    complaint = get_or_404('complaints', complaint_id, 'Complaint')
    if user.role == 'citizen' and complaint.get('reporter_uid') != user.uid:
        raise HTTPException(status.HTTP_404_NOT_FOUND, 'Complaint was not found.')
    assert_district_access(user, complaint['district'])
    return {'data': complaint}


@router.post('/{complaint_id}/review')
def review_complaint(complaint_id: str, payload: StatusUpdate, reviewer: OperationalReviewer):
    complaint = get_or_404('complaints', complaint_id, 'Complaint')
    assert_district_access(reviewer, complaint['district'])
    transitions = {'submitted': {'under_review', 'rejected', 'more_information_required'}, 'more_information_required': {'submitted', 'rejected'}, 'under_review': {'approved', 'rejected', 'more_information_required'}, 'approved': {'closed'}, 'resolved': {'closed'}}
    if payload.status not in transitions.get(complaint['status'], set()):
        raise HTTPException(status.HTTP_409_CONFLICT, f"Cannot change a {complaint['status']} complaint to {payload.status}.")
    event = {'status': payload.status, 'actor_uid': reviewer.uid, 'note': payload.note, 'at': utc_now()}
    ref = db().collection('complaints').document(complaint_id)
    ref.update({'status': payload.status, 'updated_at': utc_now(), 'history': (complaint.get('history') or []) + [event]})
    write_notification(complaint['reporter_uid'], 'Complaint status updated', f"{complaint.get('title', complaint_id)} is now {payload.status.replace('_', ' ')}.", 'complaint_status', complaint_id)
    audit(reviewer, 'complaint.status_changed', 'complaint', complaint_id, {'from': complaint['status'], 'to': payload.status, 'note': payload.note})
    return {'data': {**complaint, 'status': payload.status, 'history': (complaint.get('history') or []) + [event]}}


@router.post('/{complaint_id}/support')
def support_complaint(complaint_id: str, user: CurrentUser):
    if user.role != 'citizen':
        raise HTTPException(status.HTTP_403_FORBIDDEN, 'Only citizens can support a public complaint.')
    complaint = get_or_404('complaints', complaint_id, 'Complaint')
    if complaint.get('status') in {'resolved', 'closed', 'rejected'}:
        raise HTTPException(status.HTTP_409_CONFLICT, 'This complaint is no longer open for support.')
    ref = db().collection('complaints').document(complaint_id)
    support_ref = ref.collection('supporters').document(user.uid)
    if support_ref.get().exists:
        raise HTTPException(status.HTTP_409_CONFLICT, 'You already support this complaint.')
    support_ref.set({'uid': user.uid, 'created_at': utc_now()})
    ref.update({'supporters': int(complaint.get('supporters', 0)) + 1, 'updated_at': utc_now()})
    audit(user, 'complaint.supported', 'complaint', complaint_id)
    return {'data': {'id': complaint_id, 'supporters': int(complaint.get('supporters', 0)) + 1}}


@router.post('/{complaint_id}/feedback')
def feedback(complaint_id: str, payload: ComplaintFeedback, user: CurrentUser):
    complaint = get_or_404('complaints', complaint_id, 'Complaint')
    if complaint.get('reporter_uid') != user.uid:
        raise HTTPException(status.HTTP_404_NOT_FOUND, 'Complaint was not found.')
    if complaint.get('status') != 'resolved':
        raise HTTPException(status.HTTP_409_CONFLICT, 'Feedback is available after a complaint has been resolved.')
    ref = db().collection('complaints').document(complaint_id).collection('feedback').document(user.uid)
    ref.set({**payload.model_dump(), 'created_at': utc_now()})
    audit(user, 'complaint.feedback_submitted', 'complaint', complaint_id, {'rating': payload.rating})
    return {'data': {'saved': True}}


@router.post('/{complaint_id}/reopen')
def reopen_complaint(complaint_id: str, user: CurrentUser):
    complaint = get_or_404('complaints', complaint_id, 'Complaint')
    if complaint.get('reporter_uid') != user.uid or complaint.get('status') != 'resolved':
        raise HTTPException(status.HTTP_409_CONFLICT, 'Only your resolved complaint can be reopened.')
    ref = db().collection('complaints').document(complaint_id)
    ref.update({'status': 'submitted', 'updated_at': utc_now(), 'history': (complaint.get('history') or []) + [{'status': 'submitted', 'actor_uid': user.uid, 'note': 'Citizen reopened complaint', 'at': utc_now()}]})
    audit(user, 'complaint.reopened', 'complaint', complaint_id)
    return {'data': {'id': complaint_id, 'status': 'submitted'}}
