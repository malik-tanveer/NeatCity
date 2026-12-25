import io
from unittest.mock import Mock, patch

import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app.auth import current_user
from app.core import firebase
from app.main import app
from app.routers import files
from app.schemas import UserProfile


def make_png() -> bytes:
    image = Image.new('RGB', (2, 2), color='green')
    content = io.BytesIO()
    image.save(content, format='PNG')
    return content.getvalue()


@pytest.fixture
def client():
    user = UserProfile(
        uid='citizen-test',
        name='Test Citizen',
        email='citizen@example.com',
        role='citizen',
        district='Karachi East',
        status='active',
        email_verified=True,
    )
    app.dependency_overrides[current_user] = lambda: user
    try:
        # Do not initialize or contact the real Firebase project during these tests.
        with patch('app.main.initialize_firebase'):
            yield TestClient(app)
    finally:
        app.dependency_overrides.clear()


def test_valid_image_upload_saves_to_firestore_not_storage(client):
    document = Mock()
    collection = Mock()
    collection.document.return_value = document
    firestore = Mock()
    firestore.collection.return_value = collection

    with patch.object(files, 'db', return_value=firestore):
        response = client.post(
            '/api/v1/files/images?purpose=complaint&district=Karachi+East',
            files={'file': ('report.png', make_png(), 'image/png')},
        )

    assert response.status_code == 201
    assert response.json()['data']['content_type'] == 'image/png'
    document.set.assert_called_once()
    saved = document.set.call_args.args[0]
    assert saved['storage_backend'] == 'firestore'
    assert isinstance(saved['content_bytes'], (bytes, bytearray))
    assert 'storage_path' not in saved


def test_invalid_file_type_is_rejected(client):
    with patch.object(files, 'db') as firestore:
        response = client.post(
            '/api/v1/files/images?purpose=complaint&district=Karachi+East',
            files={'file': ('report.txt', b'not an image', 'text/plain')},
        )

    assert response.status_code == 415
    assert 'JPEG, PNG, or WebP' in response.json()['error']['message']
    firestore.assert_not_called()


def test_oversized_image_is_rejected(client):
    with patch.object(files.settings, 'max_upload_bytes', 16):
        response = client.post(
            '/api/v1/files/images?purpose=complaint&district=Karachi+East',
            files={'file': ('report.png', b'x' * 17, 'image/png')},
        )

    assert response.status_code == 413


def test_missing_firebase_credentials_returns_503(client):
    with patch.object(firebase, '_app', None):
        response = client.post(
            '/api/v1/files/images?purpose=complaint&district=Karachi+East',
            files={'file': ('report.png', make_png(), 'image/png')},
        )

    assert response.status_code == 503


def test_video_upload_is_rejected_before_firestore(client):
    with patch.object(files, 'db') as firestore:
        response = client.post(
            '/api/v1/files/images?purpose=complaint&district=Karachi+East',
            files={'file': ('cleanup.mp4', b'video bytes', 'video/mp4')},
        )

    assert response.status_code == 415
    assert 'Video uploads are disabled' in response.json()['error']['message']
    firestore.assert_not_called()
