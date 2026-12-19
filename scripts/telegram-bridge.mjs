#!/usr/bin/env node
/**
 * Local Telegram → n8n bridge (single-instance).
 * Telegram cannot reach http://localhost webhooks, so this polls getUpdates
 * and forwards each update once to the n8n webhook.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const lockPath = path.join(root, ".telegram-bridge.lock");
const offsetPath = path.join(root, ".telegram-bridge-offset");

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

loadEnv(path.join(root, ".env"));

const token = process.env.TELEGRAM_BOT_TOKEN;
const n8nUrl = (process.env.N8N_WEBHOOK_URL || process.env.WEBHOOK_URL || "http://localhost:5678/").replace(
  /\/?$/,
  "/"
);
const webhook = `${n8nUrl}webhook/telegram-appointment`;

if (!token) {
  console.error("Missing TELEGRAM_BOT_TOKEN in .env");
  process.exit(1);
}

function log(...args) {
  const line = `[${new Date().toISOString()}] ${args.join(" ")}`;
  console.log(line);
}

function acquireLock() {
  if (fs.existsSync(lockPath)) {
    const oldPid = Number(fs.readFileSync(lockPath, "utf8").trim());
    if (oldPid && oldPid !== process.pid) {
      try {
        process.kill(oldPid, "SIGTERM");
        log(`Stopped previous bridge pid ${oldPid}`);
      } catch {
        /* stale */
      }
    }
  }
  fs.writeFileSync(lockPath, String(process.pid));
}

function releaseLock() {
  try {
    if (fs.existsSync(lockPath) && fs.readFileSync(lockPath, "utf8").trim() === String(process.pid)) {
      fs.unlinkSync(lockPath);
    }
  } catch {
    /* ignore */
  }
}

function loadOffset() {
  try {
    if (fs.existsSync(offsetPath)) {
      const n = Number(String(fs.readFileSync(offsetPath, "utf8")).trim());
      if (Number.isFinite(n) && n > 0) return n;
    }
  } catch {
    /* ignore */
  }
  return 0;
}

function saveOffset(n) {
  fs.writeFileSync(offsetPath, `${n}\n`);
}

const api = async (method, body) => {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const j = await res.json();
  if (!j.ok) throw new Error(`${method}: ${j.description || JSON.stringify(j)}`);
  return j.result;
};

const seen = new Set();
let offset = loadOffset();
let polls = 0;

async function forward(u) {
  const text = u.message?.text;
  const chat = u.message?.chat?.id;
  log(`[update ${u.update_id}] chat=${chat} text=${JSON.stringify(text || "")}`);
  const res = await fetch(webhook, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(u),
  });
  const body = await res.text();
  log(`  → n8n ${res.status} ${body.slice(0, 160)}`);
  if (!res.ok) throw new Error(`n8n HTTP ${res.status}`);
}

async function main() {
  acquireLock();
  process.on("exit", releaseLock);
  for (const sig of ["SIGINT", "SIGTERM"]) {
    process.on(sig, () => {
      releaseLock();
      process.exit(0);
    });
  }

  await api("deleteWebhook", { drop_pending_updates: false });
  const me = await api("getMe");
  log(`Bridge ready for @${me.username} (pid ${process.pid})`);
  log(`Forwarding → ${webhook}`);
  log(`Offset ${offset || "(start)"} — message the bot now.\n`);

  // Quick n8n reachability check (does not execute a user reply)
  try {
    const health = await fetch((n8nUrl.replace(/\/$/, "") || "http://localhost:5678") + "/healthz");
    log(`n8n health → ${health.status}`);
  } catch (err) {
    log(`WARNING: n8n unreachable: ${err.message}`);
  }

  for (;;) {
    try {
      polls += 1;
      if (polls % 3 === 1) log(`polling… (offset=${offset})`);
      const updates = await api("getUpdates", {
        offset,
        timeout: 25,
        allowed_updates: ["message"],
      });
      for (const u of updates) {
        offset = u.update_id + 1;
        saveOffset(offset);
        if (seen.has(u.update_id)) {
          log(`[skip duplicate ${u.update_id}]`);
          continue;
        }
        seen.add(u.update_id);
        if (u.message?.from?.is_bot) continue;
        // Empty text still goes through Has Text? → empty reply path
        try {
          await forward(u);
        } catch (err) {
          log(`  → forward failed: ${err.message}`);
        }
      }
    } catch (err) {
      log(`Poll error: ${err.message}`);
      await new Promise((r) => setTimeout(r, 2500));
    }
  }
}

main().catch((err) => {
  console.error(err);
  releaseLock();
  process.exit(1);
});
