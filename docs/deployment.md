# Deployment Guide

Deploy n8n so Telegram webhooks and OAuth callbacks work over **HTTPS**.

## Option 1 — n8n Cloud (fastest demo)

1. Sign up at [n8n.io](https://n8n.io)  
2. Import `n8n/appointment-workflow.json`  
3. Add Telegram, OpenAI/Gemini, Google Calendar credentials  
4. Activate the workflow  

Ideal for portfolio demos.

---

## Option 2 — Railway

1. Create a Railway account → **New Project**  
2. Deploy Docker image `n8nio/n8n` or use:

```dockerfile
FROM n8nio/n8n:latest
```

3. Environment variables:

```env
N8N_HOST=your-app.up.railway.app
N8N_PORT=5678
N8N_PROTOCOL=https
WEBHOOK_URL=https://your-app.up.railway.app/
GENERIC_TIMEZONE=Asia/Kolkata
TZ=Asia/Kolkata
```

4. Persistent volume for `/home/node/.n8n`  
5. Update Google OAuth redirect URI to your Railway HTTPS callback  
6. Import workflow → credentials → Activate  

---

## Option 3 — Render

1. **New → Web Service** → Docker image `n8nio/n8n`  
2. Same env vars as Railway (`WEBHOOK_URL` = your Render HTTPS URL)  
3. Attach a disk at `/home/node/.n8n`  
4. Deploy → import workflow  

---

## Option 4 — VPS (Docker Compose)

```yaml
services:
  n8n:
    image: n8nio/n8n:latest
    restart: unless-stopped
    ports:
      - "5678:5678"
    environment:
      - N8N_HOST=n8n.yourdomain.com
      - N8N_PORT=5678
      - N8N_PROTOCOL=https
      - WEBHOOK_URL=https://n8n.yourdomain.com/
      - GENERIC_TIMEZONE=Asia/Kolkata
      - TZ=Asia/Kolkata
    volumes:
      - n8n_data:/home/node/.n8n

volumes:
  n8n_data:
```

Put Caddy or Nginx in front for TLS.

---

## Dashboard hosting

Static files in `dashboard/`:

- Netlify / Cloudflare Pages / GitHub Pages  
- Or Nginx on the same VPS  

---

## GitHub setup

```bash
cd AI-Appointment-Agent
git init
git add .
git commit -m "Initial commit: AI Appointment Booking Agent"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/AI-Appointment-Agent.git
git push -u origin main
```

**Never commit** `.env`.

---

## Production checklist

- [ ] HTTPS webhook URL reachable publicly  
- [ ] Google OAuth redirect URI matches production  
- [ ] Telegram workflow **Active**  
- [ ] Business hours & timezone verified  
- [ ] OpenAI/Gemini billing limits set  
- [ ] Backup of n8n export JSON after edits  
