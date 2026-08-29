export function normalizeDomain(input) {
    const trimmed = input.trim().toLowerCase();
    if (!trimmed) {
        return null;
    }
    if (/^[a-z0-9.-]+$/.test(trimmed)) {
        return trimmed.replace(/^\.+/, '').replace(/\.+$/, '');
    }
    try {
        const url = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
        const host = url.hostname.toLowerCase();
        return host.startsWith('www.') ? host.slice(4) : host;
    }
    catch {
        return null;
    }
}
export function sameDomainOrSubdomain(candidate, whitelistDomain) {
    const c = candidate.toLowerCase();
    const w = whitelistDomain.toLowerCase();
    return c === w || c.endsWith(`.${w}`);
}
export function isDomainAllowed(hostname, whitelist) {
    const host = hostname.toLowerCase();
    const normalized = host.startsWith('www.') ? host.slice(4) : host;
    return whitelist.some((domain) => sameDomainOrSubdomain(normalized, domain));
}
//# sourceMappingURL=domain.js.map