import { ALARM_NAME } from '../types';
export async function setupAlarm(targetEndTime) {
    await clearAlarm();
    const delayFromNow = Math.max(1, Math.round((targetEndTime - Date.now()) / 60000));
    await chrome.alarms.create(ALARM_NAME, {
        when: targetEndTime,
        periodInMinutes: Math.min(delayFromNow, 5),
    });
}
export async function clearAlarm() {
    await chrome.alarms.clear(ALARM_NAME);
}
//# sourceMappingURL=alarms.js.map