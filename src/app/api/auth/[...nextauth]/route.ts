import { consumeAuthErrorReason, handlers } from "@/lib/auth";
import { NextRequest } from "next/server";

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

export async function GET(req: NextRequest) {
  consumeAuthErrorReason();
  const res = await handlers.GET(reqWithHttps(req));
  return withErrorReason(res, consumeAuthErrorReason());
}

export async function POST(req: NextRequest) {
  consumeAuthErrorReason();
  const res = await handlers.POST(reqWithHttps(req));
  return withErrorReason(res, consumeAuthErrorReason());
}
