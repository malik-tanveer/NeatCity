"""Comprehensive API, authorization, invitation, and full-lifecycle tests for NeatCity backend.

Run from backend/:
    .venv/Scripts/python.exe -m unittest tests/test_api_security.py -v
"""

from __future__ import annotations

import copy
import hashlib
import io
import os
import sys
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any
from unittest.mock import patch

from fastapi.testclient import TestClient
from PIL import Image

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.main import app  # noqa: E402


# ---------------------------------------------------------------------------
# Minimal in-memory Firestore / Storage / Firebase Auth fakes for isolation tests
# ---------------------------------------------------------------------------
class _FakeSnap:
    def __init__(self, doc_id: str, data: dict[str, Any] | None, ref: "_FakeDocRef"):
        self.id = doc_id
        self._data = copy.deepcopy(data) if data is not None else None
        self.reference = ref

    @property
    def exists(self) -> bool:
        return self._data is not None

    def to_dict(self) -> dict[str, Any] | None:
        return copy.deepcopy(self._data) if self._data is not None else None


class _FakeDocRef:
    def __init__(self, store: "_FakeFirestore", path: str):
        self._store = store
        self.path = path
        self.id = path.split("/")[-1]

    def get(self, transaction: Any = None) -> _FakeSnap:
        return _FakeSnap(self.id, self._store.docs.get(self.path), self)

    def set(self, data: dict[str, Any], merge: bool = False) -> None:
        if merge and self.path in self._store.docs:
            merged = copy.deepcopy(self._store.docs[self.path])
            merged.update(copy.deepcopy(data))
            self._store.docs[self.path] = merged
        else:
            self._store.docs[self.path] = copy.deepcopy(data)

    def update(self, data: dict[str, Any]) -> None:
        if self.path not in self._store.docs:
            raise KeyError(f"Missing doc: {self.path}")
        self._store.docs[self.path].update(copy.deepcopy(data))

    def collection(self, name: str) -> "_FakeCollection":
        return _FakeCollection(self._store, f"{self.path}/{name}")


class _FakeQuery:
    def __init__(
        self,
        store: "_FakeFirestore",
        prefix: str,
        filters: list[tuple[str, str, Any]] | None = None,
        order_field: str | None = None,
        order_desc: bool = False,
        limit_n: int | None = None,
        after_id: str | None = None,
    ):
        self._store = store
        self._prefix = prefix
        self._filters = list(filters or [])
        self._order_field = order_field
        self._order_desc = order_desc
        self._limit = limit_n
        self._after_id = after_id

    def where(self, field: str, op: str, value: Any) -> "_FakeQuery":
        return _FakeQuery(
            self._store, self._prefix, self._filters + [(field, op, value)],
            self._order_field, self._order_desc, self._limit, self._after_id,
        )

    def order_by(self, field: str, direction: str = "ASCENDING") -> "_FakeQuery":
        return _FakeQuery(
            self._store, self._prefix, self._filters,
            field, direction.upper().startswith("DESC"), self._limit, self._after_id,
        )

    def start_after(self, snap: _FakeSnap) -> "_FakeQuery":
        return _FakeQuery(
            self._store, self._prefix, self._filters,
            self._order_field, self._order_desc, self._limit, snap.id,
        )

    def limit(self, n: int) -> "_FakeQuery":
        return _FakeQuery(
            self._store, self._prefix, self._filters,
            self._order_field, self._order_desc, n, self._after_id,
        )

    def get(self) -> list[_FakeSnap]:
        prefix_slash = self._prefix + "/"
        depth = prefix_slash.count("/")
        snaps: list[_FakeSnap] = []
        for path, data in self._store.docs.items():
            if not path.startswith(prefix_slash) or path.count("/") != depth:
                continue
            ok = True
            for field, op, val in self._filters:
                actual = data.get(field)
                if op == "==" and actual != val:
                    ok = False
                elif op == "!=" and actual == val:
                    ok = False
                elif op == "in" and actual not in val:
                    ok = False
            if ok:
                doc_id = path.split("/")[-1]
                snaps.append(_FakeSnap(doc_id, data, _FakeDocRef(self._store, path)))
        if self._order_field:
            snaps.sort(
                key=lambda s: (s.to_dict() or {}).get(self._order_field) or datetime.min.replace(tzinfo=timezone.utc),
                reverse=self._order_desc,
            )
        if self._after_id:
            for idx, s in enumerate(snaps):
                if s.id == self._after_id:
                    snaps = snaps[idx + 1:]
                    break
        if self._limit is not None:
            snaps = snaps[:self._limit]
        return snaps


class _FakeCollection(_FakeQuery):
    def __init__(self, store: "_FakeFirestore", prefix: str):
        super().__init__(store, prefix)

    def document(self, doc_id: str | None = None) -> _FakeDocRef:
        if doc_id is None:
            self._store._seq += 1
            doc_id = f"doc_{self._store._seq}"
        return _FakeDocRef(self._store, f"{self._prefix}/{doc_id}")

    def add(self, data: dict[str, Any]) -> tuple[None, _FakeDocRef]:
        ref = self.document()
        ref.set(data)
        return None, ref


class _FakeBatch:
    def __init__(self) -> None:
        self._ops: list[tuple[_FakeDocRef, dict[str, Any]]] = []

    def update(self, ref: _FakeDocRef, data: dict[str, Any]) -> None:
        self._ops.append((ref, data))

    def commit(self) -> None:
        for ref, data in self._ops:
            ref.update(data)


class _FakeTransaction:
    _read_only = False
    _max_attempts = 1
    _id = b"fake-tx"

    def update(self, ref: _FakeDocRef, data: dict[str, Any]) -> None:
        ref.update(data)

    def set(self, ref: _FakeDocRef, data: dict[str, Any], merge: bool = False) -> None:
        ref.set(data, merge=merge)


class _FakeFirestore:
    def __init__(self) -> None:
        self.docs: dict[str, dict[str, Any]] = {}
        self._seq = 0

    def collection(self, name: str) -> _FakeCollection:
        return _FakeCollection(self, name)

    def batch(self) -> _FakeBatch:
        return _FakeBatch()

    def transaction(self) -> _FakeTransaction:
        return _FakeTransaction()


class _FakeBlob:
    def __init__(self, blobs: dict[str, bytes], path: str):
        self._blobs = blobs
        self._path = path

    def upload_from_string(self, content: bytes, content_type: str = "", checksum: str = "") -> None:
        self._blobs[self._path] = content

    def download_as_bytes(self) -> bytes:
        return self._blobs[self._path]


class _FakeBucket:
    def __init__(self) -> None:
        self.blobs: dict[str, bytes] = {}

    def blob(self, path: str) -> _FakeBlob:
        return _FakeBlob(self.blobs, path)


class _FakeFirebaseUser:
    def __init__(self, uid: str, email: str):
        self.uid = uid
        self.email = email
        self.custom_claims: dict[str, Any] = {}


def _make_png_bytes() -> bytes:
    buf = io.BytesIO()
    Image.new("RGB", (16, 16), color=(5, 150, 105)).save(buf, format="PNG")
    return buf.getvalue()


class NeatCityBackendTests(unittest.TestCase):
    def setUp(self) -> None:
        self.store = _FakeFirestore()
        self.bucket = _FakeBucket()
        self.tokens: dict[str, dict[str, Any]] = {
            "tok-admin": {"uid": "uid-admin", "email": "admin@neatcity.pk", "name": "Admin User", "email_verified": True},
            "tok-tl-east": {"uid": "uid-tl-east", "email": "tl.east@neatcity.pk", "name": "East Lead", "email_verified": True},
            "tok-tl-south": {"uid": "uid-tl-south", "email": "tl.south@neatcity.pk", "name": "South Lead", "email_verified": True},
            "tok-staff-east": {"uid": "uid-staff-east", "email": "staff.east@neatcity.pk", "name": "East Worker", "email_verified": True},
            "tok-staff-other": {"uid": "uid-staff-other", "email": "staff2.east@neatcity.pk", "name": "Other Worker", "email_verified": True},
            "tok-citizen-1": {"uid": "uid-citizen-1", "email": "c1@example.com", "name": "Citizen One", "email_verified": True},
            "tok-citizen-2": {"uid": "uid-citizen-2", "email": "c2@example.com", "name": "Citizen Two", "email_verified": True},
            "tok-invitee": {"uid": "uid-invitee", "email": "new.worker@example.com", "name": "New Worker", "email_verified": True},
            "tok-unverified": {"uid": "uid-unverified", "email": "u@example.com", "name": "Unverified", "email_verified": False},
        }
        self.fb_users = {v["uid"]: _FakeFirebaseUser(v["uid"], v["email"]) for v in self.tokens.values()}
        now = datetime.now(timezone.utc)
        seed_users = [
            ("uid-admin", "admin", None, "admin@neatcity.pk", "Admin User"),
            ("uid-tl-east", "team_leader", "Karachi East", "tl.east@neatcity.pk", "East Lead"),
            ("uid-tl-south", "team_leader", "Karachi South", "tl.south@neatcity.pk", "South Lead"),
            ("uid-staff-east", "staff", "Karachi East", "staff.east@neatcity.pk", "East Worker"),
            ("uid-staff-other", "staff", "Karachi East", "staff2.east@neatcity.pk", "Other Worker"),
            ("uid-citizen-1", "citizen", "Karachi East", "c1@example.com", "Citizen One"),
            ("uid-citizen-2", "citizen", "Karachi South", "c2@example.com", "Citizen Two"),
        ]
        for uid, role, district, email, name in seed_users:
            self.store.docs[f"users/{uid}"] = {
                "uid": uid, "role": role, "district": district, "email": email,
                "name": name, "phone": "03000000000", "city": "Karachi",
                "area": "Test Area", "address": "Street 1", "status": "active",
                "created_at": now, "updated_at": now,
            }

        def fake_verify(token: str) -> dict[str, Any]:
            if token not in self.tokens:
                from fastapi import HTTPException
                raise HTTPException(401, "Invalid or expired sign-in token.")
            return self.tokens[token]

        def fake_transactional(fn):
            def wrapper(tx):
                return fn(tx)
            return wrapper

        self.patches = [
            patch("app.core.firebase.initialize_firebase", return_value=None),
            patch("app.main.require_firebase", return_value=object()),
            patch("app.auth.verify_id_token", side_effect=fake_verify),
            patch("app.auth.db", return_value=self.store),
            patch("app.services.db", return_value=self.store),
            patch("app.routers.auth.db", return_value=self.store),
            patch("app.routers.accounts.db", return_value=self.store),
            patch("app.routers.invitations.db", return_value=self.store),
            patch("app.routers.complaints.db", return_value=self.store),
            patch("app.routers.tasks.db", return_value=self.store),
            patch("app.routers.files.db", return_value=self.store),
            patch("app.routers.platform.db", return_value=self.store),
            patch("app.routers.ai.db", return_value=self.store),
            patch("app.routers.invitations.firestore.transactional", side_effect=fake_transactional),
            patch("app.routers.tasks.firestore.transactional", side_effect=fake_transactional),
            patch("app.routers.invitations.firebase_auth.get_user", side_effect=lambda u: self.fb_users[u]),
            patch("app.routers.invitations.firebase_auth.set_custom_user_claims", side_effect=lambda u, c: setattr(self.fb_users[u], "custom_claims", c)),
            patch("app.routers.accounts.firebase_auth.get_user", side_effect=lambda u: self.fb_users[u]),
            patch("app.routers.accounts.firebase_auth.set_custom_user_claims", side_effect=lambda u, c: setattr(self.fb_users[u], "custom_claims", c)),
            patch("app.routers.accounts.firebase_auth.revoke_refresh_tokens", return_value=None),
        ]
        for p in self.patches:
            p.start()
        self.client = TestClient(app)

    def tearDown(self) -> None:
        for p in reversed(self.patches):
            p.stop()

    def _auth(self, tok: str) -> dict[str, str]:
        return {"Authorization": f"Bearer {tok}"}

    # 1. Health, root & security headers
    def test_root_health_and_security_headers(self) -> None:
        r = self.client.get("/")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.headers.get("x-content-type-options"), "nosniff")
        self.assertEqual(r.headers.get("x-frame-options"), "DENY")
        self.assertEqual(self.client.get("/health/").status_code, 200)
        self.assertEqual(self.client.get("/health/").json()["data"]["status"], "alive")
        self.assertEqual(self.client.get("/health/live").status_code, 200)
        self.assertEqual(self.client.get("/health/ready").status_code, 200)
        self.assertEqual(len(self.client.get("/api/v1/districts").json()["data"]), 7)

    # 2. Authentication checks
    def test_auth_missing_invalid_and_unverified(self) -> None:
        self.assertEqual(self.client.get("/api/v1/auth/me").status_code, 401)
        self.assertEqual(self.client.get("/api/v1/auth/me", headers=self._auth("bad")).status_code, 401)
        self.assertEqual(self.client.get("/api/v1/auth/me", headers=self._auth("tok-unverified")).status_code, 403)

    # 3. Complete End-to-End Lifecycle + Evidence Visibility + Feedback
    def test_full_complaint_to_resolution_lifecycle(self) -> None:
        png = _make_png_bytes()
        # Citizen uploads complaint image
        up = self.client.post(
            "/api/v1/files/images?purpose=complaint&district=Karachi+East",
            files={"file": ("pile.png", png, "image/png")},
            headers=self._auth("tok-citizen-1"),
        )
        self.assertEqual(up.status_code, 201)
        img_id = up.json()["data"]["id"]

        # Citizen submits complaint
        comp = self.client.post(
            "/api/v1/complaints",
            json={
                "title": "Garbage pile near park gate",
                "description": "Mixed household waste left blocking the footpath since morning.",
                "category": "Mixed waste",
                "district": "Karachi East",
                "area": "Gulshan-e-Iqbal Block 7",
                "latitude": 24.927,
                "longitude": 67.083,
                "image_path": img_id,
                "priority": "high",
            },
            headers=self._auth("tok-citizen-1"),
        )
        self.assertEqual(comp.status_code, 201)
        cid = comp.json()["data"]["id"]

        # Isolation: Citizen 2 CANNOT read Citizen 1's complaint
        self.assertEqual(self.client.get(f"/api/v1/complaints/{cid}", headers=self._auth("tok-citizen-2")).status_code, 404)
        # Isolation: South Team Leader CANNOT read East complaint
        self.assertEqual(self.client.get(f"/api/v1/complaints/{cid}", headers=self._auth("tok-tl-south")).status_code, 403)
        # Isolation: Staff CANNOT read raw district complaints list
        self.assertEqual(self.client.get("/api/v1/complaints", headers=self._auth("tok-staff-east")).status_code, 403)

        # East Team Leader reviews and approves complaint
        r = self.client.post(
            f"/api/v1/complaints/{cid}/review",
            json={"status": "under_review", "note": "Inspecting photo"},
            headers=self._auth("tok-tl-east"),
        )
        self.assertEqual(r.status_code, 200)
        r = self.client.post(
            f"/api/v1/complaints/{cid}/review",
            json={"status": "approved", "note": "Valid waste report"},
            headers=self._auth("tok-tl-east"),
        )
        self.assertEqual(r.status_code, 200)

        # Team Leader creates & directly assigns task to East Worker
        t = self.client.post(
            "/api/v1/tasks",
            json={
                "complaint_id": cid,
                "title": "Clear park gate waste",
                "district": "Karachi East",
                "area": "Gulshan-e-Iqbal Block 7",
                "priority": "high",
                "assignee_uid": "uid-staff-east",
            },
            headers=self._auth("tok-tl-east"),
        )
        self.assertEqual(t.status_code, 201)
        tid = t.json()["data"]["id"]
        self.assertEqual(t.json()["data"]["status"], "assigned")

        # Isolation: Other Worker CANNOT view or accept task assigned to East Worker
        self.assertEqual(self.client.get(f"/api/v1/tasks/{tid}", headers=self._auth("tok-staff-other")).status_code, 403)
        self.assertEqual(self.client.post(f"/api/v1/tasks/{tid}/accept", headers=self._auth("tok-staff-other")).status_code, 409)

        # East Worker accepts & starts task (complaint automatically moves to in_progress)
        self.assertEqual(self.client.post(f"/api/v1/tasks/{tid}/accept", headers=self._auth("tok-staff-east")).status_code, 200)
        self.assertEqual(self.client.post(f"/api/v1/tasks/{tid}/status", json={"status": "in_progress"}, headers=self._auth("tok-staff-east")).status_code, 200)
        self.assertEqual(self.client.get(f"/api/v1/complaints/{cid}", headers=self._auth("tok-citizen-1")).json()["data"]["status"], "in_progress")

        # Staff CANNOT submit for verification without before/after photos
        self.assertEqual(self.client.post(f"/api/v1/tasks/{tid}/status", json={"status": "verification_pending"}, headers=self._auth("tok-staff-east")).status_code, 409)

        # Staff can view complaint photo for their assigned task
        self.assertEqual(self.client.get(f"/api/v1/files/images/{img_id}", headers=self._auth("tok-staff-east")).status_code, 200)

        # Upload before and after evidence
        b_up = self.client.post(f"/api/v1/files/images?purpose=before&task_id={tid}", files={"file": ("b.png", png, "image/png")}, headers=self._auth("tok-staff-east"))
        a_up = self.client.post(f"/api/v1/files/images?purpose=after&task_id={tid}", files={"file": ("a.png", png, "image/png")}, headers=self._auth("tok-staff-east"))
        self.assertEqual(b_up.status_code, 201)
        self.assertEqual(a_up.status_code, 201)
        after_id = a_up.json()["data"]["id"]

        # Submit task for human verification
        self.assertEqual(self.client.post(f"/api/v1/tasks/{tid}/status", json={"status": "verification_pending"}, headers=self._auth("tok-staff-east")).status_code, 200)

        # Staff CANNOT self-verify!
        self.assertEqual(self.client.post(f"/api/v1/tasks/{tid}/verify", json={"decision": "verified", "note": "Self approve"}, headers=self._auth("tok-staff-east")).status_code, 403)

        # East Team Leader verifies completion → complaint becomes Resolved
        v = self.client.post(f"/api/v1/tasks/{tid}/verify", json={"decision": "verified", "note": "Area confirmed clean"}, headers=self._auth("tok-tl-east"))
        self.assertEqual(v.status_code, 200)
        detail = self.client.get(f"/api/v1/complaints/{cid}", headers=self._auth("tok-citizen-1")).json()["data"]
        self.assertEqual(detail["status"], "resolved")
        self.assertIn(after_id, detail["linked_task"]["after_image_ids"])

        # Citizen 1 CAN download resolution evidence; Citizen 2 CANNOT
        self.assertEqual(self.client.get(f"/api/v1/files/images/{after_id}", headers=self._auth("tok-citizen-1")).status_code, 200)
        self.assertEqual(self.client.get(f"/api/v1/files/images/{after_id}", headers=self._auth("tok-citizen-2")).status_code, 404)

        # Citizen submits feedback & notification exists
        fb = self.client.post(f"/api/v1/complaints/{cid}/feedback", json={"rating": 5, "message": "Great work"}, headers=self._auth("tok-citizen-1"))
        self.assertEqual(fb.status_code, 200)
        notifs = self.client.get("/api/v1/notifications", headers=self._auth("tok-citizen-1")).json()["data"]
        self.assertTrue(any(n["kind"] == "complaint_resolved" for n in notifs))

        # Public map never leaks reporter PII
        pub = self.client.get("/api/v1/map/reports").json()["data"]
        self.assertTrue(len(pub) >= 1)
        self.assertNotIn("reporter_uid", pub[0])
        self.assertNotIn("reporter_name", pub[0])
        self.assertNotIn("image_path", pub[0])

    # 4. Invitation authorization hierarchy & token security
    def test_invitation_hierarchy_and_security(self) -> None:
        # Citizen & Staff CANNOT create invitations
        self.assertEqual(self.client.post("/api/v1/invitations", json={"email": "x@example.com", "role": "staff", "district": "Karachi East"}, headers=self._auth("tok-citizen-1")).status_code, 403)
        self.assertEqual(self.client.post("/api/v1/invitations", json={"email": "x@example.com", "role": "staff", "district": "Karachi East"}, headers=self._auth("tok-staff-east")).status_code, 403)

        # Team Leader CANNOT invite Team Leader
        self.assertEqual(self.client.post("/api/v1/invitations", json={"email": "tl2@example.com", "role": "team_leader", "district": "Karachi East"}, headers=self._auth("tok-tl-east")).status_code, 403)
        # Team Leader CANNOT invite Staff for another district
        self.assertEqual(self.client.post("/api/v1/invitations", json={"email": "s@example.com", "role": "staff", "district": "Karachi South"}, headers=self._auth("tok-tl-east")).status_code, 403)

        # Team Leader CAN invite Staff for their OWN district
        res = self.client.post(
            "/api/v1/invitations",
            json={"email": "new.worker@example.com", "role": "staff", "district": "Karachi East", "full_name": "New Worker"},
            headers=self._auth("tok-tl-east"),
        )
        self.assertEqual(res.status_code, 201)
        invite_url = res.json()["data"]["invite_url"]
        raw_token = invite_url.split("token=")[1]
        invite_id = res.json()["data"]["id"]

        # Raw token is NOT stored in Firestore (only SHA-256 hash)
        stored = self.store.docs[f"invitations/{invite_id}"]
        self.assertNotIn("token", stored)
        self.assertEqual(stored["token_hash"], hashlib.sha256(raw_token.encode()).hexdigest())

        # Public validate returns safe metadata
        val = self.client.get(f"/api/v1/invitations/validate?token={raw_token}")
        self.assertEqual(val.status_code, 200)
        self.assertEqual(val.json()["data"]["role"], "staff")
        self.assertEqual(val.json()["data"]["district"], "Karachi East")

        # Duplicate pending invitation rejected
        dup = self.client.post(
            "/api/v1/invitations",
            json={"email": "new.worker@example.com", "role": "staff", "district": "Karachi East"},
            headers=self._auth("tok-admin"),
        )
        self.assertEqual(dup.status_code, 409)

        # Email mismatch rejected on accept
        mismatch = self.client.post(
            "/api/v1/invitations/accept",
            json={"token": raw_token, "name": "Wrong User", "phone": "03001112222", "area": "Gulshan"},
            headers=self._auth("tok-citizen-1"),
        )
        self.assertEqual(mismatch.status_code, 403)

        # Correct invitee accepts → role & district come strictly from server invite
        acc = self.client.post(
            "/api/v1/invitations/accept",
            json={"token": raw_token, "name": "New Worker", "phone": "03001112222", "area": "Gulshan"},
            headers=self._auth("tok-invitee"),
        )
        self.assertEqual(acc.status_code, 200)
        self.assertEqual(acc.json()["data"]["role"], "staff")
        self.assertEqual(acc.json()["data"]["district"], "Karachi East")
        self.assertEqual(self.fb_users["uid-invitee"].custom_claims["role"], "staff")

        # Reusing accepted token fails
        self.assertEqual(self.client.get(f"/api/v1/invitations/validate?token={raw_token}").status_code, 409)

    # 5. Revoked & expired invitation tests
    def test_revoked_and_expired_invitation(self) -> None:
        r = self.client.post(
            "/api/v1/invitations",
            json={"email": "temp@example.com", "role": "team_leader", "district": "Malir"},
            headers=self._auth("tok-admin"),
        )
        self.assertEqual(r.status_code, 201)
        inv_id = r.json()["data"]["id"]
        tok = r.json()["data"]["invite_url"].split("token=")[1]
        # Team Leader cannot revoke Admin's Malir invite
        self.assertEqual(self.client.post(f"/api/v1/invitations/{inv_id}/revoke", headers=self._auth("tok-tl-east")).status_code, 403)
        # Admin revokes
        self.assertEqual(self.client.post(f"/api/v1/invitations/{inv_id}/revoke", headers=self._auth("tok-admin")).status_code, 200)
        self.assertEqual(self.client.get(f"/api/v1/invitations/validate?token={tok}").status_code, 410)

        # Expired token test
        r2 = self.client.post(
            "/api/v1/invitations",
            json={"email": "exp@example.com", "role": "staff", "district": "Korangi"},
            headers=self._auth("tok-admin"),
        )
        inv2 = r2.json()["data"]["id"]
        tok2 = r2.json()["data"]["invite_url"].split("token=")[1]
        self.store.docs[f"invitations/{inv2}"]["expires_at"] = datetime.now(timezone.utc) - timedelta(hours=1)
        self.assertEqual(self.client.get(f"/api/v1/invitations/validate?token={tok2}").status_code, 410)

    # 6. Escalation & Admin-only controls
    def test_escalation_and_admin_controls(self) -> None:
        png = _make_png_bytes()
        img_id = self.client.post("/api/v1/files/images?purpose=complaint&district=Karachi+East", files={"file": ("p.png", png, "image/png")}, headers=self._auth("tok-citizen-1")).json()["data"]["id"]
        cid = self.client.post(
            "/api/v1/complaints",
            json={"title": "Urgent waste dump", "description": "Major dump near school gate needs admin support.", "category": "Bulk waste", "district": "Karachi East", "area": "PECHS", "latitude": 24.87, "longitude": 67.06, "image_path": img_id},
            headers=self._auth("tok-citizen-1"),
        ).json()["data"]["id"]
        esc = self.client.post(f"/api/v1/complaints/{cid}/escalate", json={"reason": "Heavy machinery required for clearing"}, headers=self._auth("tok-tl-east"))
        self.assertEqual(esc.status_code, 200)
        self.assertEqual(esc.json()["data"]["status"], "escalated")
        # Team Leader cannot access admin-only endpoints
        self.assertEqual(self.client.get("/api/v1/users", headers=self._auth("tok-tl-east")).status_code, 403)
        self.assertEqual(self.client.get("/api/v1/contact", headers=self._auth("tok-tl-east")).status_code, 403)
        self.assertEqual(self.client.get("/api/v1/system/settings", headers=self._auth("tok-tl-east")).status_code, 403)
        # Admin can read & update settings
        self.assertEqual(self.client.get("/api/v1/system/settings", headers=self._auth("tok-admin")).status_code, 200)
        upd = self.client.patch("/api/v1/system/settings", json={"invitation_expiry_days": 14}, headers=self._auth("tok-admin"))
        self.assertEqual(upd.status_code, 200)
        self.assertEqual(upd.json()["data"]["invitation_expiry_days"], 14)

    # 7. Upload security & AI status/error handling
    def test_upload_rejection_and_ai_unconfigured(self) -> None:
        bad = self.client.post(
            "/api/v1/files/images?purpose=complaint&district=Karachi+East",
            files={"file": ("evil.txt", b"not an image", "text/plain")},
            headers=self._auth("tok-citizen-1"),
        )
        self.assertEqual(bad.status_code, 415)
        with patch("app.routers.ai.settings.ai_model_base_url", ""):
            st = self.client.get("/api/v1/ai/status", headers=self._auth("tok-citizen-1"))
            self.assertEqual(st.status_code, 200)
            self.assertEqual(st.json()["data"]["status"], "not_configured")
            an = self.client.post("/api/v1/ai/analyze", files={"file": ("p.png", _make_png_bytes(), "image/png")}, headers=self._auth("tok-citizen-1"))
            self.assertEqual(an.status_code, 503)


if __name__ == "__main__":
    unittest.main()
