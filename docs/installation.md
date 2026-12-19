# Installation Guide

Follow these steps to run the **AI Appointment Booking Agent** locally or on a server.

## Prerequisites

| Tool | Why |
|------|-----|
| Node.js 18+ | Run n8n locally |
| npm or pnpm | Install n8n |
| Telegram account | Create the bot |
| Google account | Calendar API |
| OpenAI **or** Gemini key | Natural language |

## Step 1 — Clone

```bash
git clone https://github.com/YOUR_USERNAME/AI-Appointment-Agent.git
cd AI-Appointment-Agent
cp .env.example .env
```

Edit `.env` with your keys (see sibling setup guides).

## Step 2 — Install n8n

**Option A — npx (quick try)**

```bash
npx n8n
```

**Option B — global install**

```bash
npm install -g n8n
n8n start
```

**Option C — Docker**

```bash
docker run -it --rm \
  --name n8n \
  -p 5678:5678 \
  -v n8n_data:/home/node/.n8n \
  n8nio/n8n
```

Open **http://localhost:5678** and complete the owner account setup.

## Step 3 — Create credentials in n8n

1. **Telegram** → Bot token from [@BotFather](https://t.me/BotFather)  
2. **Gemini (Google)** *or* **Grok** *or* **OpenAI**  
3. **Google Calendar OAuth2** — Client ID + Secret from Google Cloud  

Detailed steps:

- [Telegram Setup](telegram-setup.md)  
- [Gemini Setup](gemini-setup.md) ← recommended for this project  
- [Google Calendar Setup](google-calendar-setup.md)  
- [Grok Setup](grok-setup.md)  
- [OpenAI Setup](openai-setup.md)  

## Step 4 — Import workflow

1. In n8n: **Workflows → ⋮ → Import from File**  
2. Select `n8n/appointment-workflow.json`  
3. Open each node with a warning icon and select your credentials  
4. Update the **Set Config** node defaults (`timezone`, business hours, duration)  
5. Click **Save** → **Active** (toggle on)

## Step 5 — Test

1. Message your bot: `Book dentist tomorrow at 5 PM`  
2. Watch the execution in n8n **Executions**  
3. Confirm the event appears in Google Calendar  

## Step 6 — Optional dashboard

```bash
cd dashboard
npx serve .
```

## Troubleshooting

| Issue | Fix |
|-------|-----|
| Telegram trigger never fires | Workflow must be **Active**; token correct; no other app polling same bot |
| AI returns non-JSON | Tighten extraction prompt; temperature `0` |
| Calendar 401 | Re-authenticate Google OAuth credential |
| Past date booked | Check `DEFAULT_TIMEZONE` and “today” in extract prompt |
| Webhook URL wrong | Set `WEBHOOK_URL` / public HTTPS for n8n |

Next: [Deployment Guide](deployment.md)
