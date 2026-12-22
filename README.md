# CareBridge AI

Personal health companion and caregiver sync portal. A patient logs vitals, care tasks, records, and appointments. Linked caregivers see the same data live. Dr. Priya is an AI triage assistant. Drug labels are checked with the OpenFDA API.

## Stack

- Frontend: React 19, TypeScript, Vite, Tailwind CSS v4, Recharts
- Backend: FastAPI, SQLAlchemy, SQLite, JWT auth, WebSocket live sync, OpenFDA, Gemini (with Groq and rule-based fallback)

## Features

- **Live sync**: WebSocket pushes updates to the patient and caregiver tabs. A backup poll runs every 15 seconds.
- **Caregiver linking**: patients share an 8-character invite code (copy/rotate in Caregiver Sync). One caregiver can link multiple patients and switch between them. Old numeric patient IDs are no longer used for linking.
- **Accounts**: sign up with email verification, forgot/reset password, edit name/email/password, delete account.
- **Medical records**: patients upload real files (PDF, JPG, PNG, DOC, DOCX up to 50MB) with title, category, doctor/lab and date. Files are stored on disk under `backend/uploads/records/` (or `UPLOAD_DIR`). The patient and linked caregivers can view or download them; only the patient can upload or delete.
- **Appointments**: real doctor list, live slot availability (double booking returns 409), booking, reschedule, cancel, and a Jitsi Meet video room link for telehealth visits.
- **Reminders**: medicine tasks and appointments due in the next 24 hours appear in the header bell. Browser notifications can be enabled from the bell while the page is open.
- **Alerts**: SOS, urgent triage, and caregiver sync create a dashboard alert and try email/SMS. Each attempt is recorded and shown in the UI as sent, failed, or skipped.
- **Dr. Priya AI**: Gemini `gemini-3.1-flash-lite` first (with retry and fallback models), then Groq, then built-in clinical rules. The reply shows which engine answered.

## Run the backend

```bash
cd backend
python -m pip install -r requirements.txt
cp .env.example .env   # set SECRET_KEY and optional AI / SMTP / SMS keys
python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

The database (`backend/carebridge.db`) is created and seeded on first start. Existing databases are upgraded automatically on start (`migrations.py`).

## Run the frontend

```bash
npm install
npm run dev
```

Open http://127.0.0.1:5173. In dev the frontend calls the API at `http://127.0.0.1:8000`. To change it, set `VITE_API_URL` in a `.env` file at the project root.

## Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Patient | johnathan@carebridge.ai | patient123 |
| Caregiver | eleanor@carebridge.ai | caregiver123 |

The demo patient's invite code is `JOHN2026` on a fresh database. On an upgraded database the code is generated and shown in the app under Caregiver Sync.

## Environment variables (`backend/.env`)

| Variable | Purpose |
| --- | --- |
| `SECRET_KEY` | Signs login, verification and reset tokens. Use a long random value. |
| `FRONTEND_URL` | Base URL used in email verification and reset links. |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Dr. Priya primary model (default `gemini-3.1-flash-lite`). |
| `GEMINI_FALLBACK_MODELS` | Comma separated fallback models when the primary is busy. |
| `GROQ_API_KEY` | Optional second AI provider. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` | Real email delivery for verification, reset and alerts. Without these, the API returns verification/reset links directly and marks alert emails as `skipped`. |
| `TWILIO_*` or `SENT_API_KEY`, `SENT_PROJECT_ID` | Real SMS delivery for SOS and urgent alerts. Without these, SMS is marked `skipped`. |
| `CORS_ORIGINS` | Allowed frontend origins in dev. |
| `UPLOAD_DIR` | Folder for uploaded medical record files. Default `uploads` (inside `backend/`). |
| `SEED_DEMO_DATA` | Creates the demo accounts on first start. Default `true`. Set `false` on a public server so no one can log in with the demo passwords. |

## Deploy (single Docker service)

FastAPI serves the API, WebSocket and the built React app from one container.

```bash
docker build -t carebridge-ai .
docker run -p 8000:8000 -e SECRET_KEY=change-me -e GEMINI_API_KEY=your-key carebridge-ai
```

Open http://127.0.0.1:8000. In the container, the frontend calls the same origin, so no `VITE_API_URL` is needed.

A `render.yaml` blueprint is included for Render (New > Blueprint). Set `GEMINI_API_KEY`, `FRONTEND_URL` (the public URL) and optional SMTP/SMS values in the dashboard. SQLite data and uploaded medical record files reset on redeploy unless you attach a persistent disk and point `DATABASE_URL` and `UPLOAD_DIR` to it. For real production use a managed database and object storage.

## Notes

- Care tasks are daily. Completion resets each day.
- Adherence score = share of today's care tasks that are completed.
- SOS saves a dashboard alert and sends email/SMS only when a provider is configured. It does not call emergency services. Always call 112 in a real emergency.
- Medical record upload stores the real file on the server. PDFs and images open in the in-app viewer. The file text is not parsed.
- Without a Gemini or Groq key, Dr. Priya uses built-in rules and says so in the chat.

## Checks

```bash
npm run build
npm run lint
```
