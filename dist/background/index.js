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
  var ALARM_NAME = "study-lock-tick";
  var BLOCK_RULE_ID = 1;
  var MIN_DYNAMIC_RULE_ID = 2;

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

  // src/background/rules.ts
  function escapeDomainForUrlFilter(domain) {
    return domain.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }
  function buildBlockedPageDataUrl(targetEndTime) {
    const payload = '<!doctype html><html><head><meta charset="utf-8"><title>Study Lock</title><style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;font-family:system-ui,sans-serif;background:radial-gradient(circle at top,#1e293b,#0f172a);color:#e2e8f0;text-align:center}.card{padding:32px;max-width:420px}h1{font-size:24px;margin:0 0 8px}p{color:#94a3b8;margin:0 0 24px}.countdown{font-size:48px;font-variant-numeric:tabular-nums;color:#38bdf8;margin-bottom:24px}button{padding:8px 16px;border-radius:6px;border:1px solid #334155;background:#1e293b;color:inherit;cursor:pointer}.encouragement{margin-top:24px;color:#fbbf24}</style></head><body><div class="card"><h1>Focus time is active</h1><p>This site is not on your whitelist.</p><div id="countdown" class="countdown">--:--</div><div class="actions"><button id="back-button" type="button">Go back</button></div><div class="encouragement">You can do it.</div></div><script>function pad(n){return n.toString().padStart(2,"0")}function format(ms){if(ms<=0){return "00:00"}var s=Math.ceil(ms/1000);var h=Math.floor(s/3600);var m=Math.floor((s%3600)/60);var sec=s%60;return h>0?pad(h)+":"+pad(m)+":"+pad(sec):pad(m)+":"+pad(sec)}var end=' + String(targetEndTime) + ';function tick(){var el=document.getElementById("countdown");if(!el){return}el.textContent=format(end-Date.now())}document.getElementById("back-button").addEventListener("click",function(){if(window.history.length>1){window.history.back()}else{window.location.href="about:blank"}});tick();setInterval(tick,1000)<\/script></body></html>';
    return "data:text/html," + encodeURIComponent(payload);
  }
  async function applyRules(whitelist, targetEndTime) {
    const existing = await chrome.declarativeNetRequest.getDynamicRules();
    const removeIds = existing.map((rule) => rule.id);
    const addRules = [];
    whitelist.forEach((domain, index) => {
      addRules.push({
        id: MIN_DYNAMIC_RULE_ID + index,
        priority: 1e3,
        action: { type: "allow" },
        condition: {
          urlFilter: `||${escapeDomainForUrlFilter(domain)}`,
          resourceTypes: ["main_frame"]
        }
      });
    });
    if (targetEndTime) {
      addRules.push({
        id: BLOCK_RULE_ID,
        priority: 1,
        action: {
          type: "redirect",
          redirect: { regexSubstitution: buildBlockedPageDataUrl(targetEndTime) }
        },
        condition: {
          regexFilter: "^https?://.*",
          resourceTypes: ["main_frame"],
          excludedRequestDomains: whitelist.length > 0 ? [...whitelist] : void 0
        }
      });
    }
    if (removeIds.length > 0) {
      await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds: removeIds });
    }
    await chrome.declarativeNetRequest.updateDynamicRules({ addRules });
  }
  async function clearRules() {
    const existing = await chrome.declarativeNetRequest.getDynamicRules();
    const removeIds = existing.map((rule) => rule.id);
    if (removeIds.length > 0) {
      await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds: removeIds });
    }
  }

  // src/background/alarms.ts
  async function setupAlarm(targetEndTime) {
    await clearAlarm();
    const delayFromNow = Math.max(1, Math.round((targetEndTime - Date.now()) / 6e4));
    await chrome.alarms.create(ALARM_NAME, {
      when: targetEndTime,
      periodInMinutes: Math.min(delayFromNow, 5)
    });
  }
  async function clearAlarm() {
    await chrome.alarms.clear(ALARM_NAME);
  }

  // src/background/session.ts
  function getRemainingMs(targetEndTime) {
    if (!targetEndTime) {
      return 0;
    }
    return Math.max(0, targetEndTime - Date.now());
  }
  function toDateKey(timestamp) {
    const date = new Date(timestamp);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }
  async function startLock(durationMinutes) {
    if (!Number.isFinite(durationMinutes) || durationMinutes <= 0) {
      throw new Error("durationMinutes must be positive");
    }
    const now = Date.now();
    const targetEndTime = now + Math.round(durationMinutes * 60 * 1e3);
    const storage = await getStorage();
    await setStorage({
      session: {
        isLocked: true,
        targetEndTime,
        startedAt: now
      }
    });
    await applyRules(
      storage.whitelist.map((item) => item.domain),
      targetEndTime
    );
    await setupAlarm(targetEndTime);
  }
  async function endLock() {
    const storage = await getStorage();
    const targetEndTime = storage.session.targetEndTime;
    const startedAt = storage.session.startedAt;
    let studiedMs = 0;
    if (targetEndTime && startedAt) {
      studiedMs = Math.max(0, Math.min(targetEndTime, Date.now()) - startedAt);
    }
    const endTimestamp = Date.now();
    const dateKey = toDateKey(endTimestamp);
    const dailyStudyMs = { ...storage.stats.dailyStudyMs };
    dailyStudyMs[dateKey] = (dailyStudyMs[dateKey] ?? 0) + studiedMs;
    await setStorage({
      session: {
        isLocked: false,
        targetEndTime: null,
        startedAt: null
      },
      stats: {
        ...storage.stats,
        totalStudyMs: storage.stats.totalStudyMs + studiedMs,
        lastStudyDate: new Date(endTimestamp).toISOString(),
        dailyStudyMs
      }
    });
    await clearRules();
    await clearAlarm();
  }
  async function restoreSession() {
    const storage = await getStorage();
    if (!storage.session.isLocked || !storage.session.targetEndTime) {
      await clearRules();
      return;
    }
    if (getRemainingMs(storage.session.targetEndTime) === 0) {
      await endLock();
      return;
    }
    await applyRules(
      storage.whitelist.map((item) => item.domain),
      storage.session.targetEndTime
    );
    await setupAlarm(storage.session.targetEndTime);
  }
  async function tickSession() {
    const storage = await getStorage();
    if (!storage.session.isLocked || !storage.session.targetEndTime) {
      return false;
    }
    if (getRemainingMs(storage.session.targetEndTime) === 0) {
      await endLock();
      return true;
    }
    return false;
  }

  // src/background/index.ts
  chrome.runtime.onInstalled.addListener(() => {
    void restoreSession();
  });
  chrome.runtime.onStartup.addListener(() => {
    void restoreSession();
  });
  chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === "study-lock-tick") {
      void tickSession();
    }
  });
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (!message || typeof message.type !== "string") {
      return false;
    }
    const type = message.type;
    if (type === "startLock") {
      void startLock(Number(message.durationMinutes)).then(() => {
        sendResponse({ ok: true });
      });
      return true;
    }
    if (type === "endLock") {
      void endLock().then(() => {
        sendResponse({ ok: true });
      });
      return true;
    }
    if (type === "tickSession") {
      void tickSession().then((ended) => {
        sendResponse({ ok: true, ended });
      });
      return true;
    }
    return false;
  });
})();
