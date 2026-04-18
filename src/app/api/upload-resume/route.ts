import { auth } from "@/lib/auth";
import { uploadResume } from "@/lib/cloudinary";
import { uploadRatelimit } from "@/lib/rate-limit";
import { prisma } from "@/lib/db";
import { NextResponse } from "next/server";

function isMissingResumeBlobTable(error: unknown) {
  if (!(error instanceof Error)) return false;
  return (
    error.message.includes("public.ResumeBlob") ||
    error.message.includes("table") && error.message.includes("does not exist")
  );
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Rate limit
  const { success } = await uploadRatelimit.limit(session.user.id);
  if (!success) {
    return NextResponse.json(
      { error: "Upload rate limit exceeded. Try again later." },
      { status: 429 }
    );
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
  }

  const file = formData.get("resume");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  try {
    const arrayBuffer = await file.arrayBuffer();
    const binary = Buffer.from(arrayBuffer);
    const url = await uploadResume(file);

    try {
      await prisma.resumeBlob.upsert({
        where: { userId: session.user.id },
        create: {
          userId: session.user.id,
          data: binary,
          contentType: file.type || "application/pdf",
          fileName: file.name || "resume.pdf",
        },
        update: {
          data: binary,
          contentType: file.type || "application/pdf",
          fileName: file.name || "resume.pdf",
        },
      });
    } catch (blobErr) {
      if (!isMissingResumeBlobTable(blobErr)) throw blobErr;
      console.warn("[upload-resume API] ResumeBlob table missing; skipping blob persist");
    }

    await prisma.candidateProfile.upsert({
      where: { userId: session.user.id },
      create: { userId: session.user.id, resumeUrl: url },
      update: { resumeUrl: url },
    });

    return NextResponse.json({ url }, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
