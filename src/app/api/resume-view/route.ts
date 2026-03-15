import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";

const CLOUDINARY_HOST = "res.cloudinary.com";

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
    const isResumePath = parsed.pathname.includes("/resumes/");
    if (!isCloudinary || !isResumePath) {
      return NextResponse.json({ error: "Invalid resume url" }, { status: 400 });
    }

    const response = await fetch(url, { cache: "no-store" });
    if (!response.ok || !response.body) {
      return NextResponse.json({ error: "Resume fetch failed" }, { status: 400 });
    }

    const headers = new Headers();
    headers.set("Content-Type", response.headers.get("content-type") ?? "application/pdf");
    headers.set("Content-Disposition", "inline; filename=\"resume.pdf\"");
    headers.set("Cache-Control", "private, max-age=60");

    return new NextResponse(response.body, {
      status: 200,
      headers,
    });
  } catch {
    return NextResponse.json({ error: "Invalid resume url" }, { status: 400 });
  }
}
