from datetime import timezone
from typing import Annotated
from fastapi import APIRouter, Depends, HTTPException, Query, status
from firebase_admin import auth as firebase_auth

from app.auth import AdminOnly, authenticated_claims, audit
from app.core.firebase import db
from app.schemas import AccountDecision, AccountRequestCreate, RejectRequest, UserRoleUpdate
from app.services import doc_data, utc_now, write_notification

router = APIRouter(tags=['Account requests and people'])


@router.post('/account-requests', status_code=status.HTTP_201_CREATED)
def create_account_request(payload: AccountRequestCreate, claims: Annotated[dict, Depends(authenticated_claims)]):
    if not claims.get('email_verified'):
        raise HTTPException(status.HTTP_403_FORBIDDEN, 'Verify your email before requesting an operational role.')
    uid = str(claims['uid'])
    if (db().collection('users').document(uid).get()).exists:
        raise HTTPException(status.HTTP_409_CONFLICT, 'This account already has an application profile.')
    prior = list(db().collection('account_requests').where('uid', '==', uid).where('status', '==', 'pending').limit(1).get())
    if prior:
        raise HTTPException(status.HTTP_409_CONFLICT, 'You already have a pending account request.')
    request = payload.model_dump()
    request.update({'uid': uid, 'name': claims.get('name', ''), 'email': claims.get('email', ''), 'status': 'pending', 'created_at': utc_now(), 'reviewed_at': None, 'reviewed_by': None})
    ref = db().collection('account_requests').document()
    ref.set(request)
    return {'data': {'id': ref.id, 'status': 'pending'}}


@router.get('/account-requests')
def list_account_requests(_: AdminOnly, state: str = Query(default='pending', pattern='^(pending|approved|rejected|all)$'), limit: int = Query(default=30, ge=1, le=100)):
    query = db().collection('account_requests')
    if state != 'all':
        query = query.where('status', '==', state)
    docs = query.order_by('created_at', direction='DESCENDING').limit(limit).get()
    return {'data': [doc_data(item) for item in docs]}


@router.post('/account-requests/{request_id}/approve')
def approve_request(request_id: str, payload: AccountDecision, admin: AdminOnly):
    request_ref = db().collection('account_requests').document(request_id)
    snap = request_ref.get()
    if not snap.exists:
        raise HTTPException(status.HTTP_404_NOT_FOUND, 'Account request was not found.')
    req = snap.to_dict() or {}
    if req.get('status') != 'pending':
        raise HTTPException(status.HTTP_409_CONFLICT, 'This application has already been reviewed.')
    if req.get('uid') == admin.uid:
        raise HTTPException(status.HTTP_403_FORBIDDEN, 'An administrator cannot approve their own request.')
    db().collection('users').document(req['uid']).set({'uid': req['uid'], 'name': req.get('name', ''), 'email': req.get('email', ''), 'phone': req.get('phone', ''), 'role': payload.assigned_role, 'district': payload.assigned_district, 'city': 'Karachi', 'area': req.get('area', ''), 'address': '', 'status': 'active', 'created_at': req.get('created_at', utc_now()), 'updated_at': utc_now()}, merge=True)
    try:
        existing = firebase_auth.get_user(req['uid'])
        claims = dict(existing.custom_claims or {})
        claims.update({'role': payload.assigned_role, 'district': payload.assigned_district, 'account_status': 'active'})
        firebase_auth.set_custom_user_claims(req['uid'], claims)
    except Exception as exc:
        db().collection('users').document(req['uid']).update({'status': 'pending'})
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, 'Could not activate the Firebase account.') from exc
    request_ref.update({'status': 'approved', 'assigned_role': payload.assigned_role, 'assigned_district': payload.assigned_district, 'review_note': payload.note, 'reviewed_at': utc_now(), 'reviewed_by': admin.uid})
    write_notification(req['uid'], 'Account request approved', f'Your {payload.assigned_role.replace("_", " ")} access for {payload.assigned_district} is active.', 'account_approved', request_id)
    audit(admin, 'account_request.approved', 'account_request', request_id, {'role': payload.assigned_role, 'district': payload.assigned_district})
    return {'data': {'id': request_id, 'status': 'approved'}}


@router.post('/account-requests/{request_id}/reject')
def reject_request(request_id: str, payload: RejectRequest, admin: AdminOnly):
    ref = db().collection('account_requests').document(request_id)
    snap = ref.get()
    if not snap.exists:
        raise HTTPException(status.HTTP_404_NOT_FOUND, 'Account request was not found.')
    req = snap.to_dict() or {}
    if req.get('status') != 'pending':
        raise HTTPException(status.HTTP_409_CONFLICT, 'This application has already been reviewed.')
    ref.update({'status': 'rejected', 'rejection_reason': payload.reason, 'reviewed_at': utc_now(), 'reviewed_by': admin.uid})
    write_notification(req['uid'], 'Account request update', 'Your operational access request was not approved. Sign in to review the decision.', 'account_rejected', request_id)
    audit(admin, 'account_request.rejected', 'account_request', request_id, {'reason': payload.reason})
    return {'data': {'id': request_id, 'status': 'rejected'}}


@router.post('/users/{uid}/suspend')
def suspend_user(uid: str, admin: AdminOnly):
    if uid == admin.uid:
        raise HTTPException(status.HTTP_409_CONFLICT, 'You cannot suspend your own administrator account.')
    ref = db().collection('users').document(uid)
    if not ref.get().exists:
        raise HTTPException(status.HTTP_404_NOT_FOUND, 'User was not found.')
    ref.update({'status': 'suspended', 'updated_at': utc_now()})
    firebase_auth.revoke_refresh_tokens(uid)
    account = firebase_auth.get_user(uid)
    claims = dict(account.custom_claims or {})
    claims['account_status'] = 'suspended'
    firebase_auth.set_custom_user_claims(uid, claims)
    audit(admin, 'user.suspended', 'user', uid)
    return {'data': {'uid': uid, 'status': 'suspended'}}


@router.post('/users/{uid}/reactivate')
def reactivate_user(uid: str, admin: AdminOnly):
    ref = db().collection('users').document(uid)
    snap = ref.get()
    if not snap.exists:
        raise HTTPException(status.HTTP_404_NOT_FOUND, 'User was not found.')
    data = snap.to_dict() or {}
    ref.update({'status': 'active', 'updated_at': utc_now()})
    account = firebase_auth.get_user(uid)
    claims = dict(account.custom_claims or {})
    claims.update({'account_status': 'active', 'role': data.get('role'), 'district': data.get('district')})
    firebase_auth.set_custom_user_claims(uid, claims)
    audit(admin, 'user.reactivated', 'user', uid, {'district': data.get('district')})
    return {'data': {'uid': uid, 'status': 'active'}}


@router.patch('/users/{uid}')
def update_user_role_or_district(uid: str, payload: UserRoleUpdate, admin: AdminOnly):
    if uid == admin.uid:
        raise HTTPException(status.HTTP_409_CONFLICT, 'You cannot change your own administrator role here.')
    ref = db().collection('users').document(uid)
    snap = ref.get()
    if not snap.exists:
        raise HTTPException(status.HTTP_404_NOT_FOUND, 'User was not found.')
    existing = snap.to_dict() or {}
    if payload.role in {'team_leader', 'staff'} and not payload.district:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, 'Assign a Karachi district for operational roles.')
    updates = {'role': payload.role, 'district': payload.district, 'updated_at': utc_now()}
    ref.update(updates)
    try:
        account = firebase_auth.get_user(uid)
        claims = dict(account.custom_claims or {})
        claims.update({'role': payload.role, 'district': payload.district})
        firebase_auth.set_custom_user_claims(uid, claims)
        firebase_auth.revoke_refresh_tokens(uid)
    except Exception as exc:
        ref.update({'role': existing.get('role'), 'district': existing.get('district'), 'updated_at': utc_now()})
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, 'Could not sync updated permissions with Firebase Auth.') from exc
    write_notification(uid, 'Account permissions updated', f"Your role is now {payload.role.replace('_', ' ')} ({payload.district or 'Karachi'}).", 'account_updated', uid)
    audit(admin, 'user.permissions_updated', 'user', uid, {'role': payload.role, 'district': payload.district, 'note': payload.note})
    return {'data': {'uid': uid, 'role': payload.role, 'district': payload.district}}


@router.get('/users')
def list_users(admin: AdminOnly, role: str | None = None, district: str | None = None, limit: int = Query(default=50, ge=1, le=100)):
    query = db().collection('users')
    if role:
        query = query.where('role', '==', role)
    if district:
        query = query.where('district', '==', district)
    return {'data': [doc_data(item) for item in query.limit(limit).get()]}
