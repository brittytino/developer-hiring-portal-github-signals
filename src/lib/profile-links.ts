/** "example.com" becomes "https://example.com", so people can type a link the way they say it. */
export function withProtocol(value: string): string {
  const v = value.trim();
  return !v || /^https?:\/\//i.test(v) ? v : `https://${v}`;
}

/** Only ever link out to web addresses, whatever is stored. */
export function webUrl(value?: string | null): string | null {
  return value && /^https?:\/\//i.test(value) ? value : null;
}

/** A path on this site to return to, or null. */
export function localPath(value: unknown): string | null {
  return typeof value === "string" && /^\/(?![/\\])/.test(value) ? value : null;
}
