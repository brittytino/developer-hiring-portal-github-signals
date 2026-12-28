"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { uploadResume } from "@/lib/cloudinary";
import { uploadRatelimit } from "@/lib/rate-limit";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { computeSignalScore } from "@/lib/scoring";


function isMissingResumeBlobTable(error: unknown) {
  if (!(error instanceof Error)) return false;
  return (
    error.message.includes("public.ResumeBlob") ||
    error.message.includes("table") && error.message.includes("does not exist")
  );
}

export async function uploadResumeAction(
  formData: FormData
): Promise<{ success: boolean; error?: string; url?: string }> {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  // Rate limit uploads
  const { success } = await uploadRatelimit.limit(session.user.id);
  if (!success) {
    return { success: false, error: "Upload limit reached. Try again later." };
  }

  const file = formData.get("resume");
  if (!(file instanceof File)) {
    return { success: false, error: "No file provided." };
  }

  const arrayBuffer = await file.arrayBuffer();
  const binary = Buffer.from(arrayBuffer);

  try {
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
      console.warn("[uploadResumeAction] ResumeBlob table missing; skipping blob persist");
    }

    await prisma.candidateProfile.upsert({
      where: { userId: session.user.id },
      create: { userId: session.user.id, resumeUrl: url },
      update: { resumeUrl: url },
    });

    revalidatePath("/profile");
    return { success: true, url };
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    // Only our own file checks are written for people; anything else is a storage or network failure.
    if (/^(Invalid file type|File too large)/.test(message)) return { success: false, error: message };
    console.error("[uploadResumeAction]", err);
    return { success: false, error: "The upload didn't go through. Please try again in a minute." };
  }
}

export async function refreshGitHubStats(
  _prevState: { success: boolean; error?: string } | null,
  _formData: FormData
): Promise<{ success: boolean; error?: string }> {
  void _prevState;
  void _formData;

  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  // Same verified engine as the daily sync: identity comes from the signed-in GitHub account.
  const { syncCandidateGitHub } = await import("@/lib/github-sync");
  const result = await syncCandidateGitHub(session.user.id);
  if (result.status !== "synced") {
    return { success: false, error: result.error ?? "Could not sync GitHub data. Please try again." };
  }
  revalidatePath("/profile");
  revalidatePath("/dev");
  return { success: true };
}
