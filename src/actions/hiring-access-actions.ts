"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const requestSchema = z.object({
  companyName: z.string().min(2, "Company name is required").max(120),
  workEmail: z.string().email("Enter a valid work email").max(200),
  companyWebsite: z.string().url("Enter a valid URL").max(300).optional().or(z.literal("")),
  linkedinUrl: z.string().url("Enter a valid LinkedIn URL").max(300).optional().or(z.literal("")),
  reason: z.string().min(40, "Tell us more about your hiring need").max(3000),
});

export async function submitHiringAccessRequest(formData: FormData) {
  const db = prisma as any;
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("Please sign in to continue.");
  }

  if (session.user.role === "hr" || session.user.role === "admin") {
    throw new Error("Your account already has hiring access.");
  }

  const parsed = requestSchema.safeParse({
    companyName: formData.get("companyName"),
    workEmail: formData.get("workEmail"),
    companyWebsite: formData.get("companyWebsite"),
    linkedinUrl: formData.get("linkedinUrl"),
    reason: formData.get("reason"),
  });

  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "Validation failed.");
  }

  const data = parsed.data;

  await db.hiringAccessRequest.upsert({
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

  revalidatePath("/hiring/apply");
  revalidatePath("/dev");
  revalidatePath("/admin/hiring-access");

}

const reviewSchema = z.object({
  requestId: z.string().cuid(),
  decision: z.enum(["approved", "rejected"]),
  adminNotes: z.string().max(2000).optional().or(z.literal("")),
});

export async function reviewHiringAccessRequest(formData: FormData) {
  const db = prisma as any;
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "admin") {
    throw new Error("Unauthorized.");
  }

  const parsed = reviewSchema.safeParse({
    requestId: formData.get("requestId"),
    decision: formData.get("decision"),
    adminNotes: formData.get("adminNotes"),
  });

  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "Invalid request.");
  }

  const { requestId, decision, adminNotes } = parsed.data;

  const req = await db.hiringAccessRequest.findUnique({
    where: { id: requestId },
    select: { id: true, userId: true, status: true },
  });

  if (!req) throw new Error("Request not found.");
  if (req.status !== "pending") throw new Error("This request is already reviewed.");

  await prisma.$transaction([
    db.hiringAccessRequest.update({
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
  revalidatePath("/hiring/apply");
  revalidatePath("/dev");

}

export async function getMyHiringAccessRequest() {
  const db = prisma as any;
  const session = await auth();
  if (!session?.user?.id) return null;

  return db.hiringAccessRequest.findUnique({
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

export async function getHiringAccessRequests() {
  const db = prisma as any;
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "admin") return null;

  return db.hiringAccessRequest.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          image: true,
          slug: true,
          role: true,
          profile: {
            select: {
              githubUsername: true,
              location: true,
            },
          },
        },
      },
      reviewedBy: {
        select: {
          name: true,
          email: true,
        },
      },
    },
  });
}
