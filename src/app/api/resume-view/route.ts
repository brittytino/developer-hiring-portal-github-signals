import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import { prisma } from "@/lib/db";
import { ownedOrManagedJobsWhere } from "@/lib/job-access";


function isMissingResumeBlobTable(error: unknown) {
  if (!(error instanceof Error)) return false;
  return (
    error.message.includes("public.ResumeBlob") ||
    error.message.includes("table") && error.message.includes("does not exist")
  );
}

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

function htmlPreviewMessage(message: string, status = 200) {
  const headers = new Headers();
  headers.set("Content-Type", "text/html; charset=utf-8");
  headers.set("X-Frame-Options", "SAMEORIGIN");
  headers.set("Content-Security-Policy", "frame-ancestors 'self'");
  return new NextResponse(
    `<!doctype html><html><body style="margin:0;font-family:system-ui;background:#f8fafc;color:#0f172a"><div style="max-width:680px;margin:24px auto;padding:16px;border:1px solid #e2e8f0;border-radius:12px;background:#fff"><h3 style="margin:0 0 8px 0;font-size:16px">Resume preview unavailable</h3><p style="margin:0;font-size:13px;line-height:1.5;color:#334155">${message}</p></div></body></html>`,
    { status, headers }
  );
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

  const linkedProfile = await prisma.candidateProfile.findFirst({
    where: { resumeUrl: url },
    select: { userId: true },
  });

  if (!linkedProfile?.userId) {
    return NextResponse.json({ error: "Resume not found" }, { status: 404 });
  }

  const role = session.user.role;
  const isOwner = session.user.id === linkedProfile.userId;
  let isPrivileged = role === "admin";

  if (!isOwner && !isPrivileged && role === "hr") {
    const hasApplication = await prisma.application.findFirst({
      where: {
        userId: linkedProfile.userId,
        job: ownedOrManagedJobsWhere(session.user.id),
      },
      select: { id: true },
    });
    if (hasApplication) {
      isPrivileged = true;
    }
  }

  if (!isOwner && !isPrivileged) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let storedResume: { data: Uint8Array; contentType: string } | null = null;
  try {
    storedResume = await prisma.resumeBlob.findUnique({
      where: { userId: linkedProfile.userId },
      select: { data: true, contentType: true },
    });
  } catch (blobErr) {
    if (!isMissingResumeBlobTable(blobErr)) throw blobErr;
  }

  if (storedResume?.data) {
    const headers = new Headers();
    headers.set("Content-Type", storedResume.contentType || "application/pdf");
    headers.set("Content-Disposition", "inline; filename=\"resume.pdf\"");
    headers.set("Cache-Control", "private, max-age=60");
    headers.set("X-Frame-Options", "SAMEORIGIN");
    headers.set("Content-Security-Policy", "frame-ancestors 'self'");
    return new NextResponse(new Uint8Array(storedResume.data), { status: 200, headers });
  }

  try {
    const parsed = new URL(url);
    // Exact host + https only (endsWith would accept lookalikes such as evil-res.cloudinary.com).
    const isCloudinary = parsed.protocol === "https:" && parsed.hostname === CLOUDINARY_HOST;
    if (!isCloudinary) {
      return NextResponse.json({ error: "Invalid resume url" }, { status: 400 });
    }

    let response = await fetchResume(url);
    if (!response.ok || !response.body) {
      const parsed = parseCloudinaryPublicId(url);
      if (!parsed || !hasCloudinaryCredentials) {
        return htmlPreviewMessage("Please ask the candidate to re-upload the resume once.");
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
          return htmlPreviewMessage("Cloud storage blocked this file for inline preview. Ask the candidate to re-upload; new uploads will preview reliably.");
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
