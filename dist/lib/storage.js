import { DEFAULT_STORAGE } from '../types';
export async function getStorage() {
    const keys = ['whitelist', 'session', 'settings', 'stats'];
    const data = (await chrome.storage.sync.get(keys));
    return {
        whitelist: data.whitelist ?? DEFAULT_STORAGE.whitelist,
        session: { ...DEFAULT_STORAGE.session, ...(data.session ?? {}) },
        settings: { ...DEFAULT_STORAGE.settings, ...(data.settings ?? {}) },
        stats: { ...DEFAULT_STORAGE.stats, ...(data.stats ?? {}) },
    };
}
export async function setStorage(patch) {
    await chrome.storage.sync.set(patch);
}
//# sourceMappingURL=storage.js.map