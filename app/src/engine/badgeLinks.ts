const preference = 'gf-external-badges';
export function externalBadgesEnabled() {
  try { return localStorage.getItem(preference) === 'yes'; } catch { return false; }
}
export function enableExternalBadges(enabled: boolean) {
  try { localStorage.setItem(preference, enabled ? 'yes' : 'no'); } catch { /* ignore */ }
}
export function isBadgeLink(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 2048 ||
      !/^https:\/\/(?:[a-zA-Z0-9][a-zA-Z0-9-]{0,62}\.)+[a-zA-Z]{2,63}\/[^\s\\#]+$/.test(value)) return false;
  try {
    const host = new URL(value).hostname;
    return !/(^|\.)(localhost|local|internal)$/.test(host);
  } catch { return false; }
}
export function showBadge(value?: string) {
  return !!value && (/^data:image\/(png|jpeg|webp);base64,/i.test(value) ||
    (isBadgeLink(value) && externalBadgesEnabled()));
}
