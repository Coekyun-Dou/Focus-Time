import { DEFAULT_STORAGE, type StorageShape } from '../types';

export async function getStorage(): Promise<StorageShape> {
  const keys: (keyof StorageShape)[] = ['whitelist', 'session', 'settings', 'stats'];
  const data = (await chrome.storage.sync.get(keys)) as Partial<StorageShape>;
  return {
    whitelist: data.whitelist ?? DEFAULT_STORAGE.whitelist,
    session: { ...DEFAULT_STORAGE.session, ...(data.session ?? {}) },
    settings: { ...DEFAULT_STORAGE.settings, ...(data.settings ?? {}) },
    stats: { ...DEFAULT_STORAGE.stats, ...(data.stats ?? {}) },
  };
}

export async function setStorage(patch: Partial<StorageShape>): Promise<void> {
  await chrome.storage.sync.set(patch);
}
