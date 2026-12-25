from datetime import datetime, timezone
from typing import Any
from fastapi import HTTPException, status
from app.auth import assert_district_access
from app.core.firebase import db
from app.schemas import UserProfile


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def doc_data(snapshot: Any) -> dict[str, Any]:
    value = snapshot.to_dict() or {}
    value['id'] = snapshot.id
    return value


def scoped_documents(collection: str, user: UserProfile, district: str | None, limit: int, cursor: str | None = None):
    if district:
        assert_district_access(user, district)
    query = db().collection(collection)
    if user.role != 'admin':
        if collection == 'complaints':
            if user.role == 'citizen':
                query = query.where('reporter_uid', '==', user.uid)
            elif user.district:
                query = query.where('district', '==', user.district)
        elif collection == 'tasks':
            if user.role == 'staff':
                query = query.where('assignee_uid', '==', user.uid)
            elif user.district:
                query = query.where('district', '==', user.district)
        elif user.role == 'team_leader' and user.district:
            query = query.where('district', '==', user.district)
    if district and user.role == 'admin':
        query = query.where('district', '==', district)
    if cursor:
        cursor_doc = db().collection(collection).document(cursor).get()
        if not cursor_doc.exists:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, 'Pagination cursor is invalid.')
        query = query.start_after(cursor_doc)
    return query.order_by('created_at', direction='DESCENDING').limit(limit + 1).get()


def write_notification(uid: str, title: str, body: str, kind: str, entity_id: str = '') -> None:
    db().collection('users').document(uid).collection('notifications').add({'title': title, 'body': body, 'kind': kind, 'entity_id': entity_id, 'read': False, 'created_at': utc_now()})


def get_or_404(collection: str, doc_id: str, label: str) -> dict[str, Any]:
    snap = db().collection(collection).document(doc_id).get()
    if not snap.exists:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f'{label} was not found.')
    return doc_data(snap)
