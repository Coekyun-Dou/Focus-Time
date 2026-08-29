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

  // src/background/session.ts
  function getRemainingMs(targetEndTime) {
    if (!targetEndTime) {
      return 0;
    }
    return Math.max(0, targetEndTime - Date.now());
  }

  // src/lib/crypto.ts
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

  // src/popup/popup.ts
  function $(id) {
    const el = document.getElementById(id);
    if (!el) {
      throw new Error(`Missing element: ${id}`);
    }
    return el;
  }
  function formatRemaining(ms) {
    const totalSeconds = Math.ceil(ms / 1e3);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor(totalSeconds % 3600 / 60);
    const seconds = totalSeconds % 60;
    const pad = (n) => n.toString().padStart(2, "0");
    return hours > 0 ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`;
  }
  async function render() {
    let storage;
    try {
      storage = await getStorage();
    } catch (error) {
      $("status-text").textContent = "Error";
      console.error(error);
      return;
    }
    const locked = storage.session.isLocked && Boolean(storage.session.targetEndTime);
    const remaining = getRemainingMs(storage.session.targetEndTime);
    $("status-text").textContent = locked ? "Locked" : "Unlocked";
    $("countdown").textContent = locked ? formatRemaining(remaining) : "--:--";
    $("start-form").style.display = locked ? "none" : "flex";
    $("active-controls").style.display = locked ? "flex" : "none";
    const endBtn = $("end-button");
    endBtn.textContent = storage.settings.passwordHash ? "Unlock" : "End session";
    const passwordRow = $("password-row");
    if (passwordRow) {
      passwordRow.style.display = "none";
    }
  }
  async function startLock() {
    const input = $("duration");
    const minutes = Number(input.value || 25);
    try {
      await chrome.runtime.sendMessage({ type: "startLock", durationMinutes: minutes });
      window.close();
    } catch (error) {
      console.error(error);
    }
  }
  async function endLock() {
    const storage = await getStorage();
    if (storage.settings.passwordHash) {
      const row = $("password-row");
      const input = $("password-input");
      const error = $("password-error");
      if (row) {
        row.style.display = "flex";
      }
      input.value = "";
      error.textContent = "";
      input.focus();
      return;
    }
    try {
      await chrome.runtime.sendMessage({ type: "endLock" });
      window.close();
    } catch (error) {
      console.error(error);
    }
  }
  async function confirmPassword() {
    const storage = await getStorage();
    const input = $("password-input");
    const error = $("password-error");
    const password = input.value;
    if (!password) {
      error.textContent = "Enter password.";
      return;
    }
    const ok = await verifyPassword(password, storage.settings.salt, storage.settings.passwordHash);
    if (!ok) {
      error.textContent = "Incorrect password.";
      input.value = "";
      input.focus();
      return;
    }
    try {
      await chrome.runtime.sendMessage({ type: "endLock" });
      window.close();
    } catch (err) {
      console.error(err);
    }
  }
  function openOptions() {
    chrome.runtime.openOptionsPage();
    window.close();
  }
  window.onload = () => {
    $("start-form").addEventListener("submit", (event) => {
      event.preventDefault();
      void startLock();
    });
    $("end-button").addEventListener("click", () => void endLock());
    $("confirm-password").addEventListener("click", () => void confirmPassword());
    $("open-options").addEventListener("click", openOptions);
    void render();
  };
})();
