/** A user-entered link, only if it is a web address. Keeps `javascript:` and the like out of `href`. */
export function webUrl(value?: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value.includes("://") ? value : `https://${value}`);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}
