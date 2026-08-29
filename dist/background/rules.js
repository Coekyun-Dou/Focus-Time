import { BLOCK_RULE_ID, MIN_DYNAMIC_RULE_ID } from '../types';
function escapeDomainForUrlFilter(domain) {
    return domain.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
function buildBlockedPageDataUrl(targetEndTime) {
    const payload = '<!doctype html><html><head><meta charset="utf-8"><title>Study Lock</title>' +
        '<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;' +
        'font-family:system-ui,sans-serif;background:radial-gradient(circle at top,#1e293b,#0f172a);' +
        'color:#e2e8f0;text-align:center}' +
        '.card{padding:32px;max-width:420px}h1{font-size:24px;margin:0 0 8px}' +
        'p{color:#94a3b8;margin:0 0 24px}' +
        '.countdown{font-size:48px;font-variant-numeric:tabular-nums;color:#38bdf8;margin-bottom:24px}' +
        'button{padding:8px 16px;border-radius:6px;border:1px solid #334155;background:#1e293b;' +
        'color:inherit;cursor:pointer}' +
        '.encouragement{margin-top:24px;color:#fbbf24}</style></head><body><div class="card">' +
        '<h1>Focus time is active</h1><p>This site is not on your whitelist.</p>' +
        '<div id="countdown" class="countdown">--:--</div>' +
        '<div class="actions"><button id="back-button" type="button">Go back</button></div>' +
        '<div class="encouragement">You can do it.</div></div>' +
        '<script>function pad(n){return n.toString().padStart(2,"0")}' +
        'function format(ms){if(ms<=0){return "00:00"}var s=Math.ceil(ms/1000);' +
        'var h=Math.floor(s/3600);var m=Math.floor((s%3600)/60);var sec=s%60;' +
        'return h>0?pad(h)+":"+pad(m)+":"+pad(sec):pad(m)+":"+pad(sec)}' +
        'var end=' +
        String(targetEndTime) +
        ';' +
        'function tick(){var el=document.getElementById("countdown");if(!el){return}' +
        'el.textContent=format(end-Date.now())}' +
        'document.getElementById("back-button").addEventListener("click",' +
        'function(){if(window.history.length>1){window.history.back()}else{window.location.href="about:blank"}});' +
        'tick();setInterval(tick,1000)</script></body></html>';
    return 'data:text/html,' + encodeURIComponent(payload);
}
export async function applyRules(whitelist, targetEndTime) {
    const existing = await chrome.declarativeNetRequest.getDynamicRules();
    const removeIds = existing.map((rule) => rule.id);
    const addRules = [];
    whitelist.forEach((domain, index) => {
        addRules.push({
            id: MIN_DYNAMIC_RULE_ID + index,
            priority: 1000,
            action: { type: 'allow' },
            condition: {
                urlFilter: `||${escapeDomainForUrlFilter(domain)}`,
                resourceTypes: ['main_frame'],
            },
        });
    });
    if (targetEndTime) {
        addRules.push({
            id: BLOCK_RULE_ID,
            priority: 1,
            action: {
                type: 'redirect',
                redirect: { regexSubstitution: buildBlockedPageDataUrl(targetEndTime) },
            },
            condition: {
                regexFilter: '^https?://.*',
                resourceTypes: ['main_frame'],
                excludedRequestDomains: whitelist.length > 0 ? [...whitelist] : undefined,
            },
        });
    }
    if (removeIds.length > 0) {
        await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds: removeIds });
    }
    await chrome.declarativeNetRequest.updateDynamicRules({ addRules });
}
export async function clearRules() {
    const existing = await chrome.declarativeNetRequest.getDynamicRules();
    const removeIds = existing.map((rule) => rule.id);
    if (removeIds.length > 0) {
        await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds: removeIds });
    }
}
export { BLOCK_RULE_ID };
//# sourceMappingURL=rules.js.map