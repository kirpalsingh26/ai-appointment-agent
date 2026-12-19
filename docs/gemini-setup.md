# Google Gemini API Setup

Use **Gemini** as the AI provider for extraction (default for this project).

## 1. Create an API key

1. Open [Google AI Studio](https://aistudio.google.com/apikey)  
2. **Create API key**  
3. Copy the key  

```env
AI_PROVIDER=gemini
GEMINI_API_KEY=AIzaSyxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
GEMINI_MODEL=gemini-2.0-flash
```

## 2. Connect in n8n (recommended)

The workflow uses an **HTTP Request** node: **AI Extract (Gemini)**.

It reads `GEMINI_API_KEY` from the environment (`$env.GEMINI_API_KEY`) — no Header Auth credential needed.

1. Put the key in project `.env` as `GEMINI_API_KEY=...`  
2. Restart n8n (`docker compose down && ./scripts/start-n8n.sh`) so the key loads  
3. Re-import / update **AI Extract (Gemini)** from `n8n/appointment-workflow.json`  
4. In **Set Config**, confirm `geminiModel` = `gemini-2.0-flash` (or another model from AI Studio)  
5. Save → Activate  

Yellow warning on the node usually means an old import still expected Header Auth — re-import the updated workflow.

### Request shape (already in the workflow)

```
POST https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=YOUR_KEY
```

```json
{
  "contents": [
    {
      "role": "user",
      "parts": [
        {
          "text": "SYSTEM + extraction prompt + today + user message"
        }
      ]
    }
  ],
  "generationConfig": {
    "temperature": 0,
    "responseMimeType": "application/json"
  }
}
```

## 3. Quick test

```bash
curl "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent" \
  -H "Content-Type: application/json" \
  -H "x-goog-api-key: $GEMINI_API_KEY" \
  -d '{
    "contents": [{"parts":[{"text":"Return JSON: {\"ok\":true}"}]}],
    "generationConfig": {"temperature":0,"responseMimeType":"application/json"}
  }'
```

Then message Telegram: `Book dentist tomorrow at 5 PM`

## 4. Troubleshooting

| Issue | Fix |
|-------|-----|
| 400 / API key invalid | Recreate key in AI Studio; use header `x-goog-api-key` (not Bearer) |
| 404 model | Change `geminiModel` to a model available on your account |
| Non-JSON reply | Keep `responseMimeType: application/json` and temperature `0` |
| Quota exceeded | Wait or enable billing in Google AI Studio |

## 5. Notes

- Flash models are ideal for booking extraction  
- Keep the same extraction schema so Calendar logic stays unchanged  
- Never commit `GEMINI_API_KEY` to GitHub  
