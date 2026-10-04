import { handlers } from "@/lib/auth";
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

export async function GET(req: NextRequest) {
  return handlers.GET(reqWithHttps(req));
}

export async function POST(req: NextRequest) {
  return handlers.POST(reqWithHttps(req));
}
