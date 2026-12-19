# OpenAI API Setup

## 1. Create an API key

1. Visit [platform.openai.com](https://platform.openai.com/)  
2. **API keys → Create new secret key**  
3. Copy the key  

```env
AI_PROVIDER=openai
OPENAI_API_KEY=sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
OPENAI_MODEL=gpt-4o-mini
```

`gpt-4o-mini` is a good default for extraction (fast + cheap).

## 2. Connect in n8n

1. Credentials → **OpenAI** → paste API key  
2. In the **AI Extract** node: model = `gpt-4o-mini`, temperature = `0`  
3. System message = `prompts/system-prompt.txt` + `prompts/extraction-prompt.txt`  
4. User message = Telegram text + today’s date + timezone  

HTTP alternative:

```
POST https://api.openai.com/v1/chat/completions
Authorization: Bearer YOUR_KEY
```

Use `response_format: { "type": "json_object" }` for reliable JSON.

## 3. Cost tips

- Temperature `0` for extraction  
- Truncate chat history to last 5–10 messages  
- Set billing usage limits in the OpenAI dashboard  

## 4. Safety

Never commit the API key. Do not log full prompts with PII publicly.
