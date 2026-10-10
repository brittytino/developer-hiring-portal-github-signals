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
  const targetReq = reqWithHttps(req);
  const res = await handlers.GET(targetReq);
  const location = res.headers.get("location");
  if (location && location.includes("error=Configuration")) {
    console.error("🚨 [Auth Callback Error]: Handlers redirected to Configuration error!");
    console.error("Incoming URL:", req.url);
    console.error("Cookies on request:", req.cookies.getAll().map((c) => c.name));
  }
  return res;
}

export async function POST(req: NextRequest) {
  return handlers.POST(reqWithHttps(req));
}
