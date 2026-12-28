"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { apiRatelimit } from "@/lib/rate-limit";

const requestSchema = z.object({
  companyName: z.string().min(2, "Company name is required").max(120),
  workEmail: z.string().email("Enter a valid work email").max(200),
  companyWebsite: z.string().url("Enter a valid URL").max(300).optional().or(z.literal("")),
  linkedinUrl: z.string().url("Enter a valid LinkedIn URL").max(300).optional().or(z.literal("")),
  reason: z.string().min(40, "Tell us more about your hiring need").max(3000),
});

export async function submitHiringAccessRequest(formData: FormData): Promise<{ ok: true } | { error: string }> {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "Please sign in to continue." };
  }

  if (session.user.role === "hr" || session.user.role === "admin") {
    return { error: "Your account already has hiring access." };
  }

  const { success } = await apiRatelimit.limit(session.user.id);
  if (!success) {
    return { error: "Too many requests. Please try again later." };
  }

  const parsed = requestSchema.safeParse({
    companyName: formData.get("companyName"),
    workEmail: formData.get("workEmail"),
    companyWebsite: formData.get("companyWebsite"),
    linkedinUrl: formData.get("linkedinUrl"),
    reason: formData.get("reason"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Validation failed." };
  }

  const data = parsed.data;

  await prisma.hiringAccessRequest.upsert({
    where: { userId: session.user.id },
    create: {
      userId: session.user.id,
      companyName: data.companyName.trim(),
      workEmail: data.workEmail.trim().toLowerCase(),
      companyWebsite: data.companyWebsite ? data.companyWebsite.trim() : null,
      linkedinUrl: data.linkedinUrl ? data.linkedinUrl.trim() : null,
      reason: data.reason.trim(),
      status: "pending",
      adminNotes: null,
      reviewedAt: null,
      reviewedById: null,
    },
    update: {
      companyName: data.companyName.trim(),
      workEmail: data.workEmail.trim().toLowerCase(),
      companyWebsite: data.companyWebsite ? data.companyWebsite.trim() : null,
      linkedinUrl: data.linkedinUrl ? data.linkedinUrl.trim() : null,
      reason: data.reason.trim(),
      status: "pending",
      adminNotes: null,
      reviewedAt: null,
      reviewedById: null,
    },
  });

  revalidatePath("/hiring-access");
  revalidatePath("/admin/hiring-access");
  return { ok: true };
}

const reviewSchema = z.object({
  requestId: z.string().cuid(),
  decision: z.enum(["approved", "rejected"]),
  adminNotes: z.string().max(2000).optional().or(z.literal("")),
});

export async function reviewHiringAccessRequest(formData: FormData): Promise<{ ok: true } | { error: string }> {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "admin") {
    return { error: "Unauthorized." };
  }

  const parsed = reviewSchema.safeParse({
    requestId: formData.get("requestId"),
    decision: formData.get("decision"),
    adminNotes: formData.get("adminNotes"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid request." };
  }

  const { requestId, decision, adminNotes } = parsed.data;

  const req = await prisma.hiringAccessRequest.findUnique({
    where: { id: requestId },
    select: { id: true, userId: true, status: true },
  });

  if (!req) return { error: "Request not found." };
  if (req.status !== "pending") return { error: "This request is already reviewed." };

  await prisma.$transaction([
    prisma.hiringAccessRequest.update({
      where: { id: requestId },
      data: {
        status: decision,
        adminNotes: adminNotes ? adminNotes.trim() : null,
        reviewedAt: new Date(),
        reviewedById: session.user.id,
      },
    }),
    prisma.user.update({
      where: { id: req.userId },
      data: { role: decision === "approved" ? "hr" : "candidate" },
    }),
  ]);

  revalidatePath("/admin/hiring-access");
  revalidatePath("/admin/users");
  revalidatePath("/hiring-access");
  return { ok: true };
}

export async function getMyHiringAccessRequest() {
  const session = await auth();
  if (!session?.user?.id) return null;

  return prisma.hiringAccessRequest.findUnique({
    where: { userId: session.user.id },
    select: {
      id: true,
      companyName: true,
      workEmail: true,
      companyWebsite: true,
      linkedinUrl: true,
      reason: true,
      status: true,
      adminNotes: true,
      reviewedAt: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}
