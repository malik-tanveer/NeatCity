from datetime import datetime, timezone
from typing import Any, Callable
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


def scoped_documents(
    collection: str,
    user: UserProfile,
    district: str | None,
    limit: int,
    cursor: str | None = None,
    predicate: Callable[[dict[str, Any]], bool] | None = None,
) -> tuple[list[dict[str, Any]], str | None]:
    """Fetch role-scoped documents ordered by created_at DESC with accurate pagination.

    When a post-fetch predicate is supplied (e.g., optional status/category filter),
    scan bounded batches so callers receive a full page and an accurate next_cursor.
    """
    if district:
        assert_district_access(user, district)

    base_query = db().collection(collection)
    if user.role != 'admin':
        if collection == 'complaints':
            if user.role == 'citizen':
                base_query = base_query.where('reporter_uid', '==', user.uid)
            elif user.district:
                base_query = base_query.where('district', '==', user.district)
        elif collection == 'tasks':
            if user.role == 'staff':
                base_query = base_query.where('assignee_uid', '==', user.uid)
            elif user.district:
                base_query = base_query.where('district', '==', user.district)
        elif user.role == 'team_leader' and user.district:
            base_query = base_query.where('district', '==', user.district)
    if district and user.role == 'admin':
        base_query = base_query.where('district', '==', district)

    ordered_query = base_query.order_by('created_at', direction='DESCENDING')
    last_snap = None
    if cursor:
        cursor_doc = db().collection(collection).document(cursor).get()
        if not cursor_doc.exists:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, 'Pagination cursor is invalid.')
        last_snap = cursor_doc

    collected: list[dict[str, Any]] = []
    batch_size = min(max(limit + 1, 25), 100) if predicate else limit + 1
    max_scans = 5 if predicate else 1

    for _ in range(max_scans):
        query = ordered_query.start_after(last_snap) if last_snap is not None else ordered_query
        snaps = list(query.limit(batch_size).get())
        if not snaps:
            break
        for snap in snaps:
            item = doc_data(snap)
            if predicate is None or predicate(item):
                collected.append(item)
                if len(collected) > limit:
                    result = collected[:limit]
                    return result, result[-1]['id']
        if len(snaps) < batch_size:
            break
        last_snap = snaps[-1]

    return collected[:limit], None


def write_notification(uid: str, title: str, body: str, kind: str, entity_id: str = '') -> None:
    db().collection('users').document(uid).collection('notifications').add({
        'title': title,
        'body': body,
        'kind': kind,
        'entity_id': entity_id,
        'read': False,
        'created_at': utc_now(),
    })


def get_or_404(collection: str, doc_id: str, label: str) -> dict[str, Any]:
    snap = db().collection(collection).document(doc_id).get()
    if not snap.exists:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f'{label} was not found.')
    return doc_data(snap)
