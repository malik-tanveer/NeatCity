# NeatCity

NeatCity is a Karachi civic waste operations application. The React frontend and FastAPI backend live in separate project areas. Firebase Authentication verifies identity; the API uses Firebase Admin SDK for role-sensitive Firestore and Storage operations.

## Architecture

```text
frontend/  React + Vite + TypeScript + Tailwind + React Router
           Firebase Auth client, Axios API adapter, Google Maps
backend/   FastAPI + Pydantic + Firebase Admin SDK
           account approval, complaints, tasks, images, audit, notifications
```

Firestore and Storage client rules deny direct browser access. Protected reads and writes go through FastAPI, which verifies Firebase ID tokens and checks server-owned role, account status, district, assignment, and workflow transitions.

## Public website

The public routes include Home, About, Who We Are, What We Do, Mission & Vision, How It Works, Features, Our Team, Karachi Districts, Contact, Help, FAQs, Privacy, and Terms. The homepage also includes a lazily loaded Three.js illustrative city scene, clearly labeled as a concept rather than live map data. The footer uses Tailwind utilities in a compact responsive layout. The team page identifies Malik Tanveer and Sohail Ahmed as AI & Data Science learners with SMIT coursework under the Sir Furqan Ifthikar  IT Training Program. Privacy and Terms are clearly marked as drafts requiring project-owner review.

Contact submissions use React Hook Form and Zod in the browser and are validated again by FastAPI before storage in Firestore. The API currently applies a basic in-memory limit of five requests per client address per minute per backend process. It does not send email, and a multi-worker deployment should use a shared rate-limit store before relying on this limit across workers.

## Requirements

- Node.js 20 or later and npm.
- Python 3.11 or later.
- A Firebase project with Email/Password Authentication, Firestore, and Storage enabled.
- A Google Maps API key with Maps JavaScript API and Places API enabled. Restrict it to the deployed web origins and required APIs.

## Frontend

```powershell
cd frontend
Copy-Item .env.example .env
# Add Firebase web app keys, Google Maps key, and VITE_API_URL to .env.
npm install
npm run dev
```

The supplied brand asset is `frontend/public/logo.webp`; the application uses that file directly.

## Backend

```powershell
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
# Set Firebase project, storage bucket, and Admin credentials in .env.
uvicorn app.main:app --reload
```

API documentation is at `http://127.0.0.1:8000/docs`; liveness is `/health/live`, and readiness is `/health/ready`. Readiness stays unavailable until Firebase credentials and project settings are configured.

## Firebase setup

1. Create a Firebase project and register a Web app. Copy its public web configuration to `frontend/.env`. These values identify the project; they do not grant Admin access.
2. Enable Firebase Authentication â†’ Email/Password and configure Firebase's email verification template.
3. Create the Firestore database and Firebase Storage bucket.
4. Deploy `backend/firestore.rules` and `backend/storage.rules`. Both deny direct client access because the API uses Firebase Admin SDK.
5. Create a Firebase service account for the backend. Store its JSON outside source control, then set `GOOGLE_APPLICATION_CREDENTIALS` to that file path. Hosted deployments can use workload identity or `FIREBASE_SERVICE_ACCOUNT_JSON_BASE64`.
6. Set `FIREBASE_PROJECT_ID` and `FIREBASE_STORAGE_BUCKET` in `backend/.env`.
7. Create and verify the first administrator Firebase account. Set its immutable Firebase UID as `BOOTSTRAP_ADMIN_UID`. Never put this UID or Admin credentials in browser-controlled role fields.
8. Add the frontend URL to Firebase Authentication's authorized domains and `FRONTEND_ORIGINS` in backend `.env`.

Citizens become active after verifying email and completing their profile. Staff and Team Leader registrations create pending account requests; only an authenticated Admin can approve the role and district. Client-side role selectors are development-only and do not authorize API operations.

## Google Maps

Set `VITE_GOOGLE_MAPS_API_KEY` in `frontend/.env`. Enable Maps JavaScript API and Places API, apply HTTP referrer restrictions for local and production origins, and restrict the key to those APIs. Maps, status markers, Places location search, map-click location selection, and browser GPS use this key/browser permission. Without it, the interface says Maps is not configured and does not present a fabricated map as live.

## AI model integration

The separate model adapter is described below. The backend reports an unavailable/configuration error if the adapter cannot be reached; AI output never approves a complaint or verifies a task.

## Waste detection and recycling classification

The supplied `imagededection/` module is the Gemini image-analysis implementation; it is not a local weights file. NeatCity now routes authenticated uploads through FastAPI to its local HTTP adapter. Start it in a separate terminal:

```powershell
cd imagededection
npm ci
# Put a valid Gemini API key in this ignored folder's .env file.
npm run service
```

The backend uses `AI_MODEL_BASE_URL=http://127.0.0.1:8091` for local development. The UI is available at `/{role}/detection` after sign-in. Model results include visible item names, material/category, a model confidence score, recycling classification, and general disposal guidance. The advice does not claim local collection access and remains subject to human review. Image uploads in this tool are analyzed in memory and are not stored by this endpoint.

The existing local Gemini key was tested against the included plastic bottle sample and Gemini returned HTTP 401 `API key not valid`. The application now surfaces this as a model configuration error without fabricating a result. Replace the local key with a valid Gemini API key before expecting successful classifications.

`AI_MODEL_API_KEY` in `backend/.env` is only for a separately hosted model endpoint that requires Bearer authentication. This local adapter does not use it. Get the Gemini key from the [Google AI Studio API keys page](https://aistudio.google.com/apikey) and put it only in `imagededection/.env` as `GEMINI_API_KEY=...`.

Firestore compound indexes are declared in `frontend/firestore.indexes.json`. Deploy them from the `frontend` folder with `firebase deploy --only firestore:indexes`. The audit-log endpoint also has a bounded fallback while an index is building.

## Demo mode

For a local UI walkthrough only, set `VITE_DEMO_MODE=true`. This enables clearly separated in-browser demonstration records and four role previews. Leave it `false` for API-backed use. Demo records are not production records and do not prove Firebase, email, AI, or push-notification integration.

## Current integration limits

The workspace includes Firebase Web app configuration in the ignored local frontend environment file, but the Firebase Admin service-account file referenced by the local backend configuration is missing. The Google Maps API key is also missing. No credential values are included here. As a result, live Firebase Authentication, Firestore, Storage, account approval, and Google Maps use have not been verified against this projectâ€™s cloud services. The frontend production build and backend import/OpenAPI generation have been verified locally. Firebase Cloud Messaging delivery is not enabled; notification records and in-app read state use Firestore through the API when Admin credentials are configured. The contact API's in-memory request limit is process-local.
