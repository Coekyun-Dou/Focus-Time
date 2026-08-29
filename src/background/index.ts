import { restoreSession, startLock, endLock, tickSession } from './session';

chrome.runtime.onInstalled.addListener(() => {
  void restoreSession();
});

chrome.runtime.onStartup.addListener(() => {
  void restoreSession();
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'study-lock-tick') {
    void tickSession();
  }
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || typeof message.type !== 'string') {
    return false;
  }
  const type = message.type as string;
  if (type === 'startLock') {
    void startLock(Number(message.durationMinutes)).then(() => {
      sendResponse({ ok: true });
    });
    return true;
  }
  if (type === 'endLock') {
    void endLock().then(() => {
      sendResponse({ ok: true });
    });
    return true;
  }
  if (type === 'tickSession') {
    void tickSession().then((ended) => {
      sendResponse({ ok: true, ended });
    });
    return true;
  }
  return false;
});
