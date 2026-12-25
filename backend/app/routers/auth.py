import secrets
from typing import Annotated
from fastapi import APIRouter, Depends, status
from fastapi import HTTPException
from firebase_admin import firestore
from app.auth import CurrentUser, authenticated_claims
from app.core.firebase import db
from app.schemas import CitizenRegistration, ProfileUpdate
from app.services import utc_now

router = APIRouter(prefix='/auth', tags=['Authentication'])


@router.get('/me')
def me(user: CurrentUser):
    user_ref = db().collection('users').document(user.uid)
    existing = user_ref.get()
    existing_data = existing.to_dict() or {} if existing.exists else {}
    if existing_data.get('public_code'):
        return {'data': {**user.model_dump(), 'public_code': existing_data['public_code']}}

    for _ in range(5):
        code = f"NC-{secrets.token_hex(5).upper()}"
        code_ref = db().collection('public_user_codes').document(code)
        transaction = db().transaction()

        @firestore.transactional
        def reserve(tx):
            profile_snapshot = user_ref.get(transaction=tx)
            profile = profile_snapshot.to_dict() or {} if profile_snapshot.exists else {}
            if profile.get('public_code'):
                return profile['public_code']
            reservation = code_ref.get(transaction=tx)
            if reservation.exists:
                return None
            tx.set(code_ref, {'uid': user.uid, 'created_at': utc_now()})
            tx.set(user_ref, {**user.model_dump(), 'public_code': code, 'created_at': profile.get('created_at', utc_now()), 'updated_at': utc_now()}, merge=True)
            return code

        assigned_code = reserve(transaction)
        if assigned_code:
            return {'data': {**user.model_dump(), 'public_code': assigned_code}}
    raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, 'Could not assign a unique NeatCity account code. Please retry.')


@router.patch('/me')
def update_me(payload: ProfileUpdate, user: CurrentUser):
    updates = payload.model_dump(exclude_unset=True)
    if not updates:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, 'There are no profile changes to save.')
    if user.role in {'staff', 'team_leader'} and 'district' in updates:
        raise HTTPException(status.HTTP_403_FORBIDDEN, 'Your assigned district is managed by an Admin.')
    photo_id = updates.get('photo_path')
    if photo_id:
        image = db().collection('file_metadata').document(photo_id).get()
        if not image.exists or (image.to_dict() or {}).get('owner_uid') != user.uid or (image.to_dict() or {}).get('purpose') != 'profile':
            raise HTTPException(status.HTTP_400_BAD_REQUEST, 'Choose a profile image uploaded by this account.')
    db().collection('users').document(user.uid).set({**updates, 'uid': user.uid, 'email': user.email, 'role': user.role, 'status': user.status, 'updated_at': utc_now()}, merge=True)
    return {'data': {**user.model_dump(), **updates, 'updated_at': utc_now()}}


@router.post('/register/citizen', status_code=status.HTTP_201_CREATED)
def register_citizen(payload: CitizenRegistration, claims: Annotated[dict, Depends(authenticated_claims)]):
    if not claims.get('email_verified'):
        raise HTTPException(status.HTTP_403_FORBIDDEN, 'Verify your email address before activating a citizen profile.')
    uid = str(claims['uid'])
    ref = db().collection('users').document(uid)
    existing = ref.get()
    if existing.exists and (existing.to_dict() or {}).get('status') == 'active':
        return {'data': {'uid': uid, 'status': 'active'}}
    profile = payload.model_dump()
    profile.update({'uid': uid, 'email': claims.get('email', payload.email), 'role': 'citizen', 'status': 'active', 'created_at': utc_now(), 'updated_at': utc_now()})
    ref.set(profile, merge=True)
    return {'data': {'uid': uid, 'status': 'active'}}
