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

  // src/blocked/blocked.ts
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
    const storage = await getStorage();
    const remaining = getRemainingMs(storage.session.targetEndTime);
    $("countdown").textContent = formatRemaining(remaining);
    if (remaining === 0) {
      window.history.back();
    }
  }
  function openSettings() {
    void chrome.runtime.openOptionsPage();
  }
  function goBack() {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      window.location.href = "about:blank";
    }
  }
  document.getElementById("open-settings")?.addEventListener("click", openSettings);
  document.getElementById("back-button")?.addEventListener("click", goBack);
  void render();
  setInterval(() => void render(), 1e3);
})();
