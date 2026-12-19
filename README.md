# AI Appointment Booking Agent

> An intelligent Telegram assistant that books appointments using natural language — powered by Grok (xAI) / OpenAI / Gemini, Google Calendar, and n8n.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![n8n](https://img.shields.io/badge/Automation-n8n-orange.svg)](https://n8n.io)
[![Telegram](https://img.shields.io/badge/Messaging-Telegram-26A5E4.svg)](https://core.telegram.org/bots)
[![AI](https://img.shields.io/badge/AI-Grok%20%7C%20OpenAI%20%7C%20Gemini-412991.svg)](https://console.x.ai)
[![Google Calendar](https://img.shields.io/badge/Calendar-Google-4285F4.svg)](https://calendar.google.com)

---

cd "/Users/kirpalsingh/Desktop/Automation project/AI-Appointment-Agent"
./scripts/start-all.sh

## Project Overview

**AI Appointment Booking Agent** is a production-ready automation system that lets users book, reschedule, cancel, and list appointments through a Telegram bot using everyday language.

The agent:

1. Receives messages via Telegram  
2. Understands intent with an LLM (OpenAI GPT or Google Gemini)  
3. Extracts name, date, time, purpose, and timezone  
4. Asks follow-up questions when details are missing  
5. Checks Google Calendar availability  
6. Creates events or suggests alternate slots  
7. Sends a clear confirmation back to the user  

Designed to be **clean, modular, beginner-friendly**, and suitable for a software engineering portfolio.

---

## Architecture

```
User → Telegram Bot → n8n Trigger → AI (OpenAI/Gemini)
                                         ↓
                              Extract name/date/time/purpose
                                         ↓
                              Missing info? → Ask follow-up
                                         ↓
                              Check Google Calendar
                                         ↓
                         Free → Create event → Confirm
                         Busy → Suggest slots → User picks → Create
```

![Architecture](docs/architecture.png)

![Workflow](docs/workflow.png)

Vector versions: [`architecture.svg`](docs/architecture.svg) · [`workflow.svg`](docs/workflow.svg) · [architecture notes](docs/architecture.md)

---

## Features

| Feature | Description |
|---------|-------------|
| Telegram Bot | Natural conversation over Telegram |
| NLU | Understands “tomorrow evening”, “next Monday at 5”, etc. |
| AI Extraction | Name, date, time, purpose, timezone as JSON |
| Missing Data Detection | Asks only for what is missing |
| Google Calendar | Availability check + event create/update/delete |
| Suggested Slots | Offers nearest free times when requested slot is busy |
| Cancel & Reschedule | Full appointment lifecycle |
| List Upcoming | Shows next appointments |
| Confirmation Messages | Clear, formatted Telegram replies |
| Admin Dashboard | Optional glassmorphism dashboard with stats & charts |
| Graceful Errors | Handles past dates, invalid times, unknown intents |

---

## Technologies Used

| Layer | Stack |
|-------|--------|
| Messaging | Telegram Bot API |
| Automation | n8n |
| AI | **Grok (xAI)** · OpenAI GPT · Google Gemini |
| Calendar | Google Calendar API |
| Frontend (optional) | HTML5, CSS3, Vanilla JavaScript |
| Database (optional) | Supabase or SQLite |
| Deployment | Railway / Render / VPS |
| Version Control | Git & GitHub |

---

## Project Structure

```
AI-Appointment-Agent/
├── README.md
├── LICENSE
├── .env.example
├── prompt.md
├── docs/
│   ├── architecture.md
│   ├── architecture.png
│   ├── workflow.png
│   ├── installation.md
│   ├── telegram-setup.md
│   ├── google-calendar-setup.md
│   ├── grok-setup.md
│   ├── openai-setup.md
│   ├── gemini-setup.md
│   ├── deployment.md
│   ├── environment-variables.md
│   ├── demo-video.md
│   └── screenshots/
├── n8n/
│   └── appointment-workflow.json
├── prompts/
│   ├── system-prompt.txt
│   ├── extraction-prompt.txt
│   └── confirmation-prompt.txt
├── dashboard/
│   ├── index.html
│   ├── css/style.css
│   ├── js/script.js
│   └── assets/
└── assets/
```

---

## Quick Start

### Prerequisites

- Node.js 18+ (for local n8n)
- A Telegram account
- OpenAI **or** Gemini API key
- Google Cloud project with Calendar API enabled
- n8n (self-hosted or cloud)

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/AI-Appointment-Agent.git
cd AI-Appointment-Agent
```

### 2. Configure environment

```bash
cp .env.example .env
# Edit .env with your API keys and tokens
```

### 3. Import the n8n workflow

1. Open n8n  
2. **Workflows → Import from File**  
3. Select `n8n/appointment-workflow.json`  
4. Connect credentials (Telegram, OpenAI/Gemini, Google Calendar)  
5. Activate the workflow  

### 4. Open the dashboard (optional)

```bash
cd dashboard
npx serve .
```

Full guides: [`docs/installation.md`](docs/installation.md)

---

## Configuration

| Variable | Description |
|----------|-------------|
| `TELEGRAM_BOT_TOKEN` | From [@BotFather](https://t.me/BotFather) |
| `GEMINI_API_KEY` | Google Gemini API key (recommended) |
| `GEMINI_MODEL` | e.g. `gemini-2.0-flash` |
| `XAI_API_KEY` | xAI / Grok API key (optional) |
| `GROK_MODEL` | e.g. `grok-3` |
| `OPENAI_API_KEY` | OpenAI API key (if using GPT) |
| `AI_PROVIDER` | `gemini`, `grok`, or `openai` |
| `GOOGLE_CLIENT_ID` | OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | OAuth client secret |
| `GOOGLE_CALENDAR_ID` | Usually `primary` |
| `DEFAULT_TIMEZONE` | e.g. `Asia/Kolkata` |
| `BUSINESS_HOURS_START` | e.g. `09:00` |
| `BUSINESS_HOURS_END` | e.g. `18:00` |
| `APPOINTMENT_DURATION_MIN` | Default length in minutes (e.g. `60`) |

See [`.env.example`](.env.example) and [`docs/environment-variables.md`](docs/environment-variables.md).

---

## Usage

```
User:  Book dentist tomorrow at 5 PM
Bot:   Checking availability...
Bot:   ✅ Appointment booked successfully.

       📅 Date: Tomorrow (2026-08-06)
       🕐 Time: 5:00 PM
       📝 Purpose: Dentist Appointment

       Google Calendar has been updated.
```

If a slot is taken:

```
Bot:   ⚠️ 5:00 PM is unavailable.
       Nearest free slots:
       1️⃣ 6:00 PM
       2️⃣ 7:00 PM
       Reply with 1 or 2 to book.
```

Other phrases the agent understands:

- `Cancel my dentist appointment tomorrow`
- `Reschedule tomorrow’s meeting to 4 PM`
- `What are my upcoming appointments?`
- `Book meeting with client on Friday morning`
- `Meet John tomorrow at 3 PM`

---

## AI Extraction Format

Returns **JSON only**:

```json
{
  "name": "Kirpal Singh",
  "date": "2026-08-08",
  "time": "5:00 PM",
  "purpose": "Project Discussion",
  "timezone": "Asia/Kolkata",
  "intent": "book",
  "missing": []
}
```

All prompts: [`prompts/`](prompts/) · [`prompt.md`](prompt.md)

---

## Screenshots

Place captures in `docs/screenshots/`:

| File | Description |
|------|-------------|
| `bot-chat.png` | Telegram booking conversation |
| `calendar-event.png` | Created Google Calendar event |
| `dashboard.png` | Admin dashboard overview |
| `n8n-workflow.png` | n8n workflow canvas |

Demo recording tips: [`docs/demo-video.md`](docs/demo-video.md)

---

## Deployment

- **n8n Cloud** — fastest for demos  
- **Railway / Render** — Docker n8n instance  
- **VPS** — Docker Compose for full control  

Guide: [`docs/deployment.md`](docs/deployment.md)

---

## Dashboard

Optional admin UI (`dashboard/`):

- Total / today’s / upcoming / cancelled appointments  
- Calendar overview · Bot status · Recent activity  
- Charts, theme toggle, glassmorphism dark UI  

---

## Documentation Index

| Doc | Link |
|-----|------|
| Installation | [docs/installation.md](docs/installation.md) |
| Telegram Setup | [docs/telegram-setup.md](docs/telegram-setup.md) |
| Google Calendar Setup | [docs/google-calendar-setup.md](docs/google-calendar-setup.md) |
| Supabase Setup | [docs/supabase-setup.md](docs/supabase-setup.md) |
| Grok Setup | [docs/grok-setup.md](docs/grok-setup.md) |
| Gemini Setup (recommended) | [docs/gemini-setup.md](docs/gemini-setup.md) |
| OpenAI Setup | [docs/openai-setup.md](docs/openai-setup.md) |
| Environment Variables | [docs/environment-variables.md](docs/environment-variables.md) |
| Deployment | [docs/deployment.md](docs/deployment.md) |
| Architecture | [docs/architecture.md](docs/architecture.md) |
| AI Prompts | [prompt.md](prompt.md) |

---

## Future Improvements

- [ ] Multi-language support  
- [ ] SMS / email reminders  
- [ ] Multi-calendar and team booking  
- [ ] Voice messages → transcription → booking  
- [ ] Supabase persistence for analytics  
- [ ] Recurring appointments  
- [ ] WhatsApp channel  

---

## License

MIT License — see [LICENSE](LICENSE).

---

## Author

Built as a portfolio automation project demonstrating AI agents, n8n workflows, Telegram bots, and calendar integrations.

⭐ If this helps you, consider starring the repository!
