import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";

const CLOUDINARY_HOST = "res.cloudinary.com";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

const hasCloudinaryCredentials =
  !!process.env.CLOUDINARY_CLOUD_NAME &&
  !!process.env.CLOUDINARY_API_KEY &&
  !!process.env.CLOUDINARY_API_SECRET;

function parseCloudinaryPublicId(
  rawUrl: string
): { publicId: string; format: string; resourceType: "raw" | "image" } | null {
  try {
    const parsed = new URL(rawUrl);
    const parts = parsed.pathname.split("/").filter(Boolean);
    const resourceType = parts[1] === "image" ? "image" : "raw";
    const uploadIndex = parts.findIndex((p) => p === "upload");
    if (uploadIndex === -1 || uploadIndex === parts.length - 1) return null;

    const afterUpload = parts.slice(uploadIndex + 1);
    const first = afterUpload[0];
    const withoutVersion = first?.startsWith("v") && /^v\d+$/.test(first)
      ? afterUpload.slice(1)
      : afterUpload;

    const last = withoutVersion[withoutVersion.length - 1];
    if (!last || !last.includes(".")) return null;

    const format = last.split(".").pop() ?? "pdf";
    const publicId = withoutVersion.join("/").replace(new RegExp(`\\.${format}$`), "");
    if (!publicId) return null;
    return { publicId, format, resourceType };
  } catch {
    return null;
  }
}

async function fetchResume(url: string) {
  return fetch(url, { cache: "no-store" });
}

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const url = searchParams.get("url");

  if (!url) {
    return NextResponse.json({ error: "Missing url" }, { status: 400 });
  }

  try {
    const parsed = new URL(url);
    const isCloudinary = parsed.hostname.endsWith(CLOUDINARY_HOST);
    if (!isCloudinary) {
      return NextResponse.json({ error: "Invalid resume url" }, { status: 400 });
    }

    let response = await fetchResume(url);
    if (!response.ok || !response.body) {
      const parsed = parseCloudinaryPublicId(url);
      if (!parsed || !hasCloudinaryCredentials) {
        return NextResponse.redirect(url, { status: 307 });
      }

      const trySigned = async (resourceType: "raw" | "image") => {
        const signedUrl = cloudinary.utils.private_download_url(
          parsed.publicId,
          parsed.format,
          { resource_type: resourceType }
        );
        return fetchResume(signedUrl);
      };

      response = await trySigned(parsed.resourceType);
      if (!response.ok || !response.body) {
        const fallbackType = parsed.resourceType === "raw" ? "image" : "raw";
        response = await trySigned(fallbackType);
        if (!response.ok || !response.body) {
          return NextResponse.redirect(url, { status: 307 });
        }
      }
    }

    const headers = new Headers();
    headers.set("Content-Type", response.headers.get("content-type") ?? "application/pdf");
    headers.set("Content-Disposition", "inline; filename=\"resume.pdf\"");
    headers.set("Cache-Control", "private, max-age=60");
    headers.set("X-Frame-Options", "SAMEORIGIN");
    headers.set("Content-Security-Policy", "frame-ancestors 'self'");

    return new NextResponse(response.body, {
      status: 200,
      headers,
    });
  } catch {
    return NextResponse.json({ error: "Invalid resume url" }, { status: 400 });
  }
}
