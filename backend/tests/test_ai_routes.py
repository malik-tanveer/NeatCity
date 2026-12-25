import asyncio
from datetime import datetime, timezone
from unittest.mock import AsyncMock, Mock, patch

import pytest
from fastapi.testclient import TestClient

from app.auth import current_user
from app.main import app
from app.routers import ai
from app.schemas import UserProfile


@pytest.fixture
def client():
    with patch('app.main.initialize_firebase'):
        client = TestClient(app)
        yield client
    app.dependency_overrides.clear()


def set_user(role: str):
    app.dependency_overrides[current_user] = lambda: UserProfile(
        uid='citizen-a', name='Ayesha', email='ayesha@example.com', role=role,
        district='Karachi East', area='Gulshan-e-Iqbal', status='active', email_verified=True,
    )


def test_personal_assistant_denies_non_citizens_before_reading_data(client):
    set_user('staff')
    with patch.object(ai, 'db') as firestore, patch.object(ai, 'call_chat_adapter', new_callable=AsyncMock) as model:
        response = client.post('/api/v1/ai/chat', json={'message': 'Show me a complaint', 'history': []})

    assert response.status_code == 403
    firestore.assert_not_called()
    model.assert_not_called()


def test_personal_assistant_uses_only_authenticated_citizen_context(client):
    set_user('citizen')
    complaint = Mock()
    complaint.id = 'mine-1'
    complaint.to_dict.return_value = {
        'title': 'Waste near my home', 'status': 'under_review', 'district': 'Karachi East',
        'area': 'Gulshan-e-Iqbal', 'created_at': datetime(2026, 1, 1, tzinfo=timezone.utc),
        'history': [{'status': 'under_review', 'note': 'Assigned for review'}],
    }
    complaint_query = Mock()
    complaint_query.where.return_value = complaint_query
    complaint_query.order_by.return_value = complaint_query
    complaint_query.limit.return_value = complaint_query
    complaint_query.get.return_value = [complaint]

    notifications_query = Mock()
    notifications_query.order_by.return_value = notifications_query
    notifications_query.limit.return_value = notifications_query
    notifications_query.get.return_value = []
    user_doc = Mock()
    user_doc.collection.return_value = notifications_query
    firestore = Mock()
    firestore.collection.side_effect = lambda name: complaint_query if name == 'complaints' else Mock(document=Mock(return_value=user_doc))

    async def answer(payload, context):
        assert context['profile']['name'] == 'Ayesha'
        assert [row['id'] for row in context['complaints']] == ['mine-1']
        return 'Your complaint is under review.'

    with patch.object(ai, 'db', return_value=firestore), patch.object(ai, 'call_chat_adapter', side_effect=answer):
        response = client.post('/api/v1/ai/chat', json={'message': 'What is my complaint status?', 'history': []})

    assert response.status_code == 200
    assert response.json()['data']['answer'] == 'Your complaint is under review.'
    complaint_query.where.assert_called_once_with('reporter_uid', '==', 'citizen-a')


def test_missing_ai_adapter_configuration_returns_503():
    async def run():
        payload = ai.AssistantChatRequest(message='How do I report waste?')
        with patch.object(ai.settings, 'ai_model_base_url', ''):
            with pytest.raises(ai.HTTPException) as error:
                await ai.call_chat_adapter(payload, {'complaints': []})
        assert error.value.status_code == 503
    asyncio.run(run())


def test_ai_analysis_rejects_invalid_file_before_provider_call(client):
    set_user('citizen')
    with patch.object(ai, 'call_detection', new_callable=AsyncMock) as model:
        response = client.post('/api/v1/ai/analyze', files={'file': ('clip.mp4', b'video', 'video/mp4')})
    assert response.status_code == 415
    model.assert_not_called()
