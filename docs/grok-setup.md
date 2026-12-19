# Grok (xAI) API Setup

Use **Grok** as the AI provider for extraction and replies.  
xAI’s API is OpenAI-compatible at `https://api.x.ai/v1`.

## 1. Create an API key

1. Open [console.x.ai](https://console.x.ai/)  
2. Sign in → create an **API key**  
3. Copy the key (shown once)

```env
AI_PROVIDER=grok
XAI_API_KEY=xai-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
GROK_MODEL=grok-3
XAI_BASE_URL=https://api.x.ai/v1
```

### Model tips

| Model | Use when |
|-------|----------|
| `grok-3` | Good default for booking extraction (fast + solid) |
| `grok-4` / `grok-4.5` | Stronger reasoning if dates are often ambiguous |
| Check [docs.x.ai](https://docs.x.ai/) | Model IDs change — use a current chat model from the console |

## 2. Connect in n8n (recommended)

### Option A — OpenAI credential with custom Base URL (easiest)

1. n8n → **Credentials → OpenAI**  
2. **API Key** = your `XAI_API_KEY`  
3. If available, set **Base URL** = `https://api.x.ai/v1`  
4. On the AI node, set model to `grok-3` (or your chosen model)  
5. Temperature = `0` for JSON extraction  

### Option B — HTTP Request node (works on all n8n versions)

This is what `appointment-workflow.json` uses for Grok:

```
POST https://api.x.ai/v1/chat/completions
Authorization: Bearer YOUR_XAI_API_KEY
Content-Type: application/json
```

Body:

```json
{
  "model": "grok-3",
  "temperature": 0,
  "response_format": { "type": "json_object" },
  "messages": [
    {
      "role": "system",
      "content": "{{system + extraction prompts}}"
    },
    {
      "role": "user",
      "content": "Today: {{today}}\nTimezone: {{tz}}\nMessage: {{text}}\n\nReturn ONLY JSON."
    }
  ]
}
```

**Credential type:** Header Auth  

- Name: `Authorization`  
- Value: `Bearer xai-your-key`

## 3. Wire the workflow

1. Import / open `n8n/appointment-workflow.json`  
2. Open **AI Extract (Grok)**  
3. Attach the Header Auth (or OpenAI-compatible) credential  
4. Confirm model name matches a model enabled on your xAI account  
5. **Set Config** → `aiProvider` = `grok`  
6. Save → Activate  

## 4. Test

```bash
curl https://api.x.ai/v1/chat/completions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $XAI_API_KEY" \
  -d '{
    "model": "grok-3",
    "temperature": 0,
    "messages": [
      {"role": "user", "content": "Return JSON: {\"ok\": true}"}
    ]
  }'
```

Then message Telegram: `Book dentist tomorrow at 5 PM`

## 5. Troubleshooting

| Issue | Fix |
|-------|-----|
| 401 Unauthorized | Wrong key; must be from console.x.ai, not OpenAI |
| 404 model | Model id typo or not enabled — pick one from the xAI console |
| Non-JSON reply | Keep temperature `0`; use `response_format: json_object` |
| n8n still hits api.openai.com | Base URL must be `https://api.x.ai/v1` (include `/v1`) |

## Safety

Never commit `XAI_API_KEY`. Keep it in n8n credentials / `.env` only.
