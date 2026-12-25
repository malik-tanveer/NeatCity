from typing import Any
from fastapi import APIRouter, HTTPException, Query, status
from google.cloud import firestore

from app.auth import AdminOnly, CurrentUser, OperationalReviewer, assert_district_access, assert_staff_owns_task, audit
from app.core.firebase import db
from app.schemas import TaskAssign, TaskCreate, TaskStatusUpdate, VerificationDecision
from app.services import doc_data, get_or_404, scoped_documents, utc_now, write_notification

router = APIRouter(prefix='/tasks', tags=['Cleaning tasks'])


@router.post('', status_code=status.HTTP_201_CREATED)
def create_task(payload: TaskCreate, reviewer: OperationalReviewer):
    assert_district_access(reviewer, payload.district)
    complaint = get_or_404('complaints', payload.complaint_id, 'Complaint')
    assert_district_access(reviewer, complaint['district'])
    if complaint.get('status') != 'approved':
        raise HTTPException(status.HTTP_409_CONFLICT, 'A cleaning task can only be created from an approved complaint.')
    if complaint.get('district') != payload.district:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, 'Task and complaint districts must match.')
    existing = db().collection('tasks').where('complaint_id', '==', payload.complaint_id).where('status', '!=', 'closed').limit(1).get()
    if existing:
        raise HTTPException(status.HTTP_409_CONFLICT, 'An active cleaning task already exists for this complaint.')
    ref = db().collection('tasks').document()
    task = payload.model_dump()
    task.update({'id': ref.id, 'status': 'available', 'assignee_uid': None, 'assignee_name': None, 'created_by': reviewer.uid, 'created_at': utc_now(), 'updated_at': utc_now(), 'assignment_history': [], 'history': [{'status': 'available', 'actor_uid': reviewer.uid, 'at': utc_now()}], 'before_image_ids': [], 'after_image_ids': []})
    ref.set(task)
    audit(reviewer, 'task.created', 'task', ref.id, {'complaint_id': payload.complaint_id})
    return {'data': task}


@router.get('')
def list_tasks(user: CurrentUser, district: str | None = None, task_status: str | None = Query(default=None, alias='status'), cursor: str | None = None, limit: int = Query(default=25, ge=1, le=100)):
    snapshots = scoped_documents('tasks', user, district, limit, cursor)
    result = [doc_data(item) for item in snapshots]
    if task_status:
        result = [item for item in result if item.get('status') == task_status]
    has_more = len(result) > limit
    result = result[:limit]
    return {'data': result, 'next_cursor': result[-1]['id'] if has_more and result else None}


@router.get('/{task_id}')
def get_task(task_id: str, user: CurrentUser):
    task = get_or_404('tasks', task_id, 'Task')
    assert_district_access(user, task['district'])
    assert_staff_owns_task(user, task)
    return {'data': task}


@router.post('/{task_id}/assign')
def assign_task(task_id: str, payload: TaskAssign, reviewer: OperationalReviewer):
    task = get_or_404('tasks', task_id, 'Task')
    assert_district_access(reviewer, task['district'])
    if task.get('status') not in {'available', 'rework_required'}:
        raise HTTPException(status.HTTP_409_CONFLICT, 'This task cannot be reassigned in its current status.')
    staff_snap = db().collection('users').document(payload.staff_uid).get()
    if not staff_snap.exists:
        raise HTTPException(status.HTTP_404_NOT_FOUND, 'Staff member was not found.')
    staff = staff_snap.to_dict() or {}
    if staff.get('role') != 'staff' or staff.get('status') != 'active' or staff.get('district') != task['district']:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, 'Choose an active staff member assigned to this district.')
    ref = db().collection('tasks').document(task_id)
    event = {'actor_uid': reviewer.uid, 'assignee_uid': payload.staff_uid, 'assignee_name': staff.get('name', ''), 'at': utc_now()}
    ref.update({'status': 'assigned', 'assignee_uid': payload.staff_uid, 'assignee_name': staff.get('name', ''), 'due_at': payload.due_at or task.get('due_at'), 'updated_at': utc_now(), 'assignment_history': (task.get('assignment_history') or []) + [event], 'history': (task.get('history') or []) + [{'status': 'assigned', **event}]})
    write_notification(payload.staff_uid, 'New cleaning assignment', f"{task.get('title', task_id)} · {task['district']}", 'task_assigned', task_id)
    audit(reviewer, 'task.assigned', 'task', task_id, {'staff_uid': payload.staff_uid})
    return {'data': {**task, 'status': 'assigned', 'assignee_uid': payload.staff_uid, 'assignee_name': staff.get('name', '')}}


@router.post('/{task_id}/accept')
def accept_task(task_id: str, user: CurrentUser):
    if user.role != 'staff':
        raise HTTPException(status.HTTP_403_FORBIDDEN, 'Only assigned field staff can accept a task.')
    ref = db().collection('tasks').document(task_id)
    transaction = db().transaction()

    @firestore.transactional
    def accept(tx: Any):
        snap = ref.get(transaction=tx)
        if not snap.exists:
            raise HTTPException(status.HTTP_404_NOT_FOUND, 'Task was not found.')
        task = snap.to_dict() or {}
        assert_district_access(user, task['district'])
        if task.get('assignee_uid') != user.uid or task.get('status') != 'assigned':
            raise HTTPException(status.HTTP_409_CONFLICT, 'This task is not awaiting acceptance by your account.')
        tx.update(ref, {'status': 'claimed', 'updated_at': utc_now(), 'history': (task.get('history') or []) + [{'status': 'claimed', 'actor_uid': user.uid, 'at': utc_now()}]})
        return {**task, 'status': 'claimed'}

    result = accept(transaction)
    audit(user, 'task.accepted', 'task', task_id)
    return {'data': result}


@router.post('/{task_id}/status')
def update_task_status(task_id: str, payload: TaskStatusUpdate, user: CurrentUser):
    if user.role != 'staff':
        raise HTTPException(status.HTTP_403_FORBIDDEN, 'Operational status updates are restricted to assigned staff.')
    task = get_or_404('tasks', task_id, 'Task')
    assert_district_access(user, task['district'])
    assert_staff_owns_task(user, task)
    allowed = {'claimed': {'in_progress'}, 'rework_required': {'in_progress'}, 'in_progress': {'verification_pending'}}
    if payload.status not in allowed.get(task['status'], set()):
        raise HTTPException(status.HTTP_409_CONFLICT, f"Cannot change a {task['status']} task to {payload.status}.")
    if payload.status == 'verification_pending' and (not task.get('before_image_ids') or not task.get('after_image_ids')):
        raise HTTPException(status.HTTP_409_CONFLICT, 'Upload both before-cleaning and after-cleaning photos first.')
    event = {'status': payload.status, 'actor_uid': user.uid, 'note': payload.note, 'at': utc_now()}
    db().collection('tasks').document(task_id).update({'status': payload.status, 'updated_at': utc_now(), 'history': (task.get('history') or []) + [event]})
    if payload.status == 'verification_pending':
        leaders = db().collection('users').where('role', '==', 'team_leader').where('district', '==', task['district']).where('status', '==', 'active').limit(25).get()
        for lead in leaders:
            write_notification(lead.id, 'Task needs verification', task.get('title', task_id), 'verification_required', task_id)
    audit(user, 'task.status_changed', 'task', task_id, {'from': task['status'], 'to': payload.status})
    return {'data': {**task, 'status': payload.status, 'history': (task.get('history') or []) + [event]}}


@router.post('/{task_id}/verify')
def verify_task(task_id: str, payload: VerificationDecision, reviewer: OperationalReviewer):
    task = get_or_404('tasks', task_id, 'Task')
    assert_district_access(reviewer, task['district'])
    if task.get('status') != 'verification_pending':
        raise HTTPException(status.HTTP_409_CONFLICT, 'This task is not awaiting verification.')
    next_status = payload.decision
    task_ref = db().collection('tasks').document(task_id)
    complaint_ref = db().collection('complaints').document(task['complaint_id'])
    event = {'status': next_status, 'actor_uid': reviewer.uid, 'note': payload.note, 'at': utc_now()}
    task_ref.update({'status': next_status, 'verified_by': reviewer.uid, 'verified_at': utc_now() if next_status == 'verified' else None, 'rework_note': payload.note if next_status == 'rework_required' else None, 'updated_at': utc_now(), 'history': (task.get('history') or []) + [event]})
    if next_status == 'verified':
        complaint = get_or_404('complaints', task['complaint_id'], 'Complaint')
        complaint_ref.update({'status': 'resolved', 'resolved_at': utc_now(), 'updated_at': utc_now(), 'history': (complaint.get('history') or []) + [{'status': 'resolved', 'actor_uid': reviewer.uid, 'at': utc_now(), 'task_id': task_id}]})
        reporter_uid = complaint.get('reporter_uid')
        if reporter_uid:
            write_notification(reporter_uid, 'Your complaint was resolved', complaint.get('title', ''), 'complaint_resolved', task['complaint_id'])
    else:
        if task.get('assignee_uid'):
            write_notification(task['assignee_uid'], 'Rework requested', payload.note, 'task_rework', task_id)
    audit(reviewer, 'task.verified' if next_status == 'verified' else 'task.rework_requested', 'task', task_id, {'note': payload.note})
    return {'data': {'id': task_id, 'status': next_status}}


@router.post('/{task_id}/claim')
def claim_task(task_id: str, user: CurrentUser):
    if user.role != 'staff':
        raise HTTPException(status.HTTP_403_FORBIDDEN, 'Only field staff can claim an available task.')
    ref = db().collection('tasks').document(task_id)
    transaction = db().transaction()

    @firestore.transactional
    def claim(tx: Any):
        snap = ref.get(transaction=tx)
        if not snap.exists:
            raise HTTPException(status.HTTP_404_NOT_FOUND, 'Task was not found.')
        task = snap.to_dict() or {}
        assert_district_access(user, task['district'])
        if task.get('status') != 'available' or task.get('assignee_uid'):
            raise HTTPException(status.HTTP_409_CONFLICT, 'This task has already been claimed or assigned.')
        event = {'status': 'claimed', 'actor_uid': user.uid, 'at': utc_now()}
        tx.update(ref, {'status': 'claimed', 'assignee_uid': user.uid, 'assignee_name': user.name, 'updated_at': utc_now(), 'history': (task.get('history') or []) + [event]})
        return {**task, 'status': 'claimed', 'assignee_uid': user.uid, 'assignee_name': user.name}

    result = claim(transaction)
    audit(user, 'task.claimed', 'task', task_id)
    return {'data': result}
