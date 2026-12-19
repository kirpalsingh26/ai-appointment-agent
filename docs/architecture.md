# Architecture — AI Appointment Booking Agent

## High-Level Diagram

```
┌─────────────┐     ┌──────────────────┐     ┌─────────────────────┐
│   Telegram  │────▶│  n8n Workflow    │────▶│  OpenAI / Gemini    │
│     User    │◀────│  (orchestrator)  │◀────│  (NLU + messaging)  │
└─────────────┘     └────────┬─────────┘     └─────────────────────┘
                             │
                             ▼
                    ┌─────────────────────┐
                    │  Google Calendar    │
                    │  (availability +    │
                    │   CRUD events)      │
                    └─────────────────────┘
                             │
                             ▼
                    ┌─────────────────────┐
                    │  Optional Dashboard │
                    │  (static HTML/JS)   │
                    └─────────────────────┘
```

## Component Responsibilities

| Component | Role |
|-----------|------|
| **Telegram Bot** | User-facing channel; receives text, sends replies |
| **n8n** | Orchestrates triggers, AI calls, IF logic, Calendar API, session memory |
| **LLM (GPT/Gemini)** | Intent detection, entity extraction, confirmation copy |
| **Google Calendar** | Source of truth for free/busy and appointments |
| **Dashboard** | Visual ops view (demo data or API-fed stats) |
| **Optional DB** | Persist bookings for analytics (Supabase/SQLite) |

## Request Lifecycle

1. **Ingest** — Telegram Trigger fires on each message.  
2. **Normalize** — Code node stores `chatId`, `text`, `today`, `timezone`.  
3. **Extract** — LLM returns JSON (`intent`, `date`, `time`, `purpose`, `missing`, …).  
4. **Validate** — Reject past dates; branch on `missing` / `intent`.  
5. **Calendar** — Events list / FreeBusy for the requested window.  
6. **Act** — Create / update / delete event, or build suggested slots.  
7. **Respond** — Confirmation message → Telegram Send Message.  
8. **Memory** — Store last suggested slots for `select_slot` replies.

## Security Notes

- Store secrets only in n8n credentials / `.env` — never commit real tokens.  
- Restrict Google OAuth scopes to Calendar only.  
- Rate-limit Telegram replies to avoid spam loops.

## Scalability

- n8n queue mode + Redis for high message volume.  
- Stateless extraction; session state for pending slot choices only.  
- Swap OpenAI ↔ Gemini via `AI_PROVIDER` without changing Telegram/Calendar nodes.

See `docs/workflow.png` and `n8n/appointment-workflow.json`.
