import { consumeAuthErrorReason, handlers, signIn } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";

function reqWithHttps(req: NextRequest): NextRequest {
  const host =
    req.headers.get("x-forwarded-host") ||
    req.headers.get("host") ||
    req.nextUrl.host;

  const proto =
    req.headers.get("x-forwarded-proto") ||
    (process.env.NODE_ENV === "production" ? "https" : req.nextUrl.protocol.replace(":", ""));

  const isHttp = req.nextUrl.protocol === "http:";
  const isHttpsProto = proto === "https";
  const isProduction = process.env.NODE_ENV === "production";
  const isRemote = host && !host.includes("localhost") && !host.includes("127.0.0.1");

  if (isHttp && (isHttpsProto || isProduction || isRemote)) {
    const httpsHref = req.nextUrl.href.replace(/^http:/, "https:");
    return new NextRequest(httpsHref, req);
  }

  return req;
}

// Attach the underlying cause to `?error=Configuration` redirects so the login page
// can show what actually failed (e.g. "bad_verification_code", "InvalidCheck").
function withErrorReason(res: Response, reason: string | null): Response {
  const location = res.headers.get("location");
  if (!reason || !location?.includes("error=Configuration")) return res;
  const url = new URL(location);
  url.searchParams.set("reason", reason);
  const headers = new Headers(res.headers);
  headers.set("location", url.toString());
  return new Response(res.body, { status: res.status, headers });
}

const RETRY_COOKIE = "crew-signin-retry";

// GitHub's sign-in code works once. If the connection drops before our reply arrives, the
// browser sends the same code again and GitHub rejects it. Start sign-in again, once: GitHub
// sends people who already approved Crew straight back.
async function restartSignIn(req: NextRequest): Promise<Response | null> {
  if (req.cookies.has(RETRY_COOKIE)) return null;
  const redirectTo =
    req.cookies.get("__Secure-authjs.callback-url")?.value ?? req.cookies.get("authjs.callback-url")?.value ?? "/";
  try {
    const url: string = await signIn("github", { redirectTo, redirect: false });
    if (!url.startsWith("https://github.com/")) return null;
    const res = NextResponse.redirect(url);
    res.cookies.set(RETRY_COOKIE, "1", { maxAge: 60, httpOnly: true, secure: true, sameSite: "lax", path: "/api/auth" });
    return res;
  } catch (error) {
    console.error("[auth] could not restart sign-in:", error);
    return null;
  }
}

export async function GET(req: NextRequest) {
  consumeAuthErrorReason();
  const res = await handlers.GET(reqWithHttps(req));
  const reason = consumeAuthErrorReason();
  if (reason?.includes("bad_verification_code") && res.headers.get("location")?.includes("error=Configuration")) {
    const retry = await restartSignIn(req);
    if (retry) return retry;
  }
  return withErrorReason(res, reason);
}

export async function POST(req: NextRequest) {
  consumeAuthErrorReason();
  const res = await handlers.POST(reqWithHttps(req));
  return withErrorReason(res, consumeAuthErrorReason());
}
