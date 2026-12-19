# Environment Variables

Full template: [`.env.example`](../.env.example)

| Variable | Required | Description |
|----------|----------|-------------|
| `TELEGRAM_BOT_TOKEN` | Yes | Bot token from @BotFather |
| `AI_PROVIDER` | Yes | `grok`, `openai`, or `gemini` |
| `XAI_API_KEY` | If Grok | xAI API key from console.x.ai |
| `GROK_MODEL` | No | Default `grok-3` |
| `XAI_BASE_URL` | No | Default `https://api.x.ai/v1` |
| `OPENAI_API_KEY` | If OpenAI | OpenAI secret key |
| `OPENAI_MODEL` | No | Default `gpt-4o-mini` |
| `GEMINI_API_KEY` | If Gemini | Google AI Studio key |
| `GEMINI_MODEL` | No | Default `gemini-2.0-flash` |
| `GOOGLE_CLIENT_ID` | Yes | OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Yes | OAuth client secret |
| `GOOGLE_REDIRECT_URI` | Yes | n8n OAuth callback URL |
| `GOOGLE_CALENDAR_ID` | Yes | Usually `primary` |
| `DEFAULT_TIMEZONE` | Yes | e.g. `Asia/Kolkata` |
| `BUSINESS_HOURS_START` | Yes | e.g. `09:00` |
| `BUSINESS_HOURS_END` | Yes | e.g. `18:00` |
| `APPOINTMENT_DURATION_MIN` | Yes | e.g. `60` |
| `MAX_SUGGESTED_SLOTS` | No | Default `3` |
| `SUPABASE_URL` | No | Optional analytics DB |
| `SUPABASE_ANON_KEY` | No | Optional |
| `DASHBOARD_URL` | No | Static dashboard URL |
| `WEBHOOK_URL` | Prod | Public n8n base URL |

Copy and fill:

```bash
cp .env.example .env
```
