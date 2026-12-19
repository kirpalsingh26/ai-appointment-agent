/* ============================================================
   LIVE config — Supabase is the primary data source
   ============================================================ */

window.DASHBOARD_CONFIG = {
  // "supabase" (recommended) | "n8n"
  dataSource: "supabase",

  // From Supabase → Project Settings → API
  supabaseUrl: "https://lattfchhyqqgqmzfrwnm.supabase.co",
  // Paste your anon public key here (safe for browser with RLS):
  supabaseAnonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxhdHRmY2hoeXFxZ3FtemZyd25tIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODU5ODQ5MTMsImV4cCI6MjEwMTU2MDkxM30.PhuHuas1FRRR1LwY1xmkzsecmUXjuEZ2g2RzfOYvPx4",

  // Fallback if dataSource is "n8n"
  appointmentsUrl: "/api/appointments",

  fallbackToDemo: false,
  refreshMs: 10000
};
