# Supabase Setup (Live Database)

Use Supabase so Telegram bookings are stored in a real database and the dashboard updates in **realtime**.

## 1. Create project keys

1. Open [supabase.com](https://supabase.com) → your project  
2. **Project Settings → API**  
3. Copy:

| Key | Where used |
|-----|------------|
| Project URL | `.env` + `dashboard/js/config.js` |
| `anon` `public` key | Dashboard (read + realtime) |
| `service_role` key | n8n only (never put in frontend) |

```env
SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOi...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOi...
```

## 2. Create the table

1. Supabase → **SQL Editor**  
2. Paste and run `supabase/schema.sql`  
3. Confirm table **appointments** exists under **Table Editor**

## 3. Enable Realtime

1. **Database → Publications → supabase_realtime**  
2. Ensure `appointments` is included  
   (the SQL file also runs `alter publication ... add table`)

## 4. n8n — save bookings to Supabase

1. Import `n8n/supabase-save-appointment.json`  
2. Create **Header Auth** credentials (or set headers manually):

   - `apikey` = your **service_role** key (preferred) or anon key  
   - `Authorization` = `Bearer SERVICE_ROLE_OR_ANON_KEY`

3. Open the node **Save to Supabase** and set URL to:

   ```
   https://YOUR_PROJECT.supabase.co/rest/v1/appointments
   ```

4. Activate the workflow  

5. In your **booking workflow**, after a successful book, add an **HTTP Request** that POSTs to:

   ```
   http://localhost:5678/webhook/supabase-save
   ```

   Body example:

   ```json
   {
     "telegram_chat_id": "123",
     "name": "Kirpal",
     "purpose": "Dentist",
     "appointment_date": "2026-08-07",
     "appointment_time": "5:00 PM",
     "starts_at": "2026-08-07T17:00:00+05:30",
     "ends_at": "2026-08-07T18:00:00+05:30",
     "status": "confirmed",
     "google_event_id": "abc",
     "timezone": "Asia/Kolkata",
     "raw_message": "Book dentist tomorrow at 5 PM"
   }
   ```

   The imported booking workflow already includes a **Save to Supabase** HTTP node if you re-import the latest `appointment-workflow.json`.

## 5. Dashboard — read from Supabase

Edit `dashboard/js/config.js`:

```js
window.DASHBOARD_CONFIG = {
  dataSource: "supabase",
  supabaseUrl: "https://YOUR_PROJECT.supabase.co",
  supabaseAnonKey: "YOUR_ANON_KEY",
  appointmentsUrl: "/api/appointments", // fallback only
  fallbackToDemo: false,
  refreshMs: 10000
};
```

Then:

```bash
cd dashboard
node server.mjs
```

Open http://localhost:3000 — pill should say **Live Supabase**.

## 6. Test flow

1. Message Telegram: `Book dentist tomorrow at 5 PM`  
2. Check Supabase **Table Editor → appointments** (new row)  
3. Dashboard Overview / Calendar / Activity update live (Realtime)

## Troubleshooting

| Issue | Fix |
|-------|-----|
| Dashboard Offline / empty | Anon key missing or wrong URL in `config.js` |
| Insert fails in n8n | Use service_role key; check table RLS policies |
| No realtime updates | Add `appointments` to `supabase_realtime` publication |
| CORS | Use `node server.mjs` (or Supabase direct from browser with anon key) |
