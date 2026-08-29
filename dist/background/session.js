import { getStorage, setStorage } from '../lib/storage';
import { applyRules, clearRules } from './rules';
import { setupAlarm, clearAlarm } from './alarms';
export function getRemainingMs(targetEndTime) {
    if (!targetEndTime) {
        return 0;
    }
    return Math.max(0, targetEndTime - Date.now());
}
function toDateKey(timestamp) {
    const date = new Date(timestamp);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}
export async function startLock(durationMinutes) {
    if (!Number.isFinite(durationMinutes) || durationMinutes <= 0) {
        throw new Error('durationMinutes must be positive');
    }
    const now = Date.now();
    const targetEndTime = now + Math.round(durationMinutes * 60 * 1000);
    const storage = await getStorage();
    await setStorage({
        session: {
            isLocked: true,
            targetEndTime,
            startedAt: now,
        },
    });
    await applyRules(storage.whitelist.map((item) => item.domain), targetEndTime);
    await setupAlarm(targetEndTime);
}
export async function endLock() {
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
            startedAt: null,
        },
        stats: {
            ...storage.stats,
            totalStudyMs: storage.stats.totalStudyMs + studiedMs,
            lastStudyDate: new Date(endTimestamp).toISOString(),
            dailyStudyMs,
        },
    });
    await clearRules();
    await clearAlarm();
}
export async function restoreSession() {
    const storage = await getStorage();
    if (!storage.session.isLocked || !storage.session.targetEndTime) {
        await clearRules();
        return;
    }
    if (getRemainingMs(storage.session.targetEndTime) === 0) {
        await endLock();
        return;
    }
    await applyRules(storage.whitelist.map((item) => item.domain), storage.session.targetEndTime);
    await setupAlarm(storage.session.targetEndTime);
}
export async function tickSession() {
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
//# sourceMappingURL=session.js.map