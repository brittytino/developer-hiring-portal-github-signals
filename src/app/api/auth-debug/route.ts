import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const authSecret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
  const clientId =
    process.env.AUTH_GITHUB_ID ||
    process.env.GITHUB_ID ||
    process.env.GITHUB_CLIENT_ID;
  const clientSecret =
    process.env.AUTH_GITHUB_SECRET ||
    process.env.GITHUB_SECRET ||
    process.env.GITHUB_CLIENT_SECRET;
  const authUrl =
    process.env.AUTH_URL ||
    process.env.NEXTAUTH_URL ||
    process.env.NEXT_PUBLIC_APP_URL;

  // 1. Check DB
  let dbStatus = "unknown";
  let dbUsersCount = 0;
  try {
    dbUsersCount = await prisma.user.count();
    dbStatus = "connected";
  } catch (err: any) {
    dbStatus = `error: ${err.message}`;
  }

  // 2. Check GitHub credentials by pinging GitHub token endpoint
  let githubCredsStatus = "unknown";
  let githubResponse: any = null;
  if (clientId && clientSecret) {
    try {
      const res = await fetch("https://github.com/login/oauth/access_token", {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          client_id: clientId,
          client_secret: clientSecret,
          code: "test_probe_code",
        }),
      });
      githubResponse = await res.json();
      if (githubResponse.error === "bad_verification_code") {
        githubCredsStatus = "VALID (GitHub confirmed Client ID and Client Secret)";
      } else if (githubResponse.error === "incorrect_client_credentials") {
        githubCredsStatus = "INVALID (GitHub says Client ID or Secret is incorrect)";
      } else {
        githubCredsStatus = `GitHub returned: ${githubResponse.error}`;
      }
    } catch (err: any) {
      githubCredsStatus = `fetch error: ${err.message}`;
    }
  } else {
    githubCredsStatus = "MISSING_CREDENTIALS (Client ID or Secret is empty in environment)";
  }

  return NextResponse.json({
    authUrl: authUrl ?? "MISSING",
    authSecret: authSecret ? `SET (length: ${authSecret.length})` : "MISSING",
    githubClientId: clientId ? `SET (${clientId.slice(0, 8)}...)` : "MISSING",
    githubClientSecret: clientSecret
      ? `SET (length: ${clientSecret.length}, ends with: ...${clientSecret.slice(-4)})`
      : "MISSING",
    database: {
      status: dbStatus,
      usersCount: dbUsersCount,
    },
    githubCredentialsVerification: {
      result: githubCredsStatus,
      details: githubResponse,
    },
  });
}
