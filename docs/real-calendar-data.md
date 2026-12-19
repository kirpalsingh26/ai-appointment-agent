# Real Google Calendar Data

There are **two places** “calendar” matters:

## 1) Real events in Google Calendar (booking bot)

This is the main booking workflow (`appointment-workflow.json`).

1. In n8n, open the booking workflow  
2. On every **Google Calendar** node, attach **Google Calendar OAuth2**  
3. Click **Sign in with Google** and allow calendar access  
4. Turn the workflow **Active**  
5. Message Telegram: `Book dentist tomorrow at 5 PM`  
6. Open [Google Calendar](https://calendar.google.com) — the event should appear  

If Create Event fails, re-authenticate the Google credential and check the OAuth redirect URI matches your n8n URL.

## 2) Real data on the dashboard calendar UI

The dashboard cannot use your OAuth secret in the browser. It reads events from a small n8n webhook.

1. Import `n8n/dashboard-calendar-webhook.json` into n8n  
2. Attach the **same** Google Calendar OAuth credential  
3. Activate that workflow  
4. Copy the **Production** webhook URL (ends with `/webhook/appointments`)  
5. Paste it into `dashboard/js/config.js`:

```js
window.DASHBOARD_CONFIG = {
  appointmentsUrl: "http://localhost:5678/webhook/appointments",
  fallbackToDemo: true,
  refreshMs: 60000
};
```

6. Open the dashboard and hard-refresh  

The top pill should say **Live Google Calendar**. Stats, month dots, and activity then come from your real calendar.
