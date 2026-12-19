/* ============================================================
   AI Appointment Agent — LIVE Dashboard (no demo data)
   ============================================================ */

(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasGsap = typeof gsap !== "undefined";
  const cfg = window.DASHBOARD_CONFIG || {};

  const EMPTY = {
    ok: false,
    source: "loading",
    stats: { total: 0, today: 0, upcoming: 0, cancelled: 0 },
    weekCounts: [0, 0, 0, 0, 0, 0, 0],
    bookedDates: [],
    events: [],
    activity: [],
    statusMix: { confirmed: 0, tentative: 0, cancelled: 0, other: 0 },
    error: "",
  };

  let liveData = { ...EMPTY };
  let viewDate = new Date();
  let bookingsChart;
  let intentChart;
  let sidebarOpen = false;
  let introDone = false;

  const loader = document.getElementById("loader");
  const themeToggle = document.getElementById("themeToggle");
  const themeToggleLabel = document.getElementById("themeToggleLabel");
  const menuToggle = document.getElementById("menuToggle");
  const sidebar = document.getElementById("sidebar");
  const clockEl = document.getElementById("clock");
  const activityList = document.getElementById("activityList");
  const calendarGrid = document.getElementById("calendarGrid");
  const monthLabel = document.getElementById("monthLabel");
  const monthEventList = document.getElementById("monthEventList");
  const monthEventCount = document.getElementById("monthEventCount");
  const monthEventSub = document.getElementById("monthEventSub");
  const prevMonth = document.getElementById("prevMonth");
  const nextMonth = document.getElementById("nextMonth");
  const refreshActivity = document.getElementById("refreshActivity");
  const navIndicator = document.getElementById("navIndicator");
  const uptimeFill = document.getElementById("uptimeFill");
  const loaderRing = document.querySelector(".loader__ring");
  const ambientOrbs = document.querySelectorAll(".ambient__orb");
  const dataSourcePill = document.getElementById("dataSourcePill");
  const dataSourceLabel = document.getElementById("dataSourceLabel");
  const chartSourceLabel = document.getElementById("chartSourceLabel");
  const connBanner = document.getElementById("connBanner");
  const connBannerText = document.getElementById("connBannerText");
  const sidebarHint = document.getElementById("sidebarHint");
  const statusLast = document.getElementById("statusLast");
  const statusCal = document.getElementById("statusCal");
  const botPill = document.getElementById("botPill");

  function toEvent(raw) {
    if (!raw) return null;
    const startRaw = raw.start?.dateTime || raw.start?.date || raw.start || raw.date || null;
    if (!startRaw) return null;
    const start = new Date(startRaw);
    if (Number.isNaN(start.getTime())) return null;
    const y = start.getFullYear();
    const m = String(start.getMonth() + 1).padStart(2, "0");
    const d = String(start.getDate()).padStart(2, "0");
    const date = raw.date && /^\d{4}-\d{2}-\d{2}$/.test(raw.date) ? raw.date : `${y}-${m}-${d}`;
    const time =
      raw.time ||
      (String(startRaw).includes("T")
        ? start.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
        : "All day");
    return {
      id: raw.id || `${date}-${raw.title || raw.summary || "event"}`,
      title: raw.title || raw.summary || "Appointment",
      description: raw.description || "",
      start: start.toISOString(),
      end: raw.end?.dateTime || raw.end?.date || raw.end || null,
      date,
      time,
      status: String(raw.status || "confirmed").toLowerCase(),
      chatId: raw.chatId || raw.telegram_chat_id || "",
      googleEventId: raw.google_event_id || raw.googleEventId || "",
    };
  }

  function buildFromEvents(events, source = "google-calendar") {
    const now = new Date();
    const startToday = new Date(now);
    startToday.setHours(0, 0, 0, 0);
    const endToday = new Date(now);
    endToday.setHours(23, 59, 59, 999);
    const weekAhead = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    const stats = {
      total: events.length,
      today: events.filter((e) => {
        const s = new Date(e.start);
        return s >= startToday && s <= endToday;
      }).length,
      upcoming: events.filter((e) => {
        const s = new Date(e.start);
        return s > now && s <= weekAhead;
      }).length,
      cancelled: events.filter((e) => e.status === "cancelled").length,
    };

    const day = now.getDay();
    const mondayOffset = day === 0 ? -6 : 1 - day;
    const weekStart = new Date(now);
    weekStart.setHours(0, 0, 0, 0);
    weekStart.setDate(now.getDate() + mondayOffset);
    const weekCounts = [0, 0, 0, 0, 0, 0, 0];
    events.forEach((e) => {
      const s = new Date(e.start);
      const diff = Math.floor((s - weekStart) / (24 * 60 * 60 * 1000));
      if (diff >= 0 && diff < 7) weekCounts[diff] += 1;
    });

    const activity = events
      .slice()
      .sort((a, b) => String(b.start).localeCompare(String(a.start)))
      .slice(0, 20)
      .map((e) => {
        const when = new Date(e.start);
        const mins = Math.max(0, Math.round((now - when) / 60000));
        let timeLabel = when.toLocaleString([], { weekday: "short", hour: "numeric", minute: "2-digit" });
        if (when < now) {
          if (mins < 60) timeLabel = `${mins}m ago`;
          else if (mins < 1440) timeLabel = `${Math.round(mins / 60)}h ago`;
          else timeLabel = `${Math.round(mins / 1440)}d ago`;
        }
        return {
          icon: e.status === "cancelled" ? "🗑️" : "✅",
          title: e.status === "cancelled" ? "Cancelled" : "Appointment",
          detail: `${e.title} · ${e.date} ${e.time}`,
          time: timeLabel,
        };
      });

    const statusMix = {
      confirmed: events.filter((e) => e.status === "confirmed").length,
      tentative: events.filter((e) => e.status === "tentative").length,
      cancelled: stats.cancelled,
      other: events.filter((e) => !["confirmed", "tentative", "cancelled"].includes(e.status)).length,
    };

    return {
      ok: true,
      source,
      stats,
      weekCounts,
      bookedDates: [...new Set(events.filter((e) => e.status !== "cancelled").map((e) => e.date))],
      events,
      activity,
      statusMix,
      error: "",
    };
  }

  function normalizePayload(json) {
    let payload = json;
    if (Array.isArray(json)) {
      if (!json.length) return buildFromEvents([], "google-calendar");
      if (json[0]?.events || json[0]?.stats) payload = json[0];
      else if (json[0]?.start || json[0]?.summary) {
        return buildFromEvents(json.map(toEvent).filter(Boolean), "google-calendar");
      } else payload = json[0] || {};
    }

    if (payload?.ok === false || payload?.source === "error") {
      return {
        ...EMPTY,
        source: "error",
        error: payload.error || "Calendar API error",
      };
    }

    const events = Array.isArray(payload.events)
      ? payload.events.map(toEvent).filter(Boolean)
      : [];

    if (events.length || payload.source === "google-calendar") {
      const built = buildFromEvents(events, "google-calendar");
      if (payload.statusMix) built.statusMix = payload.statusMix;
      return built;
    }

    return {
      ...EMPTY,
      source: "error",
      error: "Unexpected API response",
    };
  }

  function showBanner(message, isError) {
    if (!connBanner) return;
    if (!message) {
      connBanner.hidden = true;
      return;
    }
    connBanner.hidden = false;
    connBanner.classList.toggle("is-error", !!isError);
    if (connBannerText) connBannerText.textContent = message;
  }

  function updateDataSourceBadge(mode) {
    if (!dataSourcePill || !dataSourceLabel) return;
    dataSourcePill.classList.remove("is-live", "is-demo", "is-error");
    if (mode === "live") {
      dataSourcePill.classList.add("is-live");
      dataSourceLabel.textContent = "Live Google Calendar";
      showBanner("");
      if (sidebarHint) sidebarHint.textContent = "Live · auto-refresh on";
      if (statusCal) {
        statusCal.textContent = "Connected";
        statusCal.className = "ok";
      }
      if (botPill) botPill.style.opacity = "1";
    } else if (mode === "error") {
      dataSourcePill.classList.add("is-error");
      dataSourceLabel.textContent = "Offline";
      showBanner(
        liveData.error ||
          "Cannot reach live data. For Supabase: paste anon key in config.js + run schema.sql. For n8n: start n8n and activate webhooks.",
        true
      );
      if (sidebarHint) sidebarHint.textContent = "Live API offline";
      if (statusCal) {
        statusCal.textContent = "Disconnected";
        statusCal.className = "";
      }
    } else {
      dataSourcePill.classList.add("is-demo");
      dataSourceLabel.textContent = "Connecting…";
      showBanner("Connecting to Google Calendar via n8n…", false);
    }
  }

  async function fetchFromSupabase() {
    const url = (cfg.supabaseUrl || "").trim();
    const key = (cfg.supabaseAnonKey || "").trim();
    if (!url || !key) {
      throw new Error("Add supabaseUrl + supabaseAnonKey in dashboard/js/config.js");
    }
    if (typeof supabase === "undefined" || !supabase.createClient) {
      throw new Error("Supabase SDK failed to load");
    }

    const client = supabase.createClient(url, key);
    const { data, error } = await client
      .from("appointments")
      .select("*")
      .order("starts_at", { ascending: false })
      .limit(200);

    if (error) throw new Error(error.message);

    const events = (data || []).map((row) =>
      toEvent({
        id: row.id,
        title: row.purpose || "Appointment",
        summary: row.purpose,
        description: row.name || "",
        start: row.starts_at,
        end: row.ends_at,
        date: row.appointment_date,
        time: row.appointment_time,
        status: row.status || "confirmed",
        chatId: row.telegram_chat_id || "",
        google_event_id: row.google_event_id || "",
      })
    ).filter(Boolean);

    const built = buildFromEvents(events, "supabase");
    built.ok = true;

    // Realtime subscription (once)
    if (!window.__apptRealtime) {
      window.__apptRealtime = client
        .channel("appointments-live")
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "appointments" },
          () => {
            refreshLive(false);
          }
        )
        .subscribe();
    }

    return built;
  }

  async function fetchAppointments() {
    const mode = (cfg.dataSource || "supabase").toLowerCase();

    try {
      if (mode === "supabase") {
        liveData = await fetchFromSupabase();
        updateDataSourceBadge("live");
        if (dataSourceLabel) dataSourceLabel.textContent = "Live Supabase";
        if (chartSourceLabel) chartSourceLabel.textContent = "Live Supabase";
        if (statusLast) statusLast.textContent = "Just now";
        if (statusCal) {
          statusCal.textContent = "Supabase + Calendar";
          statusCal.className = "ok";
        }
        if (sidebarHint) sidebarHint.textContent = "Live Supabase · realtime on";
        showBanner("");
        return liveData;
      }

      // n8n fallback path
      const url = (cfg.appointmentsUrl || "").trim();
      if (!url) throw new Error("appointmentsUrl missing");
      const res = await fetch(url, { method: "GET", cache: "no-store" });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json) throw new Error((json && json.error) || `HTTP ${res.status}`);
      liveData = normalizePayload(json);
      if (liveData.source === "error") updateDataSourceBadge("error");
      else {
        updateDataSourceBadge("live");
        if (chartSourceLabel) chartSourceLabel.textContent = "Live calendar";
        if (statusLast) statusLast.textContent = "Just now";
      }
      return liveData;
    } catch (err) {
      liveData = {
        ...EMPTY,
        source: "error",
        error: String(err.message || err),
      };
      updateDataSourceBadge("error");
      if (chartSourceLabel) chartSourceLabel.textContent = "Unavailable";
      return liveData;
    }
  }

  function bookedDaySetForMonth(year, month) {
    const set = new Set();
    const addIso = (iso) => {
      if (!iso) return;
      const parts = String(iso).slice(0, 10).split("-");
      if (parts.length !== 3) return;
      if (Number(parts[0]) === year && Number(parts[1]) - 1 === month) {
        set.add(Number(parts[2]));
      }
    };
    (liveData.bookedDates || []).forEach(addIso);
    (liveData.events || []).forEach((e) => {
      if (e.status === "cancelled") return;
      addIso(e.date);
    });
    return set;
  }

  function applyStatsToDom(animateNumbers = false) {
    const s = liveData.stats || EMPTY.stats;
    [
      ["statTotal", s.total],
      ["statToday", s.today],
      ["statUpcoming", s.upcoming],
      ["statCancelled", s.cancelled],
    ].forEach(([id, value]) => {
      const el = document.getElementById(id);
      if (!el) return;
      if (animateNumbers) animateCountEl(el, Number(value || 0));
      else el.textContent = String(value ?? 0);
    });

    const todayDelta = document.getElementById("deltaToday");
    if (todayDelta) {
      const next = (liveData.events || [])
        .filter((e) => e.start && new Date(e.start) >= new Date())
        .sort((a, b) => String(a.start).localeCompare(String(b.start)))[0];
      todayDelta.textContent = next ? `Next at ${next.time}` : "No upcoming today";
    }
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function statusClass(status) {
    const s = String(status || "confirmed").toLowerCase();
    if (s === "confirmed" || s === "cancelled" || s === "tentative") return s;
    return "other";
  }

  async function cancelAppointment(id, button) {
    if (!id) return;
    const ok = window.confirm("Cancel this appointment? The user will be notified on Telegram.");
    if (!ok) return;
    if (button) {
      button.disabled = true;
      button.textContent = "Cancelling…";
    }
    try {
      const res = await fetch("/api/appointments/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        throw new Error(json?.error || `HTTP ${res.status}`);
      }
      if (json.telegramError) {
        console.warn("Telegram notify failed:", json.telegramError);
      }
      await refreshLive(false);
    } catch (err) {
      alert(`Could not cancel: ${err.message || err}`);
      if (button) {
        button.disabled = false;
        button.textContent = "Cancel";
      }
    }
  }

  function renderMonthEventList() {
    if (!monthEventList) return;
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const monthName = viewDate.toLocaleString(undefined, { month: "long", year: "numeric" });
    const now = new Date();
    const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

    const monthEvents = (liveData.events || [])
      .filter((e) => {
        const parts = String(e.date || "").split("-");
        return Number(parts[0]) === year && Number(parts[1]) - 1 === month;
      })
      .sort((a, b) => String(a.start).localeCompare(String(b.start)));

    const activeCount = monthEvents.filter((e) => e.status !== "cancelled").length;
    if (monthEventCount) monthEventCount.textContent = String(activeCount);
    if (monthEventSub) {
      monthEventSub.textContent = monthEvents.length
        ? `${activeCount} active · ${monthEvents.length} total in ${monthName}`
        : `Nothing booked in ${monthName} yet`;
    }

    if (!monthEvents.length) {
      monthEventList.innerHTML = `<li class="event-list__empty">
        <strong>No appointments</strong>
        <span>${
          liveData.source === "error"
            ? "Connect Supabase or the calendar webhook to load bookings."
            : "Send a booking message on Telegram to fill this month."
        }</span>
      </li>`;
      return;
    }

    monthEventList.innerHTML = monthEvents
      .map((e) => {
        const dayNum = String(e.date || "").slice(8, 10);
        const dow = e.start
          ? new Date(e.start).toLocaleDateString(undefined, { weekday: "short" })
          : "";
        const person = (e.description || "").trim();
        const st = statusClass(e.status);
        const isToday = e.date === todayKey;
        const isPast = e.start && new Date(e.start) < now && !isToday;
        const isCancelled = st === "cancelled";
        const classes = [
          "event-list__item",
          isToday ? "is-today" : "",
          isPast ? "is-past" : "",
          isCancelled ? "is-cancelled" : "",
        ]
          .filter(Boolean)
          .join(" ");

        const actions = isCancelled
          ? `<span class="event-list__status event-list__status--cancelled">cancelled</span>`
          : `<div class="event-list__actions">
              <span class="event-list__status event-list__status--${st}">${escapeHtml(st)}</span>
              <button type="button" class="btn-cancel" data-cancel-id="${escapeHtml(e.id)}" aria-label="Cancel appointment">Cancel</button>
            </div>`;

        return `
      <li class="${classes}">
        <div class="event-list__date" aria-hidden="true">
          <span class="event-list__daynum">${escapeHtml(dayNum)}</span>
          <span class="event-list__dow">${escapeHtml(dow)}</span>
        </div>
        <div class="event-list__body">
          <p class="event-list__title">${escapeHtml(e.title)}</p>
          <p class="event-list__meta">
            <time datetime="${escapeHtml(e.start || e.date)}">${escapeHtml(e.time)}</time>
            ${person ? `<span class="event-list__person">${escapeHtml(person)}</span>` : ""}
          </p>
        </div>
        ${actions}
      </li>`;
      })
      .join("");

    monthEventList.querySelectorAll("[data-cancel-id]").forEach((btn) => {
      btn.addEventListener("click", (ev) => {
        ev.preventDefault();
        cancelAppointment(btn.getAttribute("data-cancel-id"), btn);
      });
    });

    if (hasGsap && !reduceMotion) {
      gsap.fromTo(
        monthEventList.querySelectorAll(".event-list__item"),
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 0.35, stagger: 0.04, ease: "power2.out", overwrite: true }
      );
    }
  }

  function moveNavIndicator(link, animate = true) {
    if (!navIndicator || !link) return;
    const top = link.offsetTop;
    const height = link.offsetHeight;
    if (hasGsap && animate && !reduceMotion) {
      gsap.to(navIndicator, { y: top, height, duration: 0.45, ease: "power3.out" });
    } else {
      navIndicator.style.transform = `translateY(${top}px)`;
      navIndicator.style.height = `${height}px`;
    }
  }

  function bindHoverLift(selector) {
    if (!hasGsap || reduceMotion) return;
    document.querySelectorAll(selector).forEach((el) => {
      el.addEventListener("mouseenter", () => gsap.to(el, { y: -4, duration: 0.35, ease: "power2.out" }));
      el.addEventListener("mouseleave", () => gsap.to(el, { y: 0, duration: 0.4, ease: "power2.out" }));
    });
  }

  const THEME_KEY = "appt-agent-theme";
  function applyTheme(mode) {
    document.body.classList.toggle("theme-light", mode === "light");
    document.body.classList.toggle("theme-dark", mode !== "light");
    localStorage.setItem(THEME_KEY, mode);
    if (themeToggleLabel) themeToggleLabel.textContent = mode === "light" ? "Dark mode" : "Light mode";
    if (bookingsChart || intentChart) renderCharts();
  }
  applyTheme(localStorage.getItem(THEME_KEY) || "dark");

  themeToggle?.addEventListener("click", () => {
    const next = document.body.classList.contains("theme-light") ? "dark" : "light";
    applyTheme(next);
  });

  function setSidebar(open) {
    sidebarOpen = open;
    sidebar?.classList.toggle("is-open", open);
    if (!sidebar || !hasGsap || reduceMotion || window.innerWidth > 860) return;
    gsap.to(sidebar, {
      x: open ? 0 : "-105%",
      duration: 0.45,
      ease: open ? "power3.out" : "power2.in",
    });
  }
  if (sidebar && hasGsap) gsap.set(sidebar, { x: window.innerWidth <= 860 ? "-105%" : 0 });
  menuToggle?.addEventListener("click", () => setSidebar(!sidebarOpen));

  document.querySelectorAll(".nav-link").forEach((link) => {
    link.addEventListener("click", () => {
      document.querySelectorAll(".nav-link").forEach((l) => l.classList.remove("is-active"));
      link.classList.add("is-active");
      moveNavIndicator(link);
      if (window.innerWidth <= 860) setSidebar(false);
    });
  });

  window.addEventListener("resize", () => {
    moveNavIndicator(document.querySelector(".nav-link.is-active"), false);
    if (window.innerWidth > 860 && sidebar && hasGsap) {
      sidebarOpen = false;
      gsap.set(sidebar, { x: 0 });
    } else if (sidebar && hasGsap && !sidebarOpen) {
      gsap.set(sidebar, { x: "-105%" });
    }
  });

  function tickClock() {
    if (!clockEl) return;
    const now = new Date();
    clockEl.dateTime = now.toISOString();
    clockEl.textContent = now.toLocaleString(undefined, {
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  }
  tickClock();
  setInterval(tickClock, 30_000);

  function animateCountEl(el, target) {
    if (hasGsap && !reduceMotion) {
      const obj = { val: Number(el.textContent) || 0 };
      gsap.to(obj, {
        val: target,
        duration: 0.8,
        ease: "power2.out",
        onUpdate: () => {
          el.textContent = String(Math.round(obj.val));
        },
      });
    } else {
      el.textContent = String(target);
    }
  }

  function chartColors() {
    const light = document.body.classList.contains("theme-light");
    return {
      text: light ? "#525252" : "#8a8a8a",
      grid: light ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.06)",
      line: "#3b82f6",
      fill: "rgba(59,130,246,0.18)",
    };
  }

  function renderCharts() {
    if (typeof Chart === "undefined") return;
    const c = chartColors();
    const bookingsCtx = document.getElementById("bookingsChart");
    const intentCtx = document.getElementById("intentChart");
    if (bookingsChart) bookingsChart.destroy();
    if (intentChart) intentChart.destroy();

    const week = liveData.weekCounts || [0, 0, 0, 0, 0, 0, 0];
    const mix = liveData.statusMix || EMPTY.statusMix;

    if (bookingsCtx) {
      bookingsChart = new Chart(bookingsCtx, {
        type: "line",
        data: {
          labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
          datasets: [
            {
              label: "Bookings",
              data: week,
              borderColor: c.line,
              backgroundColor: c.fill,
              fill: true,
              tension: 0.4,
              pointRadius: 4,
              pointBackgroundColor: "#93c5fd",
              borderWidth: 2.5,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            x: { ticks: { color: c.text }, grid: { color: c.grid } },
            y: {
              beginAtZero: true,
              ticks: { color: c.text, stepSize: 1, precision: 0 },
              grid: { color: c.grid },
            },
          },
        },
      });
    }

    if (intentCtx) {
      const values = [mix.confirmed, mix.tentative, mix.cancelled, mix.other];
      const hasAny = values.some((v) => v > 0);
      intentChart = new Chart(intentCtx, {
        type: "doughnut",
        data: {
          labels: ["Confirmed", "Tentative", "Cancelled", "Other"],
          datasets: [
            {
              data: hasAny ? values : [1],
              backgroundColor: hasAny
                ? ["#3b82f6", "#60a5fa", "#f87171", "#525252"]
                : ["#262626"],
              borderWidth: 0,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: "bottom",
              labels: { color: c.text, boxWidth: 12, padding: 14 },
            },
          },
          cutout: "64%",
        },
      });
    }
  }

  function renderCalendar(date, animate = true) {
    if (!calendarGrid || !monthLabel) return;
    const year = date.getFullYear();
    const month = date.getMonth();
    monthLabel.textContent = date.toLocaleString(undefined, { month: "long", year: "numeric" });

    const firstDow = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const today = new Date();
    const booked = bookedDaySetForMonth(year, month);

    const dows = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
    const cells = dows.map((d) => `<div class="cal__dow">${d}</div>`);
    for (let i = 0; i < firstDow; i += 1) cells.push(`<div class="cal__day" aria-hidden="true"></div>`);

    for (let day = 1; day <= daysInMonth; day += 1) {
      const isToday =
        day === today.getDate() && month === today.getMonth() && year === today.getFullYear();
      const hasEvent = booked.has(day);
      const dayEvents = (liveData.events || []).filter((e) => {
        const parts = String(e.date).split("-");
        return Number(parts[0]) === year && Number(parts[1]) - 1 === month && Number(parts[2]) === day;
      });
      const title = dayEvents.map((e) => `${e.time} · ${e.title}`).join("\n");
      const classes = ["cal__day", "is-in-month", isToday ? "is-today" : "", hasEvent ? "has-event" : ""]
        .filter(Boolean)
        .join(" ");
      cells.push(`<div class="${classes}" title="${title.replace(/"/g, "'")}">${day}</div>`);
    }

    calendarGrid.innerHTML = cells.join("");
    renderMonthEventList();
    if (hasGsap && animate && !reduceMotion && introDone) {
      gsap.from(".cal__day.has-event", {
        opacity: 0.3,
        scale: 0.9,
        duration: 0.25,
        stagger: 0.02,
        ease: "power2.out",
      });
    }
  }

  prevMonth?.addEventListener("click", () => {
    viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1);
    renderCalendar(viewDate, false);
  });
  nextMonth?.addEventListener("click", () => {
    viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1);
    renderCalendar(viewDate, false);
  });

  function renderActivity(items, animate = true) {
    if (!activityList) return;
    if (!items || !items.length) {
      activityList.innerHTML = `<li class="event-list__empty" style="padding:0.75rem">No activity yet. Send a booking message on Telegram.</li>`;
      return;
    }
    activityList.innerHTML = items
      .map(
        (item) => `
      <li class="activity__item">
        <span class="activity__icon" aria-hidden="true">${item.icon}</span>
        <div>
          <h3>${item.title}</h3>
          <p>${item.detail}</p>
        </div>
        <time class="activity__time">${item.time}</time>
      </li>`
      )
      .join("");

    if (hasGsap && animate && !reduceMotion && introDone) {
      gsap.from(".activity__item", {
        opacity: 0,
        x: -12,
        duration: 0.35,
        stagger: 0.04,
        ease: "power3.out",
      });
    }
  }

  async function refreshLive(animate = false) {
    await fetchAppointments();
    applyStatsToDom(animate);
    renderCharts();
    renderCalendar(viewDate, animate);
    renderActivity(liveData.activity, animate);
  }

  refreshActivity?.addEventListener("click", async () => {
    if (hasGsap && !reduceMotion) {
      gsap.to(refreshActivity, { rotate: "+=180", duration: 0.35, ease: "power2.inOut" });
    }
    await refreshLive(true);
  });

  document.getElementById("retryConn")?.addEventListener("click", () => refreshLive(true));

  function runIntro() {
    moveNavIndicator(document.querySelector(".nav-link.is-active"), false);

    const finish = () => {
      introDone = true;
      applyStatsToDom(true);
      renderCharts();
      renderCalendar(viewDate, false);
      renderActivity(liveData.activity, false);
      if (uptimeFill) {
        if (hasGsap) gsap.to(uptimeFill, { width: liveData.ok ? "99%" : "40%", duration: 0.8 });
        else uptimeFill.style.width = liveData.ok ? "99%" : "40%";
      }
      bindHoverLift(".stat-card, .panel.glass");
    };

    if (!hasGsap || reduceMotion) {
      loader?.classList.add("is-hidden");
      loader?.setAttribute("aria-busy", "false");
      finish();
      return;
    }

    ambientOrbs.forEach((orb, i) => {
      gsap.to(orb, {
        x: i === 0 ? 40 : -30,
        y: i === 0 ? 25 : -40,
        duration: 8 + i * 2,
        yoyo: true,
        repeat: -1,
        ease: "sine.inOut",
      });
    });
    if (loaderRing) {
      gsap.to(loaderRing, { rotation: 360, duration: 0.9, repeat: -1, ease: "none", transformOrigin: "50% 50%" });
    }

    gsap.set([".sidebar", ".topbar", "[data-animate='card']", "[data-animate='panel']", ".footer"], { opacity: 0 });
    gsap.set("[data-animate='card']", { y: 24 });
    gsap.set("[data-animate='panel']", { y: 28 });
    gsap.set(".sidebar", { x: window.innerWidth <= 860 ? "-105%" : -20 });
    gsap.set(".topbar", { y: -12 });

    gsap
      .timeline({
        defaults: { ease: "power3.out" },
        onComplete: () => {
          loader?.setAttribute("aria-busy", "false");
          finish();
        },
      })
      .to(loader, { opacity: 0, duration: 0.35, delay: 0.2 })
      .set(loader, { display: "none" })
      .to(".sidebar", { opacity: 1, x: window.innerWidth <= 860 ? "-105%" : 0, duration: 0.55 })
      .to(".topbar", { opacity: 1, y: 0, duration: 0.45 }, "-=0.35")
      .to("[data-animate='card']", { opacity: 1, y: 0, duration: 0.45, stagger: 0.06 }, "-=0.2")
      .to("[data-animate='panel']", { opacity: 1, y: 0, duration: 0.5, stagger: 0.08 }, "-=0.15")
      .to(".footer", { opacity: 1, duration: 0.3 }, "-=0.2");

    gsap.to(".pill__dot", {
      scale: 1.3,
      opacity: 0.7,
      duration: 0.9,
      yoyo: true,
      repeat: -1,
      ease: "sine.inOut",
    });
  }

  window.addEventListener("load", async () => {
    updateDataSourceBadge("loading");
    await fetchAppointments();
    requestAnimationFrame(() => runIntro());

    const ms = Number(cfg.refreshMs || 10000);
    if (ms > 0) setInterval(() => refreshLive(false), ms);

    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) refreshLive(false);
    });
  });
})();
