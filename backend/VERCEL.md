# Deploy this API to Vercel

## Vercel project setup

1. Import the Git repository into Vercel.
2. Set **Root Directory** to `backend` and leave **Framework Preset** on FastAPI (or let Vercel detect it).
3. Add the environment variables below for Production, Preview, and Development as needed.
4. Deploy. Vercel detects `app/main.py` as the FastAPI entrypoint and installs `requirements.txt`.

The API is available at `/`, `/docs`, `/health/live`, and `/api/v1/...` on the deployment URL.

## Required environment variables

| Variable | Value |
| --- | --- |
| `APP_ENV` | `production` |
| `APP_NAME` | `NeatCity API` |
| `API_PREFIX` | `/api/v1` |
| `FRONTEND_ORIGINS` | Exact deployed frontend origin, such as `https://your-site.web.app` (comma-separated if needed) |
| `FRONTEND_APP_URL` | Base frontend URL used in generated invitation links (e.g. `https://your-site.web.app`) |
| `INVITATION_EXPIRY_DAYS` | Days before an issued Staff / Team Leader invitation expires (`7`) |
| `FIREBASE_PROJECT_ID` | Firebase project ID |
| `FIREBASE_SERVICE_ACCOUNT_JSON_BASE64` | Base64-encoded Firebase Admin service-account JSON |
| `BOOTSTRAP_ADMIN_UID` | UID of the first administrator account |
| `MAX_UPLOAD_BYTES` | `4194304` (4 MiB, below Vercel's default 4.5 MB function request limit) |

Create the service account JSON securely on your machine, then encode it as one line before adding it to Vercel. PowerShell example:

```powershell
$bytes = [IO.File]::ReadAllBytes(".\secrets\firebase-admin.json")
[Convert]::ToBase64String($bytes)
```

Add that output directly as `FIREBASE_SERVICE_ACCOUNT_JSON_BASE64` in Vercel's Environment Variables. Do not commit the JSON file or put the encoded value in source control. Keep Firebase Admin credentials server-side only.

## Optional AI detection service

The image detection adapter must be deployed separately to a publicly reachable HTTPS service. Set `AI_MODEL_BASE_URL` to that service's base URL, for example `https://your-model-service.example.com`; do not use `localhost` because it points to the Vercel function instance. If the adapter requires bearer authentication, set `AI_MODEL_API_KEY` too. The API can deploy without the adapter, but AI analysis endpoints will return a configuration/unavailable error.

## After deployment

- Open `/health/live` and expect `{"data":{"status":"alive"}}`.
- Open `/health/ready` and expect a ready response. A 503 means the Firebase Admin credentials or project settings need attention.
- Open `/docs` to inspect the API routes.
- Add the Vercel frontend domain to Firebase Authentication's authorized domains.
- Confirm Firestore is enabled and that the service account has the required permissions. Image uploads are stored in Firestore documents (Firebase Storage / Blaze is not required).
- Set `FRONTEND_ORIGINS` to the exact frontend URL so browser requests pass CORS.

The function timeout is configured for 60 seconds to allow the image-analysis request time. The effective maximum still depends on the Vercel plan and function settings.
