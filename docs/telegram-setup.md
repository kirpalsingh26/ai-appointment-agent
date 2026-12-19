# Telegram Bot Setup

## 1. Create the bot

1. Open Telegram and chat with [@BotFather](https://t.me/BotFather).  
2. Send `/newbot`.  
3. Choose a **display name** (e.g. `AI Appointment Agent`).  
4. Choose a **username** ending in `bot` (e.g. `ai_appt_booker_bot`).  
5. Copy the **HTTP API token**.

Store it in `.env`:

```env
TELEGRAM_BOT_TOKEN=7123456789:AAHxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

## 2. Recommended BotFather settings

```
/setdescription — Book appointments with natural language. Try: "Dentist tomorrow at 5 PM"
/setabouttext — AI Appointment Booking Agent
/setcommands
```

Suggested commands:

```
start - Welcome & help
book - How to book an appointment
help - Show examples
```

## 3. Connect to n8n

1. n8n → **Credentials → Add credential → Telegram API**  
2. Paste the bot token → Save  
3. Select this credential on the **Telegram Trigger** node  

When the workflow is **Active**, n8n registers a webhook with Telegram (requires a public URL).

For local development without a public URL, use n8n tunnel, Cloudflare Tunnel, or ngrok pointing to port `5678`.

## 4. Privacy mode

Private 1:1 chats work by default.  
For groups, optionally: `/setprivacy` → Disable.

## 5. Test manually

```bash
curl "https://api.telegram.org/bot<YOUR_TOKEN>/getMe"
```

You should see `"ok": true`. Send a message to the bot, then check n8n **Executions**.
