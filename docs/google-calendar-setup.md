# Google Calendar Setup

## 1. Create a Google Cloud project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)  
2. **New Project** → name it `AI Appointment Agent`  
3. Select the project  

## 2. Enable the Calendar API

1. **APIs & Services → Library**  
2. Search **Google Calendar API** → **Enable**

## 3. Configure OAuth consent screen

1. **APIs & Services → OAuth consent screen**  
2. User type: **External** (or Internal for Workspace)  
3. App name: `AI Appointment Agent`  
4. Scopes → add:

   - `https://www.googleapis.com/auth/calendar`  
   - `https://www.googleapis.com/auth/calendar.events`  

5. Add yourself as a **Test user** while the app is in Testing  

## 4. Create OAuth credentials

1. **Credentials → Create Credentials → OAuth client ID**  
2. Application type: **Web application**  
3. Authorized redirect URIs:

   ```
   http://localhost:5678/rest/oauth2-credential/callback
   ```

   For n8n Cloud, use the redirect URI shown in the Google Calendar credential UI.

4. Copy **Client ID** and **Client Secret** into `.env`:

```env
GOOGLE_CLIENT_ID=xxxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-xxxx
GOOGLE_CALENDAR_ID=primary
GOOGLE_REDIRECT_URI=http://localhost:5678/rest/oauth2-credential/callback
```

## 5. Connect in n8n

1. **Credentials → Google Calendar OAuth2 API**  
2. Paste Client ID + Secret  
3. **Sign in with Google** and allow Calendar access  
4. Select this credential on all Google Calendar nodes  

## 6. Availability strategy

1. Build a time window from extracted `date` + `time` + duration  
2. Get events for that day  
3. If overlapping → suggest next free slots within business hours  
4. If free → create event (summary = purpose)

## Common errors

| Error | Fix |
|-------|-----|
| `redirect_uri_mismatch` | Add exact n8n callback URL in Cloud Console |
| `access_denied` | Add your email as OAuth test user |
| `403` | Enable Calendar API |
| Wrong timezone | Align `DEFAULT_TIMEZONE` with Calendar settings |
