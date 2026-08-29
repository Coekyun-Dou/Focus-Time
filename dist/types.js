export const DEFAULT_STORAGE = {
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
export const PASSWORD_LOCKED_KEYS = ['whitelist', 'session', 'settings'];
//# sourceMappingURL=types.js.map