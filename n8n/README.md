# n8n Workflow

## Import

1. Open n8n
2. **Workflows → Import from File**
3. Choose `appointment-workflow.json`
4. Attach credentials (see below)
5. Edit **Set Config** (timezone, business hours, `geminiModel`)
6. **Save** → toggle **Active**

## Credentials required

| Node family | Credential |
|-------------|------------|
| Telegram Trigger + Send | Telegram API (bot token) |
| **AI Extract (Gemini)** | Header Auth: `x-goog-api-key` = your Gemini API key |
| Google Calendar nodes | Google Calendar OAuth2 |

Get your Gemini key at [Google AI Studio](https://aistudio.google.com/apikey). Full steps: [`docs/gemini-setup.md`](../docs/gemini-setup.md).

## What it does

- Extracts appointment fields with **Gemini** (JSON)
- Asks follow-ups when data is missing
- Checks Google Calendar for conflicts
- Creates events or suggests alternate slots
- Supports list / cancel / select_slot intents

## Switch to Grok or OpenAI later

See `docs/grok-setup.md` or `docs/openai-setup.md`.
