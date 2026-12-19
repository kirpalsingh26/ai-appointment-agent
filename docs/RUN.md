# How to run (FIXED)

## What was broken

| Error | Cause |
|-------|--------|
| `EACCES` / `EEXIST` npm cache | Cache files owned by `root` |
| `npx n8n` fails | Path has a space + Node/npm issues |
| Node 24 not supported by old n8n | Fixed via Docker |
| `EADDRINUSE :::3000` | Old dashboard still running |
| `zsh: command not found: #` | Don’t paste comment lines into Terminal |

## Run everything at once

```bash
cd "/Users/kirpalsingh/Desktop/Automation project/AI-Appointment-Agent"
./scripts/start-all.sh
```

Or: `npm start`

- Dashboard: http://localhost:3000  
- n8n: http://localhost:5678  
- Telegram bridge runs in the background  

Stop everything:

```bash
./scripts/stop-all.sh
```

Or: `npm stop`

---

## Run separately (optional)

### Terminal 1 — n8n (Docker)

```bash
cd "/Users/kirpalsingh/Desktop/Automation project/AI-Appointment-Agent"
./scripts/start-n8n.sh
```

Open: **http://localhost:5678**

### Terminal 2 — Dashboard

```bash
cd "/Users/kirpalsingh/Desktop/Automation project/AI-Appointment-Agent"
./scripts/start-dashboard.sh
```

Open: **http://localhost:3000**

## First-time n8n setup

```bash
cd "/Users/kirpalsingh/Desktop/Automation project/AI-Appointment-Agent"
./scripts/import-n8n-workflow.sh
```

### Terminal 3 — Telegram bridge (required on localhost)

Telegram cannot call `localhost`, so keep this running:

```bash
cd "/Users/kirpalsingh/Desktop/Automation project/AI-Appointment-Agent"
./scripts/start-telegram-bridge.sh
```

Then message `@myworkingindianbot` on Telegram.

**Gemini:** uses `GEMINI_API_KEY` + `GEMINI_MODEL=gemini-flash-latest` from `.env`  
**Google Calendar:** optional — attach OAuth on Calendar nodes in n8n when ready  
**Do not import** `supabase-save-appointment.json` (save is built into the booking workflow)

## Supabase

1. Run `supabase/schema.sql` in SQL Editor  
2. Put **anon key** in `dashboard/js/config.js` → `supabaseAnonKey`  
3. Put **service_role** in `.env` → `SUPABASE_SERVICE_ROLE_KEY`

## Stop

```bash
docker compose down
# then Ctrl+C the dashboard terminal (or):
kill $(lsof -ti :3000)
```

## Do NOT run

```bash
npx n8n          # broken on this machine
# Terminal 1     # comments are not commands
```
