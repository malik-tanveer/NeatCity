from fastapi import APIRouter, HTTPException, Query, status
from app.auth import CurrentUser, OperationalReviewer, assert_district_access, audit
from app.core.firebase import db
from app.schemas import ComplaintCreate, ComplaintEscalate, ComplaintFeedback, StatusUpdate
from app.services import get_or_404, scoped_documents, utc_now, write_notification

router = APIRouter(prefix='/complaints', tags=['Complaints'])


@router.post('', status_code=status.HTTP_201_CREATED)
def create_complaint(payload: ComplaintCreate, user: CurrentUser):
    if user.role not in {'citizen', 'admin'}:
        raise HTTPException(status.HTTP_403_FORBIDDEN, 'Only citizen or admin accounts can submit a complaint.')

    image_path = (payload.image_path or '').strip() or None
    if user.role == 'citizen' and not image_path:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, 'Upload a report photograph before submitting this complaint.')

    if image_path:
        # The uploaded image path must have been issued by the secure image endpoint for this UID.
        image = db().collection('file_metadata').document(image_path).get()
        meta = image.to_dict() or {}
        if not image.exists or meta.get('owner_uid') != user.uid or meta.get('purpose') != 'complaint':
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
    now = utc_now()
    doc = payload.model_dump()
    doc['image_path'] = image_path
    doc.update({
        'id': ref.id,
        'reporter_uid': user.uid,
        'reporter_name': user.name,
        'reporter_role': user.role,
        'status': 'submitted',
        'escalated': False,
        'supporters': 0,
        'possible_duplicate_ids': [item['id'] for item in possible_duplicates],
        'created_at': now,
        'updated_at': now,
        'history': [{'status': 'submitted', 'actor_uid': user.uid, 'actor_role': user.role, 'at': now}],
    })
    ref.set(doc)
    if image_path:
        db().collection('file_metadata').document(image_path).update({'entity_type': 'complaint', 'entity_id': ref.id, 'district': payload.district})
    audit(user, 'complaint.submitted', 'complaint', ref.id, {'district': payload.district, 'possible_duplicates': len(possible_duplicates), 'has_image': bool(image_path)})
    # Notify authorized district leads and active admins.
    leads = db().collection('users').where('role', '==', 'team_leader').where('district', '==', payload.district).where('status', '==', 'active').limit(25).get()
    for lead in leads:
        write_notification(lead.id, 'New complaint received', f'{payload.title} · {payload.district}', 'complaint_submitted', ref.id)
    if user.role != 'admin':
        admins = db().collection('users').where('role', '==', 'admin').where('status', '==', 'active').limit(10).get()
        for adm in admins:
            write_notification(adm.id, 'New complaint received', f'{payload.title} · {payload.district}', 'complaint_submitted', ref.id)
    return {'data': doc, 'possible_duplicates': possible_duplicates}


@router.get('')
def list_complaints(
    user: CurrentUser,
    district: str | None = None,
    complaint_status: str | None = Query(default=None, alias='status'),
    category: str | None = None,
    cursor: str | None = None,
    limit: int = Query(default=25, ge=1, le=100),
):
    if user.role == 'staff':
        raise HTTPException(status.HTTP_403_FORBIDDEN, 'Field staff access only assigned tasks, not district complaint lists.')

    def matches(item: dict) -> bool:
        if complaint_status and item.get('status') != complaint_status:
            return False
        if category and item.get('category') != category:
            return False
        return True

    predicate = matches if (complaint_status or category) else None
    result, next_cursor = scoped_documents('complaints', user, district, limit, cursor, predicate=predicate)
    return {'data': result, 'next_cursor': next_cursor}


@router.get('/{complaint_id}')
def get_complaint(complaint_id: str, user: CurrentUser):
    if user.role == 'staff':
        raise HTTPException(status.HTTP_403_FORBIDDEN, 'Field staff access only assigned tasks.')
    complaint = get_or_404('complaints', complaint_id, 'Complaint')
    if user.role == 'citizen' and complaint.get('reporter_uid') != user.uid:
        raise HTTPException(status.HTTP_404_NOT_FOUND, 'Complaint was not found.')
    assert_district_access(user, complaint['district'])

    # Attach linked task summary (including before/after evidence IDs) so citizens
    # and reviewers can inspect verified resolution evidence.
    linked_task = None
    tasks = list(db().collection('tasks').where('complaint_id', '==', complaint_id).limit(5).get())
    if tasks:
        tasks.sort(
            key=lambda s: (s.to_dict() or {}).get('updated_at').timestamp() if hasattr((s.to_dict() or {}).get('updated_at'), 'timestamp') else 0,
            reverse=True,
        )
        t = tasks[0].to_dict() or {}
        linked_task = {
            'id': tasks[0].id,
            'title': t.get('title', ''),
            'status': t.get('status', ''),
            'assignee_name': t.get('assignee_name') or 'Unassigned',
            'before_image_ids': t.get('before_image_ids', []),
            'after_image_ids': t.get('after_image_ids', []),
            'verified_at': t.get('verified_at'),
            'due_at': t.get('due_at'),
        }

    return {'data': {**complaint, 'linked_task': linked_task}}


@router.post('/{complaint_id}/review')
def review_complaint(complaint_id: str, payload: StatusUpdate, reviewer: OperationalReviewer):
    complaint = get_or_404('complaints', complaint_id, 'Complaint')
    assert_district_access(reviewer, complaint['district'])
    transitions = {
        'submitted': {'under_review', 'approved', 'rejected', 'more_information_required'},
        'more_information_required': {'under_review', 'approved', 'submitted', 'rejected'},
        'under_review': {'approved', 'rejected', 'more_information_required'},
        'escalated': {'under_review', 'approved', 'rejected', 'closed'},
        'approved': {'in_progress', 'closed'},
        'in_progress': {'resolved', 'closed'},
        'resolved': {'closed'},
    }
    if payload.status not in transitions.get(complaint['status'], set()):
        raise HTTPException(status.HTTP_409_CONFLICT, f"Cannot change a {complaint['status']} complaint to {payload.status}.")
    now = utc_now()
    event = {'status': payload.status, 'actor_uid': reviewer.uid, 'actor_role': reviewer.role, 'note': payload.note, 'at': now}
    updates = {'status': payload.status, 'updated_at': now, 'history': (complaint.get('history') or []) + [event]}
    if payload.status in {'approved', 'rejected', 'resolved', 'closed'}:
        updates['escalated'] = False
    db().collection('complaints').document(complaint_id).update(updates)
    write_notification(
        complaint['reporter_uid'],
        'Complaint status updated',
        f"{complaint.get('title', complaint_id)} is now {payload.status.replace('_', ' ')}.",
        'complaint_status',
        complaint_id,
    )
    audit(reviewer, 'complaint.status_changed', 'complaint', complaint_id, {'district': complaint['district'], 'from': complaint['status'], 'to': payload.status, 'note': payload.note})
    return {'data': {**complaint, **updates}}


@router.post('/{complaint_id}/escalate')
def escalate_complaint(complaint_id: str, payload: ComplaintEscalate, reviewer: OperationalReviewer):
    complaint = get_or_404('complaints', complaint_id, 'Complaint')
    assert_district_access(reviewer, complaint['district'])
    if complaint.get('status') in {'resolved', 'closed', 'rejected'}:
        raise HTTPException(status.HTTP_409_CONFLICT, 'Resolved, closed, or rejected complaints cannot be escalated.')
    now = utc_now()
    event = {'status': 'escalated', 'actor_uid': reviewer.uid, 'actor_role': reviewer.role, 'note': payload.reason, 'at': now}
    db().collection('complaints').document(complaint_id).update({
        'status': 'escalated',
        'escalated': True,
        'escalation_reason': payload.reason,
        'escalated_by_uid': reviewer.uid,
        'escalated_at': now,
        'updated_at': now,
        'history': (complaint.get('history') or []) + [event],
    })
    admins = db().collection('users').where('role', '==', 'admin').where('status', '==', 'active').limit(15).get()
    for adm in admins:
        write_notification(adm.id, 'Escalated complaint', f"{complaint.get('title', complaint_id)} ({complaint['district']}): {payload.reason[:120]}", 'complaint_escalated', complaint_id)
    audit(reviewer, 'complaint.escalated', 'complaint', complaint_id, {'district': complaint['district'], 'reason': payload.reason})
    return {'data': {'id': complaint_id, 'status': 'escalated', 'escalated': True}}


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
    new_count = int(complaint.get('supporters', 0)) + 1
    ref.update({'supporters': new_count, 'updated_at': utc_now()})
    audit(user, 'complaint.supported', 'complaint', complaint_id, {'district': complaint['district']})
    return {'data': {'id': complaint_id, 'supporters': new_count}}


@router.post('/{complaint_id}/feedback')
def feedback(complaint_id: str, payload: ComplaintFeedback, user: CurrentUser):
    complaint = get_or_404('complaints', complaint_id, 'Complaint')
    if complaint.get('reporter_uid') != user.uid:
        raise HTTPException(status.HTTP_404_NOT_FOUND, 'Complaint was not found.')
    if complaint.get('status') != 'resolved':
        raise HTTPException(status.HTTP_409_CONFLICT, 'Feedback is available after a complaint has been resolved.')
    ref = db().collection('complaints').document(complaint_id).collection('feedback').document(user.uid)
    ref.set({**payload.model_dump(), 'created_at': utc_now()})
    audit(user, 'complaint.feedback_submitted', 'complaint', complaint_id, {'rating': payload.rating, 'district': complaint['district']})
    return {'data': {'saved': True}}


@router.post('/{complaint_id}/reopen')
def reopen_complaint(complaint_id: str, user: CurrentUser):
    complaint = get_or_404('complaints', complaint_id, 'Complaint')
    if complaint.get('reporter_uid') != user.uid or complaint.get('status') != 'resolved':
        raise HTTPException(status.HTTP_409_CONFLICT, 'Only your resolved complaint can be reopened.')
    now = utc_now()
    ref = db().collection('complaints').document(complaint_id)
    ref.update({'status': 'submitted', 'updated_at': now, 'history': (complaint.get('history') or []) + [{'status': 'submitted', 'actor_uid': user.uid, 'note': 'Citizen reopened complaint', 'at': now}]})
    audit(user, 'complaint.reopened', 'complaint', complaint_id, {'district': complaint['district']})
    return {'data': {'id': complaint_id, 'status': 'submitted'}}
