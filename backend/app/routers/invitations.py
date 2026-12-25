import hashlib
import secrets
from datetime import timedelta
from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException, Query, status
from firebase_admin import auth as firebase_auth
from google.cloud import firestore

from app.auth import OperationalReviewer, authenticated_claims, audit
from app.core.config import settings
from app.core.firebase import db
from app.schemas import InvitationAccept, InvitationCreate
from app.services import doc_data, utc_now, write_notification

router = APIRouter(prefix='/invitations', tags=['Account invitations'])


def _hash_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode('utf-8')).hexdigest()


def _safe_invite(item: dict[str, Any]) -> dict[str, Any]:
    """Never expose raw tokens or token hashes in API listings."""
    return {k: v for k, v in item.items() if k != 'token_hash'}


@router.post('', status_code=status.HTTP_201_CREATED)
def create_invitation(payload: InvitationCreate, actor: OperationalReviewer):
    email_normalized = str(payload.email).strip().lower()

    # Enforce strict account creation hierarchy:
    # - Admin may invite team_leader or staff for any Karachi district.
    # - Team Leader may invite staff ONLY for their own assigned district.
    if actor.role == 'team_leader':
        if payload.role != 'staff':
            raise HTTPException(
                status.HTTP_403_FORBIDDEN,
                'Team Leaders can only invite Staff accounts, not Admin or Team Leader accounts.',
            )
        if not actor.district or payload.district != actor.district:
            raise HTTPException(
                status.HTTP_403_FORBIDDEN,
                'Team Leaders can only invite Staff members for their own assigned district.',
            )

    # Duplicate active account check in Firestore users collection
    existing_users = list(
        db().collection('users').where('email', '==', email_normalized).limit(1).get()
    )
    if existing_users:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            'An account with this email address already exists in NeatCity.',
        )

    # Duplicate pending invitation check
    existing_invites = list(
        db().collection('invitations')
        .where('email', '==', email_normalized)
        .where('status', '==', 'pending')
        .limit(1)
        .get()
    )
    if existing_invites:
        inv = existing_invites[0].to_dict() or {}
        expires_at = inv.get('expires_at')
        if expires_at is None or expires_at > utc_now():
            raise HTTPException(
                status.HTTP_409_CONFLICT,
                'A pending invitation already exists for this email address.',
            )
        existing_invites[0].reference.update({'status': 'expired', 'updated_at': utc_now()})

    raw_token = secrets.token_urlsafe(32)
    token_hash = _hash_token(raw_token)
    now = utc_now()
    expires_at = now + timedelta(days=max(1, min(settings.invitation_expiry_days, 30)))

    ref = db().collection('invitations').document()
    record = {
        'id': ref.id,
        'email': email_normalized,
        'full_name': payload.full_name.strip(),
        'role': payload.role,
        'district': payload.district,
        'note': payload.note.strip(),
        'status': 'pending',
        'token_hash': token_hash,
        'invited_by_uid': actor.uid,
        'invited_by_name': actor.name,
        'invited_by_role': actor.role,
        'created_at': now,
        'updated_at': now,
        'expires_at': expires_at,
        'accepted_by_uid': None,
        'accepted_at': None,
        'revoked_at': None,
    }
    ref.set(record)
    audit(
        actor,
        'invitation.created',
        'invitation',
        ref.id,
        {'email': email_normalized, 'role': payload.role, 'district': payload.district},
    )

    invite_url = f"{settings.frontend_app_url.rstrip('/')}/accept-invite?token={raw_token}"
    return {
        'data': {
            **_safe_invite(record),
            'invite_url': invite_url,
            'email_delivery': 'manual_link',
            'notice': 'Email delivery is not configured. Share this secure invitation link directly with the invitee before it expires.',
        }
    }


@router.get('')
def list_invitations(
    actor: OperationalReviewer,
    state: str = Query(default='all', pattern='^(pending|accepted|revoked|expired|all)$'),
    district: str | None = None,
    limit: int = Query(default=50, ge=1, le=100),
):
    query = db().collection('invitations')
    if actor.role == 'team_leader':
        if district and district != actor.district:
            raise HTTPException(status.HTTP_403_FORBIDDEN, 'This district is outside your assigned service area.')
        query = query.where('district', '==', actor.district)
    elif district:
        query = query.where('district', '==', district)

    if state != 'all':
        query = query.where('status', '==', state)

    snaps = list(query.limit(min(limit * 2, 200)).get())
    rows = []
    now = utc_now()
    for snap in snaps:
        item = doc_data(snap)
        if actor.role == 'team_leader' and item.get('role') != 'staff':
            continue
        if item.get('status') == 'pending' and item.get('expires_at') and item['expires_at'] <= now:
            item['status'] = 'expired'
        rows.append(_safe_invite(item))

    rows.sort(
        key=lambda row: row.get('created_at').timestamp() if hasattr(row.get('created_at'), 'timestamp') else 0,
        reverse=True,
    )
    return {'data': rows[:limit]}


@router.post('/{invite_id}/revoke')
def revoke_invitation(invite_id: str, actor: OperationalReviewer):
    ref = db().collection('invitations').document(invite_id)
    snap = ref.get()
    if not snap.exists:
        raise HTTPException(status.HTTP_404_NOT_FOUND, 'Invitation was not found.')
    inv = snap.to_dict() or {}

    if actor.role == 'team_leader':
        if inv.get('district') != actor.district or inv.get('role') != 'staff':
            raise HTTPException(status.HTTP_403_FORBIDDEN, 'You can only revoke Staff invitations in your assigned district.')

    if inv.get('status') != 'pending':
        raise HTTPException(status.HTTP_409_CONFLICT, 'Only pending invitations can be revoked.')

    now = utc_now()
    ref.update({'status': 'revoked', 'revoked_at': now, 'revoked_by_uid': actor.uid, 'updated_at': now})
    audit(actor, 'invitation.revoked', 'invitation', invite_id, {'district': inv.get('district'), 'email': inv.get('email')})
    return {'data': {'id': invite_id, 'status': 'revoked'}}


@router.get('/validate')
def validate_invitation(token: str = Query(min_length=20, max_length=256)):
    token_hash = _hash_token(token)
    matches = list(db().collection('invitations').where('token_hash', '==', token_hash).limit(1).get())
    if not matches:
        raise HTTPException(status.HTTP_404_NOT_FOUND, 'Invitation link is invalid or not recognized.')
    inv = matches[0].to_dict() or {}
    if inv.get('status') == 'revoked':
        raise HTTPException(status.HTTP_410_GONE, 'This invitation has been revoked by an administrator.')
    if inv.get('status') == 'accepted':
        raise HTTPException(status.HTTP_409_CONFLICT, 'This invitation has already been used.')
    expires_at = inv.get('expires_at')
    if expires_at and expires_at <= utc_now():
        matches[0].reference.update({'status': 'expired', 'updated_at': utc_now()})
        raise HTTPException(status.HTTP_410_GONE, 'This invitation link has expired. Ask your Admin or Team Leader for a new invitation.')

    return {
        'data': {
            'id': matches[0].id,
            'email': inv.get('email'),
            'full_name': inv.get('full_name', ''),
            'role': inv.get('role'),
            'district': inv.get('district'),
            'invited_by_name': inv.get('invited_by_name', ''),
            'expires_at': expires_at,
        }
    }


@router.post('/accept')
def accept_invitation(
    payload: InvitationAccept,
    claims: Annotated[dict[str, Any], Depends(authenticated_claims)],
):
    if not claims.get('email_verified'):
        raise HTTPException(status.HTTP_403_FORBIDDEN, 'Verify your email address before accepting an invitation.')

    uid = str(claims.get('uid', ''))
    user_email = str(claims.get('email', '')).strip().lower()
    if not uid or not user_email:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, 'Valid Firebase email identity is required.')

    token_hash = _hash_token(payload.token)
    matches = list(db().collection('invitations').where('token_hash', '==', token_hash).limit(1).get())
    if not matches:
        raise HTTPException(status.HTTP_404_NOT_FOUND, 'Invitation link is invalid.')

    inv_ref = matches[0].reference
    user_ref = db().collection('users').document(uid)
    now = utc_now()
    tx = db().transaction()

    @firestore.transactional
    def redeem(transaction: Any):
        snap = inv_ref.get(transaction=transaction)
        if not snap.exists:
            raise HTTPException(status.HTTP_404_NOT_FOUND, 'Invitation link is invalid.')
        inv = snap.to_dict() or {}
        if inv.get('status') != 'pending':
            raise HTTPException(status.HTTP_409_CONFLICT, f"This invitation is already {inv.get('status')}.")
        if inv.get('expires_at') and inv['expires_at'] <= now:
            transaction.update(inv_ref, {'status': 'expired', 'updated_at': now})
            raise HTTPException(status.HTTP_410_GONE, 'This invitation link has expired.')
        if str(inv.get('email', '')).strip().lower() != user_email:
            raise HTTPException(
                status.HTTP_403_FORBIDDEN,
                'Sign in with the exact email address that received this invitation.',
            )
        existing_user = user_ref.get(transaction=transaction)
        if existing_user.exists:
            raise HTTPException(status.HTTP_409_CONFLICT, 'This account already has an active NeatCity profile.')

        assigned_role = inv['role']
        assigned_district = inv['district']
        if assigned_role not in {'team_leader', 'staff'}:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, 'Invitation role is invalid.')

        profile = {
            'uid': uid,
            'name': payload.name.strip(),
            'email': user_email,
            'phone': payload.phone.strip(),
            'role': assigned_role,
            'district': assigned_district,
            'city': 'Karachi',
            'area': payload.area.strip(),
            'address': payload.address.strip(),
            'status': 'active',
            'invited_by_uid': inv.get('invited_by_uid'),
            'invitation_id': inv_ref.id,
            'created_at': now,
            'updated_at': now,
        }
        transaction.set(user_ref, profile)
        transaction.update(inv_ref, {
            'status': 'accepted',
            'accepted_by_uid': uid,
            'accepted_at': now,
            'updated_at': now,
        })
        return profile

    created_profile = redeem(tx)

    try:
        fb_user = firebase_auth.get_user(uid)
        custom_claims = dict(fb_user.custom_claims or {})
        custom_claims.update({
            'role': created_profile['role'],
            'district': created_profile['district'],
            'account_status': 'active',
        })
        firebase_auth.set_custom_user_claims(uid, custom_claims)
    except Exception as exc:
        # Roll back activation status safely if Firebase claims sync fails.
        user_ref.update({'status': 'pending', 'updated_at': utc_now()})
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            'Could not finalize Firebase account permissions. Contact an administrator.',
        ) from exc

    db().collection('audit_logs').add({
        'actor_uid': uid,
        'actor_name': created_profile['name'],
        'actor_role': created_profile['role'],
        'district': created_profile['district'],
        'action': 'invitation.accepted',
        'entity_type': 'invitation',
        'entity_id': inv_ref.id,
        'detail': {'role': created_profile['role'], 'district': created_profile['district']},
        'created_at': utc_now(),
    })
    write_notification(
        uid,
        'Welcome to NeatCity',
        f"Your {created_profile['role'].replace('_', ' ')} account for {created_profile['district']} is now active.",
        'account_approved',
        inv_ref.id,
    )
    return {'data': created_profile}
