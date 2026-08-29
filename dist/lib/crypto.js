export function randomSalt(bytes = 16) {
    const array = new Uint8Array(bytes);
    crypto.getRandomValues(array);
    return Array.from(array, (b) => b.toString(16).padStart(2, '0')).join('');
}
export async function hashPassword(password, salt) {
    const data = new TextEncoder().encode(`${salt}:${password}`);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}
export async function verifyPassword(password, salt, expectedHash) {
    if (!salt || !expectedHash) {
        return false;
    }
    const actual = await hashPassword(password, salt);
    return actual === expectedHash;
}
//# sourceMappingURL=crypto.js.map