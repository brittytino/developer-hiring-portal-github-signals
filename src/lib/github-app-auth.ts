// Server-only: the Crew OAuth app's own credentials. GitHub accepts them for public data
// with a 5,000 requests/hour limit, so no personal server token is needed.
export function githubAppAuth(): string | undefined {
  const id = process.env.AUTH_GITHUB_ID || process.env.GITHUB_ID || process.env.GITHUB_CLIENT_ID;
  const secret = process.env.AUTH_GITHUB_SECRET || process.env.GITHUB_SECRET || process.env.GITHUB_CLIENT_SECRET;
  return id && secret ? `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}` : undefined;
}
