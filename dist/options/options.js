"use strict";
(() => {
  // src/types.ts
  var DEFAULT_STORAGE = {
    whitelist: [],
    session: {
      isLocked: false,
      targetEndTime: null,
      startedAt: null
    },
    settings: {
      passwordHash: null,
      salt: null,
      strictMode: true
    },
    stats: {
      totalStudyMs: 0,
      blockCount: 0,
      lastStudyDate: null,
      dailyStudyMs: {}
    }
  };

  // src/lib/storage.ts
  async function getStorage() {
    const keys = ["whitelist", "session", "settings", "stats"];
    const data = await chrome.storage.sync.get(keys);
    return {
      whitelist: data.whitelist ?? DEFAULT_STORAGE.whitelist,
      session: { ...DEFAULT_STORAGE.session, ...data.session ?? {} },
      settings: { ...DEFAULT_STORAGE.settings, ...data.settings ?? {} },
      stats: { ...DEFAULT_STORAGE.stats, ...data.stats ?? {} }
    };
  }
  async function setStorage(patch) {
    await chrome.storage.sync.set(patch);
  }

  // src/lib/domain.ts
  function normalizeDomain(input) {
    const trimmed = input.trim().toLowerCase();
    if (!trimmed) {
      return null;
    }
    if (/^[a-z0-9.-]+$/.test(trimmed)) {
      return trimmed.replace(/^\.+/, "").replace(/\.+$/, "");
    }
    try {
      const url = new URL(trimmed.startsWith("http") ? trimmed : `https://${trimmed}`);
      const host = url.hostname.toLowerCase();
      return host.startsWith("www.") ? host.slice(4) : host;
    } catch {
      return null;
    }
  }

  // src/lib/crypto.ts
  function randomSalt(bytes = 16) {
    const array = new Uint8Array(bytes);
    crypto.getRandomValues(array);
    return Array.from(array, (b) => b.toString(16).padStart(2, "0")).join("");
  }
  async function hashPassword(password, salt) {
    const data = new TextEncoder().encode(`${salt}:${password}`);
    const digest = await crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
  }
  async function verifyPassword(password, salt, expectedHash) {
    if (!salt || !expectedHash) {
      return false;
    }
    const actual = await hashPassword(password, salt);
    return actual === expectedHash;
  }

  // src/options/options.ts
  function $(id) {
    const el = document.getElementById(id);
    if (!el) {
      throw new Error(`Missing element: ${id}`);
    }
    return el;
  }
  function message(text) {
    const box = $("message");
    box.textContent = text;
    if (text) {
      setTimeout(() => {
        if (box.textContent === text) {
          box.textContent = "";
        }
      }, 2e3);
    }
  }
  function currentPasswordEnabled(storage) {
    return Boolean(storage.settings.passwordHash);
  }
  async function requirePassword(reason) {
    const storage = await getStorage();
    if (!currentPasswordEnabled(storage)) {
      return true;
    }
    const input = window.prompt(`Enter password (${reason})`);
    if (!input) {
      return false;
    }
    const ok = await verifyPassword(input, storage.settings.salt, storage.settings.passwordHash);
    if (!ok) {
      message("Incorrect password.");
      return false;
    }
    return true;
  }
  async function renderWhitelist() {
    const storage = await getStorage();
    const list = $("whitelist");
    list.innerHTML = "";
    if (storage.whitelist.length === 0) {
      const empty = document.createElement("li");
      empty.className = "empty";
      empty.textContent = "No whitelisted domains yet.";
      list.appendChild(empty);
      return;
    }
    for (const item of storage.whitelist) {
      const li = document.createElement("li");
      li.textContent = item.domain;
      const remove = document.createElement("button");
      remove.textContent = "Remove";
      remove.dataset.domain = item.domain;
      remove.addEventListener("click", async () => {
        const ok = await requirePassword("to edit whitelist");
        if (!ok) {
          return;
        }
        const current = await getStorage();
        await setStorage({
          whitelist: current.whitelist.filter((entry) => entry.domain !== item.domain)
        });
        await renderWhitelist();
      });
      li.appendChild(remove);
      list.appendChild(li);
    }
  }
  async function addDomain() {
    const ok = await requirePassword("to edit whitelist");
    if (!ok) {
      return;
    }
    const input = $("domain-input");
    const domain = normalizeDomain(input.value);
    if (!domain) {
      message("Invalid domain.");
      return;
    }
    const storage = await getStorage();
    if (storage.whitelist.some((item) => item.domain === domain)) {
      message("Domain already whitelisted.");
      return;
    }
    await setStorage({ whitelist: [...storage.whitelist, { domain }] });
    input.value = "";
    await renderWhitelist();
  }
  async function togglePassword() {
    const storage = await getStorage();
    const input = $("password-input");
    if (currentPasswordEnabled(storage)) {
      const ok = await requirePassword("to remove password");
      if (!ok) {
        return;
      }
      await setStorage({
        settings: { ...storage.settings, passwordHash: null, salt: null }
      });
      input.value = "";
      message("Password removed.");
      return;
    }
    if (!input.value) {
      message("Enter a password first.");
      return;
    }
    const salt = randomSalt();
    const passwordHash = await hashPassword(input.value, salt);
    await setStorage({ settings: { ...storage.settings, passwordHash, salt } });
    input.value = "";
    message("Password set.");
  }
  async function updatePasswordStatus() {
    const storage = await getStorage();
    $("password-status").textContent = currentPasswordEnabled(storage) ? "Password protection enabled." : "No password set.";
  }
  async function toggleStrictMode() {
    const ok = await requirePassword("to change strict mode");
    if (!ok) {
      return;
    }
    const storage = await getStorage();
    await setStorage({
      settings: { ...storage.settings, strictMode: !storage.settings.strictMode }
    });
    await renderStrictMode();
  }
  async function renderStrictMode() {
    const storage = await getStorage();
    const toggle = $("strict-toggle");
    toggle.checked = storage.settings.strictMode;
  }
  function formatDuration(ms) {
    if (ms <= 0) {
      return "0m";
    }
    const minutes = Math.floor(ms / 6e4);
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    if (hours === 0) {
      return `${remainingMinutes}m`;
    }
    if (remainingMinutes === 0) {
      return `${hours}h`;
    }
    return `${hours}h${remainingMinutes}m`;
  }
  function getColorLevel(ms, maxMs) {
    if (ms <= 0) {
      return "#0f172a";
    }
    if (maxMs <= 0) {
      return "#0e4429";
    }
    const ratio = ms / maxMs;
    if (ratio <= 0.25) {
      return "#0e4429";
    }
    if (ratio <= 0.5) {
      return "#006d32";
    }
    if (ratio <= 0.75) {
      return "#26a641";
    }
    return "#39d353";
  }
  function toDateKey(timestamp) {
    const date = new Date(timestamp);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }
  function getWeekdayIndex(date) {
    return (date.getDay() + 6) % 7;
  }
  var currentYear = (/* @__PURE__ */ new Date()).getFullYear();
  var currentMonth = (/* @__PURE__ */ new Date()).getMonth();
  async function renderStats() {
    const storage = await getStorage();
    const daily = storage.stats.dailyStudyMs ?? {};
    const entries = Object.entries(daily);
    const totalMs = entries.reduce((sum, [, ms]) => sum + ms, 0);
    const activeDays = entries.filter(([, ms]) => ms > 0).length;
    const bestMs = entries.reduce((max, [, ms]) => Math.max(max, ms), 0);
    const streak = computeStreak(daily);
    $("stat-total").textContent = formatDuration(totalMs);
    $("stat-days").textContent = String(activeDays);
    $("stat-streak").textContent = String(streak);
    $("stat-best").textContent = formatDuration(bestMs);
    renderCalendar(daily);
  }
  function computeStreak(daily) {
    const today = /* @__PURE__ */ new Date();
    let streak = 0;
    for (let i = 0; i < 365; i += 1) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const key = toDateKey(date.getTime());
      if ((daily[key] ?? 0) > 0) {
        streak += 1;
      } else if (i > 0) {
        break;
      }
    }
    return streak;
  }
  function renderCalendar(daily) {
    const calendar = $("calendar");
    const title = $("calendar-title");
    calendar.innerHTML = "";
    const monthNames = [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December"
    ];
    title.textContent = `${monthNames[currentMonth]} ${currentYear}`;
    const firstDay = new Date(currentYear, currentMonth, 1);
    const lastDay = new Date(currentYear, currentMonth + 1, 0);
    const startWeekday = getWeekdayIndex(firstDay);
    const totalDays = lastDay.getDate();
    const maxMs = Object.values(daily).reduce((max, ms) => Math.max(max, ms), 0);
    for (let i = 0; i < startWeekday; i += 1) {
      const empty = document.createElement("div");
      empty.className = "calendar-cell empty";
      calendar.appendChild(empty);
    }
    for (let day = 1; day <= totalDays; day += 1) {
      const key = `${currentYear}-${String(currentMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      const ms = daily[key] ?? 0;
      const cell = document.createElement("div");
      cell.className = "calendar-cell";
      if (ms > 0) {
        cell.classList.add("has-data");
      }
      cell.style.background = getColorLevel(ms, maxMs);
      cell.textContent = String(day);
      cell.title = `${key}: ${formatDuration(ms)}`;
      calendar.appendChild(cell);
    }
  }
  function changeMonth(delta) {
    currentMonth += delta;
    if (currentMonth < 0) {
      currentMonth = 11;
      currentYear -= 1;
    } else if (currentMonth > 11) {
      currentMonth = 0;
      currentYear += 1;
    }
    void renderStats();
  }
  document.getElementById("add-button")?.addEventListener("click", () => void addDomain());
  document.getElementById("password-button")?.addEventListener("click", async () => {
    await togglePassword();
    await updatePasswordStatus();
  });
  document.getElementById("strict-toggle")?.addEventListener("change", () => void toggleStrictMode());
  document.getElementById("prev-month")?.addEventListener("click", () => changeMonth(-1));
  document.getElementById("next-month")?.addEventListener("click", () => changeMonth(1));
  void renderWhitelist();
  void updatePasswordStatus();
  void renderStrictMode();
  void renderStats();
})();
