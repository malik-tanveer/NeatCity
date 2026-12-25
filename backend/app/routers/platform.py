from time import monotonic
from fastapi import APIRouter, HTTPException, Query, Request, status
from google.api_core.exceptions import FailedPrecondition
from app.auth import AdminOnly, CurrentUser, OperationalReviewer, assert_district_access, audit
from app.core.firebase import db
from app.schemas import ContactMessage, ContactStatusUpdate, DistrictCreate, SupportRequest, SystemSettingsUpdate
from app.services import doc_data, utc_now

router = APIRouter(tags=['Districts, maps, notifications, analytics, support'])
DISTRICTS = ['Karachi Central', 'Karachi East', 'Karachi South', 'Karachi West', 'Korangi', 'Malir', 'Keamari']
_contact_attempts: dict[str, list[float]] = {}

DEFAULT_SETTINGS = {
    'allow_citizen_registration': True,
    'ai_assistance_enabled': True,
    'invitation_expiry_days': 7,
    'maintenance_notice': '',
}


@router.get('/districts')
def districts():
    return {'data': [{'name': name, 'city': 'Karachi'} for name in DISTRICTS]}


@router.post('/districts', status_code=status.HTTP_201_CREATED)
def create_district(payload: DistrictCreate, admin: AdminOnly):
    ref = db().collection('districts').document()
    data = {'name': payload.name.strip(), 'city': payload.city.strip(), 'active': True, 'created_at': utc_now()}
    ref.set(data)
    audit(admin, 'district.created', 'district', ref.id, {'district': data['name']})
    return {'data': {'id': ref.id, **data}}


@router.get('/map/reports')
def public_map_reports(
    district: str | None = None,
    category: str | None = None,
    complaint_status: str | None = Query(default=None, alias='status'),
    limit: int = Query(default=300, ge=1, le=500),
):
    query = db().collection('complaints')
    if district:
        query = query.where('district', '==', district)
    snaps = query.limit(limit).get()
    public_status = {'submitted', 'under_review', 'approved', 'in_progress', 'resolved'}
    result = []
    for snap in snaps:
        item = snap.to_dict() or {}
        if item.get('status') not in public_status or (category and item.get('category') != category) or (complaint_status and item.get('status') != complaint_status):
            continue
        # Public map intentionally excludes reporter name, UID, contact, photos, and exact coordinates.
        result.append({
            'id': snap.id,
            'title': item.get('title', ''),
            'category': item.get('category', ''),
            'district': item.get('district', ''),
            'area': item.get('area', ''),
            'status': item.get('status', ''),
            'priority': item.get('priority', 'medium'),
            'latitude': round(float(item.get('latitude', 0)), 3),
            'longitude': round(float(item.get('longitude', 0)), 3),
        })
    return {'data': result}


@router.get('/teams/staff')
def district_staff(user: OperationalReviewer, district: str):
    assert_district_access(user, district)
    snaps = db().collection('users').where('district', '==', district).where('role', '==', 'staff').where('status', '==', 'active').limit(100).get()
    return {
        'data': [
            {
                'uid': x.id,
                'name': (x.to_dict() or {}).get('name', ''),
                'email': (x.to_dict() or {}).get('email', ''),
                'phone': (x.to_dict() or {}).get('phone', ''),
                'area': (x.to_dict() or {}).get('area', ''),
                'status': (x.to_dict() or {}).get('status', 'active'),
            }
            for x in snaps
        ]
    }


@router.get('/notifications')
def list_notifications(user: CurrentUser, unread_only: bool = False, limit: int = Query(default=30, ge=1, le=100)):
    query = db().collection('users').document(user.uid).collection('notifications')
    if unread_only:
        query = query.where('read', '==', False)
    return {'data': [doc_data(item) for item in query.order_by('created_at', direction='DESCENDING').limit(limit).get()]}


@router.post('/notifications/{notification_id}/read')
def mark_notification_read(notification_id: str, user: CurrentUser):
    ref = db().collection('users').document(user.uid).collection('notifications').document(notification_id)
    if not ref.get().exists:
        raise HTTPException(status.HTTP_404_NOT_FOUND, 'Notification was not found.')
    ref.update({'read': True, 'read_at': utc_now()})
    return {'data': {'id': notification_id, 'read': True}}


@router.post('/notifications/read-all')
def mark_all_read(user: CurrentUser):
    query = db().collection('users').document(user.uid).collection('notifications').where('read', '==', False).limit(400).get()
    batch = db().batch()
    for snap in query:
        batch.update(snap.reference, {'read': True, 'read_at': utc_now()})
    batch.commit()
    return {'data': {'updated': len(query)}}


@router.get('/analytics/overview')
def analytics(user: CurrentUser, district: str | None = None):
    if district:
        assert_district_access(user, district)

    complaint_docs = []
    if user.role != 'staff':
        complaints_query = db().collection('complaints')
        if user.role == 'citizen':
            complaints_query = complaints_query.where('reporter_uid', '==', user.uid)
        elif user.role != 'admin':
            complaints_query = complaints_query.where('district', '==', user.district)
        elif district:
            complaints_query = complaints_query.where('district', '==', district)
        complaint_docs = list(complaints_query.limit(1000).get())

    task_docs = []
    if user.role != 'citizen':
        tasks_query = db().collection('tasks')
        if user.role == 'staff':
            tasks_query = tasks_query.where('assignee_uid', '==', user.uid)
        elif user.role != 'admin':
            tasks_query = tasks_query.where('district', '==', user.district)
        elif district:
            tasks_query = tasks_query.where('district', '==', district)
        task_docs = list(tasks_query.limit(1000).get())

    complaint_counts: dict[str, int] = {}
    task_counts: dict[str, int] = {}
    by_district: dict[str, int] = {d: 0 for d in DISTRICTS} if user.role == 'admin' else {}
    by_category: dict[str, int] = {}
    escalated_total = 0

    for snap in complaint_docs:
        row = snap.to_dict() or {}
        st = str(row.get('status', 'unknown'))
        complaint_counts[st] = complaint_counts.get(st, 0) + 1
        cat = str(row.get('category', 'Other'))
        by_category[cat] = by_category.get(cat, 0) + 1
        if row.get('escalated') or st == 'escalated':
            escalated_total += 1
        if user.role == 'admin':
            dist = str(row.get('district', ''))
            if dist:
                by_district[dist] = by_district.get(dist, 0) + 1

    for snap in task_docs:
        key = str((snap.to_dict() or {}).get('status', 'unknown'))
        task_counts[key] = task_counts.get(key, 0) + 1

    return {
        'data': {
            'complaints': complaint_counts,
            'tasks': task_counts,
            'by_district': by_district,
            'by_category': by_category,
            'complaint_total': len(complaint_docs),
            'task_total': len(task_docs),
            'resolved_total': complaint_counts.get('resolved', 0),
            'escalated_total': escalated_total,
        }
    }


@router.get('/audit-logs')
def audit_logs(user: CurrentUser, district: str | None = None, limit: int = Query(default=50, ge=1, le=200)):
    query = db().collection('audit_logs')
    if user.role == 'admin':
        if district:
            query = query.where('district', '==', district)
    elif user.role == 'team_leader' and user.district:
        query = query.where('district', '==', user.district)
    else:
        query = query.where('actor_uid', '==', user.uid)
    try:
        snapshots = query.order_by('created_at', direction='DESCENDING').limit(limit).get()
    except FailedPrecondition:
        rows = [doc_data(snap) for snap in query.limit(1000).get()]
        rows.sort(key=lambda row: row.get('created_at').timestamp() if hasattr(row.get('created_at'), 'timestamp') else 0, reverse=True)
        return {'data': rows[:limit]}
    return {'data': [doc_data(snap) for snap in snapshots]}


@router.post('/contact', status_code=status.HTTP_201_CREATED)
def contact(payload: ContactMessage, request: Request):
    now = monotonic()
    client = request.client.host if request.client else 'unknown'
    recent = [stamp for stamp in _contact_attempts.get(client, []) if now - stamp < 60]
    if len(recent) >= 5:
        raise HTTPException(status_code=429, detail='Too many messages. Please wait a minute and try again.')
    recent.append(now)
    _contact_attempts[client] = recent
    if len(_contact_attempts) > 2000:
        for host, stamps in list(_contact_attempts.items()):
            if not stamps or now - stamps[-1] >= 60:
                _contact_attempts.pop(host, None)
    ref = db().collection('contact_messages').document()
    ref.set({**payload.model_dump(), 'status': 'new', 'created_at': utc_now()})
    return {'data': {'id': ref.id, 'received': True}}


@router.get('/contact')
def list_contact_messages(admin: AdminOnly, limit: int = Query(default=50, ge=1, le=200)):
    docs = list(db().collection('contact_messages').limit(limit).get())
    rows = [doc_data(snap) for snap in docs]
    rows.sort(key=lambda row: row.get('created_at').timestamp() if hasattr(row.get('created_at'), 'timestamp') else 0, reverse=True)
    return {'data': rows}


@router.patch('/contact/{message_id}')
def update_contact_status(message_id: str, payload: ContactStatusUpdate, admin: AdminOnly):
    ref = db().collection('contact_messages').document(message_id)
    if not ref.get().exists:
        raise HTTPException(status.HTTP_404_NOT_FOUND, 'Contact message was not found.')
    ref.update({'status': payload.status, 'reviewed_at': utc_now(), 'reviewed_by': admin.uid})
    audit(admin, 'contact.status_updated', 'contact_message', message_id, {'status': payload.status})
    return {'data': {'id': message_id, 'status': payload.status}}


@router.post('/support', status_code=status.HTTP_201_CREATED)
def support(payload: SupportRequest, user: CurrentUser):
    ref = db().collection('support_requests').document()
    ref.set({**payload.model_dump(), 'uid': user.uid, 'name': user.name, 'email': user.email, 'role': user.role, 'status': 'open', 'created_at': utc_now()})
    audit(user, 'support.requested', 'support_request', ref.id)
    return {'data': {'id': ref.id, 'status': 'open'}}


@router.get('/support')
def list_support_requests(user: CurrentUser, limit: int = Query(default=50, ge=1, le=100)):
    query = db().collection('support_requests')
    if user.role != 'admin':
        query = query.where('uid', '==', user.uid)
    rows = [doc_data(snap) for snap in query.limit(limit).get()]
    rows.sort(key=lambda row: row.get('created_at').timestamp() if hasattr(row.get('created_at'), 'timestamp') else 0, reverse=True)
    return {'data': rows}


@router.get('/system/settings')
def get_system_settings(admin: AdminOnly):
    snap = db().collection('system_settings').document('global').get()
    stored = snap.to_dict() if snap.exists else {}
    return {'data': {**DEFAULT_SETTINGS, **(stored or {})}}


@router.patch('/system/settings')
def update_system_settings(payload: SystemSettingsUpdate, admin: AdminOnly):
    updates = payload.model_dump(exclude_unset=True)
    if not updates:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, 'No settings changes supplied.')
    ref = db().collection('system_settings').document('global')
    ref.set({**updates, 'updated_at': utc_now(), 'updated_by': admin.uid}, merge=True)
    audit(admin, 'system.settings_updated', 'system_settings', 'global', updates)
    snap = ref.get()
    return {'data': {**DEFAULT_SETTINGS, **(snap.to_dict() or {})}}
