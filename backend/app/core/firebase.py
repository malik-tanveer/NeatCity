import base64
import json
import logging
from pathlib import Path
from typing import Any

import firebase_admin
from firebase_admin import auth, credentials, firestore, storage
from fastapi import HTTPException, status

from app.core.config import settings

log = logging.getLogger(__name__)
_app: firebase_admin.App | None = None


def initialize_firebase() -> None:
    global _app
    if _app:
        return
    try:
        _app = firebase_admin.get_app()
        return
    except ValueError:
        pass

    options: dict[str, Any] = {}
    if settings.firebase_project_id:
        options['projectId'] = settings.firebase_project_id
    if settings.firebase_storage_bucket:
        options['storageBucket'] = settings.firebase_storage_bucket

    if settings.firebase_service_account_json_base64:
        raw = base64.b64decode(settings.firebase_service_account_json_base64)
        credential = credentials.Certificate(json.loads(raw))
    elif settings.google_application_credentials:
        credential_path = Path(settings.google_application_credentials).expanduser()
        if not credential_path.is_file():
            log.warning('Firebase Admin credential file is unavailable; protected API routes will report not configured.')
            return
        credential = credentials.Certificate(str(credential_path))
    elif settings.firebase_project_id:
        # Workload identity / Application Default Credentials for hosted deployments.
        credential = credentials.ApplicationDefault()
    else:
        log.warning('Firebase is not configured; API health and Swagger remain available.')
        return

    _app = firebase_admin.initialize_app(credential, options)


def require_firebase() -> firebase_admin.App:
    if _app is None:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, 'Firebase is not configured on this server.')
    return _app


def verify_id_token(token: str) -> dict[str, Any]:
    app = require_firebase()
    try:
        return auth.verify_id_token(token, app=app, check_revoked=True)
    except Exception as exc:
        log.info('Firebase ID token verification failed: %s', type(exc).__name__)
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, 'Invalid or expired sign-in token.', headers={'WWW-Authenticate': 'Bearer'}) from exc


def db():
    app = require_firebase()
    return firestore.client(app=app)


def bucket():
    app = require_firebase()
    return storage.bucket(app=app)
