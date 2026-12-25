from typing import Annotated, Any
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.config import settings
from app.core.firebase import db, verify_id_token
from app.schemas import UserProfile

bearer = HTTPBearer(auto_error=False)


def authenticated_claims(credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)]) -> dict[str, Any]:
    if credentials is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, 'Sign-in is required.', headers={'WWW-Authenticate': 'Bearer'})
    return verify_id_token(credentials.credentials)


def current_user(claims: Annotated[dict[str, Any], Depends(authenticated_claims)]) -> UserProfile:
    uid = str(claims.get('uid', ''))
    if not uid:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, 'Invalid identity token.')
    # Check this before the bootstrap-admin branch too. Otherwise the first
    # admin UID could access protected routes with an unverified email token.
    if not claims.get('email_verified'):
        raise HTTPException(status.HTTP_403_FORBIDDEN, 'Verify your email address before continuing.')
    snapshot = db().collection('users').document(uid).get()
    if not snapshot.exists:
        if uid == settings.bootstrap_admin_uid and settings.bootstrap_admin_uid:
            return UserProfile(uid=uid, name=claims.get('name') or 'Bootstrap Admin', email=claims.get('email') or 'admin@invalid.local', role='admin', status='active', email_verified=bool(claims.get('email_verified')))
        raise HTTPException(status.HTTP_403_FORBIDDEN, 'Account profile has not been approved or created.')
    data = snapshot.to_dict() or {}
    if data.get('status') != 'active':
        raise HTTPException(status.HTTP_403_FORBIDDEN, 'This account is pending approval or suspended.')
    return UserProfile(uid=uid, public_code=data.get('public_code'), name=data.get('name') or claims.get('name') or '', email=data.get('email') or claims.get('email') or '', phone=data.get('phone', ''), role=data['role'], district=data.get('district'), city=data.get('city', 'Karachi'), area=data.get('area', ''), address=data.get('address', ''), status=data['status'], email_verified=bool(claims.get('email_verified')), photo_path=data.get('photo_path'))


CurrentUser = Annotated[UserProfile, Depends(current_user)]


def allow_roles(*roles: str):
    def check(user: CurrentUser) -> UserProfile:
        if user.role not in roles:
            raise HTTPException(status.HTTP_403_FORBIDDEN, 'Your account role cannot perform this action.')
        return user
    return check


AdminOnly = Annotated[UserProfile, Depends(allow_roles('admin'))]
OperationalReviewer = Annotated[UserProfile, Depends(allow_roles('admin', 'team_leader'))]


def assert_district_access(user: UserProfile, district: str) -> None:
    if user.role in {'team_leader', 'staff'} and user.district != district:
        raise HTTPException(status.HTTP_403_FORBIDDEN, 'This district is outside your assigned service area.')


def assert_staff_owns_task(user: UserProfile, task: dict[str, Any]) -> None:
    if user.role == 'staff' and task.get('assignee_uid') != user.uid:
        raise HTTPException(status.HTTP_403_FORBIDDEN, 'This task is not assigned to your account.')


def audit(actor: UserProfile, action: str, entity_type: str, entity_id: str, detail: dict[str, Any] | None = None) -> None:
    details = detail or {}
    db().collection('audit_logs').add({'actor_uid': actor.uid, 'actor_name': actor.name, 'actor_role': actor.role, 'district': details.get('district') or actor.district, 'action': action, 'entity_type': entity_type, 'entity_id': entity_id, 'detail': details, 'created_at': __import__('datetime').datetime.now(__import__('datetime').timezone.utc)})
