export interface WhitelistItem {
  domain: string;
  title?: string;
}

export interface SessionState {
  isLocked: boolean;
  targetEndTime: number | null;
  startedAt: number | null;
}

export interface Settings {
  passwordHash: string | null;
  salt: string | null;
  strictMode: boolean;
}

export interface Stats {
  totalStudyMs: number;
  blockCount: number;
  lastStudyDate: string | null;
  dailyStudyMs: Record<string, number>;
}

export interface StorageShape {
  whitelist: WhitelistItem[];
  session: SessionState;
  settings: Settings;
  stats: Stats;
}

export const DEFAULT_STORAGE: StorageShape = {
  whitelist: [],
  session: {
    isLocked: false,
    targetEndTime: null,
    startedAt: null,
  },
  settings: {
    passwordHash: null,
    salt: null,
    strictMode: true,
  },
  stats: {
    totalStudyMs: 0,
    blockCount: 0,
    lastStudyDate: null,
    dailyStudyMs: {},
  },
};

export const ALARM_NAME = 'study-lock-tick';
export const BLOCK_RULE_ID = 1;
export const MIN_DYNAMIC_RULE_ID = 2;
export const PASSWORD_LOCKED_KEYS: (keyof StorageShape)[] = ['whitelist', 'session', 'settings'];
