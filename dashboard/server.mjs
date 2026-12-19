/**
 * Live dashboard server
 * - Serves the dashboard UI
 * - Proxies /api/appointments → n8n (optional)
 * - POST /api/appointments/cancel → Supabase cancel + Telegram notify
 */

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import net from "node:net";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

function loadEnv(file) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!m) continue;
    let v = m[2].trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    if (!process.env[m[1]]) process.env[m[1]] = v;
  }
}

loadEnv(path.join(ROOT, ".env"));

const N8N_URL =
  process.env.N8N_APPOINTMENTS_URL ||
  "http://localhost:5678/webhook/appointments";
const SUPABASE_URL = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
const SUPABASE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || "";
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || "";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
};

function send(res, status, body, headers = {}) {
  res.writeHead(status, headers);
  res.end(body);
}

function json(res, status, obj) {
  return send(res, status, JSON.stringify(obj), {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Cache-Control": "no-store",
  });
}

function emptyPayload(error) {
  return JSON.stringify({
    ok: false,
    source: "error",
    error: error || "n8n webhook unreachable",
    generatedAt: new Date().toISOString(),
    stats: { total: 0, today: 0, upcoming: 0, cancelled: 0 },
    weekCounts: [0, 0, 0, 0, 0, 0, 0],
    bookedDates: [],
    events: [],
    activity: [],
    statusMix: { confirmed: 0, tentative: 0, cancelled: 0, other: 0 },
  });
}

function canListen(port) {
  return new Promise((resolve) => {
    const tester = net
      .createServer()
      .once("error", () => resolve(false))
      .once("listening", () => {
        tester.close(() => resolve(true));
      })
      .listen(port, "0.0.0.0");
  });
}

async function pickPort(preferred) {
  for (const p of [preferred, 3001, 3002, 3080, 4000]) {
    if (await canListen(p)) return p;
  }
  throw new Error("No free port found for dashboard");
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8");
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (err) {
        reject(new Error("Invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

async function supabaseRequest(pathname, { method = "GET", body, prefer } = {}) {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env");
  }
  const headers = {
    apikey: SUPABASE_KEY,
    Authorization: `Bearer ${SUPABASE_KEY}`,
    "Content-Type": "application/json",
  };
  if (prefer) headers.Prefer = prefer;
  const res = await fetch(`${SUPABASE_URL}${pathname}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) {
    const msg = typeof data === "object" ? data?.message || data?.error || text : text;
    throw new Error(msg || `Supabase HTTP ${res.status}`);
  }
  return data;
}

async function sendTelegram(chatId, text) {
  if (!TELEGRAM_BOT_TOKEN) throw new Error("Missing TELEGRAM_BOT_TOKEN in .env");
  if (!chatId) throw new Error("No telegram_chat_id on appointment");
  const res = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text }),
  });
  const data = await res.json();
  if (!data.ok) throw new Error(data.description || "Telegram send failed");
  return data.result;
}

async function cancelAppointment(req, res) {
  try {
    const body = await readBody(req);
    const id = String(body.id || "").trim();
    if (!id) return json(res, 400, { ok: false, error: "Appointment id required" });

    const rows = await supabaseRequest(
      `/rest/v1/appointments?id=eq.${encodeURIComponent(id)}&select=*`,
      { method: "GET" }
    );
    const appt = Array.isArray(rows) ? rows[0] : null;
    if (!appt) return json(res, 404, { ok: false, error: "Appointment not found" });

    if (String(appt.status).toLowerCase() === "cancelled") {
      return json(res, 200, { ok: true, alreadyCancelled: true, appointment: appt });
    }

    const updated = await supabaseRequest(
      `/rest/v1/appointments?id=eq.${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        prefer: "return=representation",
        body: { status: "cancelled" },
      }
    );
    const row = Array.isArray(updated) ? updated[0] : updated;

    const purpose = row.purpose || appt.purpose || "Appointment";
    const date = row.appointment_date || appt.appointment_date || "";
    const time = row.appointment_time || appt.appointment_time || "";
    const name = row.name || appt.name || "";
    const chatId = row.telegram_chat_id || appt.telegram_chat_id;

    const msg =
      `❌ Your appointment has been cancelled.\n\n` +
      `📝 Purpose: ${purpose}\n` +
      `📅 Date: ${date}\n` +
      `🕐 Time: ${time}` +
      (name ? `\n👤 Name: ${name}` : "") +
      `\n\nMessage the bot anytime to book a new slot.`;

    let telegram = null;
    let telegramError = "";
    try {
      telegram = await sendTelegram(chatId, msg);
    } catch (err) {
      telegramError = String(err.message || err);
    }

    return json(res, 200, {
      ok: true,
      appointment: row,
      telegramSent: Boolean(telegram),
      telegramError: telegramError || undefined,
    });
  } catch (err) {
    return json(res, 500, { ok: false, error: String(err.message || err) });
  }
}

async function proxyAppointments(res) {
  try {
    const upstream = await fetch(N8N_URL, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(20000),
    });
    const text = await upstream.text();
    if (!upstream.ok) {
      return send(res, 502, emptyPayload(`n8n HTTP ${upstream.status}: ${text.slice(0, 200)}`), {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "no-store",
      });
    }
    let body = text;
    try {
      const parsed = JSON.parse(text);
      const payload = Array.isArray(parsed) ? parsed[0] : parsed;
      body = JSON.stringify(payload);
    } catch {
      /* keep raw */
    }
    return send(res, 200, body, {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "no-store",
    });
  } catch (err) {
    return send(res, 503, emptyPayload(String(err.message || err)), {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "no-store",
    });
  }
}

function serveStatic(req, res) {
  let urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
  if (urlPath === "/") urlPath = "/index.html";
  const filePath = path.join(__dirname, urlPath);
  if (!filePath.startsWith(__dirname)) {
    return send(res, 403, "Forbidden");
  }
  fs.readFile(filePath, (err, data) => {
    if (err) return send(res, 404, "Not found");
    const ext = path.extname(filePath);
    send(res, 200, data, { "Content-Type": MIME[ext] || "application/octet-stream" });
  });
}

const preferred = Number(process.env.PORT || 3000);

const server = http.createServer((req, res) => {
  const url = (req.url || "/").split("?")[0];
  if (req.method === "OPTIONS") {
    return send(res, 204, "", {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    });
  }
  if (url === "/api/appointments/cancel" && req.method === "POST") {
    return void cancelAppointment(req, res);
  }
  if (url.startsWith("/api/appointments") && req.method === "GET") {
    return void proxyAppointments(res);
  }
  if (url.startsWith("/api/health")) {
    return send(
      res,
      200,
      JSON.stringify({
        ok: true,
        n8nUrl: N8N_URL,
        supabase: Boolean(SUPABASE_URL && SUPABASE_KEY),
        telegram: Boolean(TELEGRAM_BOT_TOKEN),
      }),
      { "Content-Type": "application/json" }
    );
  }
  return serveStatic(req, res);
});

pickPort(preferred)
  .then((port) => {
    server.listen(port, () => {
      console.log(`\nApptAgent dashboard (LIVE)`);
      console.log(`  UI:     http://localhost:${port}`);
      console.log(`  API:    http://localhost:${port}/api/appointments`);
      console.log(`  Cancel: POST http://localhost:${port}/api/appointments/cancel`);
      console.log(`  Proxy → ${N8N_URL}`);
      console.log(`\nTip: With Supabase, set anon key in js/config.js — dashboard reads DB directly.\n`);
    });
  })
  .catch((err) => {
    console.error(err.message || err);
    process.exit(1);
  });
