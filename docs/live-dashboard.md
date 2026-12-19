# Live dashboard (no demo)

## Run these 3 things

### 1) n8n booking workflow (creates real Google Calendar events)
- Import `appointment-workflow.json`
- Attach Telegram + Gemini + Google Calendar credentials
- **Active**

### 2) n8n calendar data webhook (feeds the dashboard)
- Import `dashboard-calendar-webhook.json` (re-import if you had an older version)
- Attach **Google Calendar OAuth2**
- **Active**
- Production URL should be: `http://localhost:5678/webhook/appointments`

### 3) Dashboard live server
```bash
cd dashboard
node server.mjs
```
Open **http://localhost:3000**

The UI calls `/api/appointments`, which proxies to n8n (fixes CORS).

## Test
1. Message Telegram: `Book dentist tomorrow at 5 PM`
2. Confirm event in Google Calendar
3. Wait ~10s (or click Refresh) — Overview, Calendar, and Activity update together

## If Offline banner shows
- n8n must be running on port 5678
- Dashboard webhook workflow must be **Active** (not only Test)
- Google Calendar credential signed in
- Open `http://localhost:5678/webhook/appointments` in browser — should return JSON
