from typing import Any
from fastapi import APIRouter, HTTPException, Query, status
from google.cloud import firestore

from app.auth import CurrentUser, OperationalReviewer, assert_district_access, assert_staff_owns_task, audit
from app.core.firebase import db
from app.schemas import TaskAssign, TaskCreate, TaskStatusUpdate, VerificationDecision
from app.services import get_or_404, scoped_documents, utc_now, write_notification

router = APIRouter(prefix='/tasks', tags=['Cleaning tasks'])


@router.post('', status_code=status.HTTP_201_CREATED)
def create_task(payload: TaskCreate, reviewer: OperationalReviewer):
    assert_district_access(reviewer, payload.district)
    complaint = get_or_404('complaints', payload.complaint_id, 'Complaint')
    assert_district_access(reviewer, complaint['district'])
    if complaint.get('status') not in {'approved', 'in_progress'}:
        raise HTTPException(status.HTTP_409_CONFLICT, 'A cleaning task can only be created from an approved complaint.')
    if complaint.get('district') != payload.district:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, 'Task and complaint districts must match.')
    existing = list(db().collection('tasks').where('complaint_id', '==', payload.complaint_id).where('status', '!=', 'closed').limit(1).get())
    if existing:
        raise HTTPException(status.HTTP_409_CONFLICT, 'An active cleaning task already exists for this complaint.')

    now = utc_now()
    assignee_uid = None
    assignee_name = None
    task_status = 'available'
    assignment_history = []
    history = [{'status': 'available', 'actor_uid': reviewer.uid, 'at': now}]

    if payload.assignee_uid:
        staff_snap = db().collection('users').document(payload.assignee_uid).get()
        if not staff_snap.exists:
            raise HTTPException(status.HTTP_404_NOT_FOUND, 'Staff member was not found.')
        staff = staff_snap.to_dict() or {}
        if staff.get('role') != 'staff' or staff.get('status') != 'active' or staff.get('district') != payload.district:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, 'Choose an active staff member assigned to this district.')
        assignee_uid = payload.assignee_uid
        assignee_name = staff.get('name', '')
        task_status = 'assigned'
        event = {'actor_uid': reviewer.uid, 'assignee_uid': assignee_uid, 'assignee_name': assignee_name, 'at': now}
        assignment_history.append(event)
        history.append({'status': 'assigned', **event})

    ref = db().collection('tasks').document()
    task = payload.model_dump(exclude={'assignee_uid'})
    task.update({
        'id': ref.id,
        'status': task_status,
        'assignee_uid': assignee_uid,
        'assignee_name': assignee_name,
        'complaint_image_id': complaint.get('image_path'),
        'complaint_latitude': complaint.get('latitude'),
        'complaint_longitude': complaint.get('longitude'),
        'created_by': reviewer.uid,
        'created_at': now,
        'updated_at': now,
        'assignment_history': assignment_history,
        'history': history,
        'before_image_ids': [],
        'after_image_ids': [],
    })
    ref.set(task)
    if assignee_uid:
        write_notification(assignee_uid, 'New cleaning assignment', f"{payload.title} · {payload.district}", 'task_assigned', ref.id)
    audit(reviewer, 'task.created', 'task', ref.id, {'complaint_id': payload.complaint_id, 'district': payload.district, 'assignee_uid': assignee_uid})
    return {'data': task}


@router.get('')
def list_tasks(
    user: CurrentUser,
    district: str | None = None,
    task_status: str | None = Query(default=None, alias='status'),
    cursor: str | None = None,
    limit: int = Query(default=25, ge=1, le=100),
):
    if user.role == 'citizen':
        raise HTTPException(status.HTTP_403_FORBIDDEN, 'Citizens view linked progress through their own complaints.')
    predicate = (lambda item: item.get('status') == task_status) if task_status else None
    result, next_cursor = scoped_documents('tasks', user, district, limit, cursor, predicate=predicate)
    return {'data': result, 'next_cursor': next_cursor}


@router.get('/{task_id}')
def get_task(task_id: str, user: CurrentUser):
    if user.role == 'citizen':
        raise HTTPException(status.HTTP_403_FORBIDDEN, 'Citizens view linked progress through their own complaints.')
    task = get_or_404('tasks', task_id, 'Task')
    assert_district_access(user, task['district'])
    assert_staff_owns_task(user, task)

    complaint_summary = None
    complaint_id = task.get('complaint_id')
    if complaint_id:
        snap = db().collection('complaints').document(complaint_id).get()
        if snap.exists:
            c = snap.to_dict() or {}
            # Exclude reporter personal contact details from staff task views.
            complaint_summary = {
                'id': snap.id,
                'title': c.get('title', ''),
                'category': c.get('category', ''),
                'description': c.get('description', ''),
                'area': c.get('area', ''),
                'district': c.get('district', ''),
                'latitude': c.get('latitude'),
                'longitude': c.get('longitude'),
                'image_path': c.get('image_path'),
            }
    return {'data': {**task, 'complaint_summary': complaint_summary}}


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
    now = utc_now()
    ref = db().collection('tasks').document(task_id)
    event = {'actor_uid': reviewer.uid, 'assignee_uid': payload.staff_uid, 'assignee_name': staff.get('name', ''), 'at': now}
    ref.update({
        'status': 'assigned',
        'assignee_uid': payload.staff_uid,
        'assignee_name': staff.get('name', ''),
        'due_at': payload.due_at or task.get('due_at'),
        'updated_at': now,
        'assignment_history': (task.get('assignment_history') or []) + [event],
        'history': (task.get('history') or []) + [{'status': 'assigned', **event}],
    })
    write_notification(payload.staff_uid, 'New cleaning assignment', f"{task.get('title', task_id)} · {task['district']}", 'task_assigned', task_id)
    audit(reviewer, 'task.assigned', 'task', task_id, {'staff_uid': payload.staff_uid, 'district': task['district']})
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
        now = utc_now()
        tx.update(ref, {'status': 'claimed', 'updated_at': now, 'history': (task.get('history') or []) + [{'status': 'claimed', 'actor_uid': user.uid, 'at': now}]})
        return {**task, 'id': task_id, 'status': 'claimed'}

    result = accept(transaction)
    audit(user, 'task.accepted', 'task', task_id, {'district': result['district']})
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

    now = utc_now()
    event = {'status': payload.status, 'actor_uid': user.uid, 'note': payload.note, 'at': now}
    db().collection('tasks').document(task_id).update({'status': payload.status, 'updated_at': now, 'history': (task.get('history') or []) + [event]})

    # Keep linked complaint status aligned with active field work.
    if payload.status == 'in_progress' and task.get('complaint_id'):
        c_ref = db().collection('complaints').document(task['complaint_id'])
        c_snap = c_ref.get()
        if c_snap.exists:
            complaint = c_snap.to_dict() or {}
            if complaint.get('status') in {'approved', 'in_progress'}:
                c_ref.update({
                    'status': 'in_progress',
                    'updated_at': now,
                    'history': (complaint.get('history') or []) + [{'status': 'in_progress', 'actor_uid': user.uid, 'note': 'Field cleaning started', 'at': now, 'task_id': task_id}],
                })
                if complaint.get('reporter_uid'):
                    write_notification(complaint['reporter_uid'], 'Cleaning work started', complaint.get('title', task.get('title', '')), 'complaint_in_progress', task['complaint_id'])

    if payload.status == 'verification_pending':
        leaders = db().collection('users').where('role', '==', 'team_leader').where('district', '==', task['district']).where('status', '==', 'active').limit(25).get()
        for lead in leaders:
            write_notification(lead.id, 'Task needs verification', task.get('title', task_id), 'verification_required', task_id)
        admins = db().collection('users').where('role', '==', 'admin').where('status', '==', 'active').limit(10).get()
        for adm in admins:
            write_notification(adm.id, 'Task needs verification', f"{task.get('title', task_id)} · {task['district']}", 'verification_required', task_id)

    audit(user, 'task.status_changed', 'task', task_id, {'from': task['status'], 'to': payload.status, 'district': task['district']})
    return {'data': {**task, 'status': payload.status, 'history': (task.get('history') or []) + [event]}}


@router.post('/{task_id}/verify')
def verify_task(task_id: str, payload: VerificationDecision, reviewer: OperationalReviewer):
    task = get_or_404('tasks', task_id, 'Task')
    assert_district_access(reviewer, task['district'])
    if task.get('status') != 'verification_pending':
        raise HTTPException(status.HTTP_409_CONFLICT, 'This task is not awaiting verification.')
    next_status = payload.decision
    now = utc_now()
    task_ref = db().collection('tasks').document(task_id)
    complaint_ref = db().collection('complaints').document(task['complaint_id'])
    event = {'status': next_status, 'actor_uid': reviewer.uid, 'actor_role': reviewer.role, 'note': payload.note, 'at': now}
    task_ref.update({
        'status': next_status,
        'verified_by': reviewer.uid,
        'verified_at': now if next_status == 'verified' else None,
        'rework_note': payload.note if next_status == 'rework_required' else None,
        'updated_at': now,
        'history': (task.get('history') or []) + [event],
    })
    if next_status == 'verified':
        complaint = get_or_404('complaints', task['complaint_id'], 'Complaint')
        complaint_ref.update({
            'status': 'resolved',
            'resolved_at': now,
            'updated_at': now,
            'history': (complaint.get('history') or []) + [{'status': 'resolved', 'actor_uid': reviewer.uid, 'at': now, 'note': payload.note, 'task_id': task_id}],
        })
        reporter_uid = complaint.get('reporter_uid')
        if reporter_uid:
            write_notification(reporter_uid, 'Your complaint was resolved', complaint.get('title', ''), 'complaint_resolved', task['complaint_id'])
    else:
        if task.get('assignee_uid'):
            write_notification(task['assignee_uid'], 'Rework requested', payload.note, 'task_rework', task_id)
    audit(reviewer, 'task.verified' if next_status == 'verified' else 'task.rework_requested', 'task', task_id, {'note': payload.note, 'district': task['district']})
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
        now = utc_now()
        event = {'status': 'claimed', 'actor_uid': user.uid, 'at': now}
        tx.update(ref, {'status': 'claimed', 'assignee_uid': user.uid, 'assignee_name': user.name, 'updated_at': now, 'history': (task.get('history') or []) + [event]})
        return {**task, 'id': task_id, 'status': 'claimed', 'assignee_uid': user.uid, 'assignee_name': user.name}

    result = claim(transaction)
    audit(user, 'task.claimed', 'task', task_id, {'district': result['district']})
    return {'data': result}
