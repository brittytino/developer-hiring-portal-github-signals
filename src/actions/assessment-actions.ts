"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getJobAccess } from "@/lib/job-access";

// Create / edit saved assessment briefs (Assessment table).
// - Admins: global assessments (jobId = null → available on every job) or job-specific ones.
// - Recruiters: assessments for jobs they own. Job managers can use but not edit them.

const optionalText = (max: number) =>
  z.string().trim().max(max).optional().transform((v) => (v ? v : null));

const assessmentSchema = z
  .object({
    id: z.string().min(1).optional(),
    title: z.string().trim().min(3, "Title must be at least 3 characters.").max(150),
    role: optionalText(80),
    experience: optionalText(80),
    timeEstimate: optionalText(80),
    compensation: optionalText(80),
    problem: z.string().trim().min(20, "Describe the problem in at least 20 characters.").max(8000),
    sections: z
      .array(
        z.object({
          heading: z.string().trim().min(1, "Every section needs a heading.").max(120),
          intro: z.string().trim().max(1500).optional().transform((v) => (v ? v : undefined)),
          items: z.array(z.string().trim().min(1).max(600)).max(40, "A section can have at most 40 items."),
        })
      )
      .max(20, "At most 20 sections."),
    rubric: z
      .array(
        z.object({
          criterion: z.string().trim().min(1, "Every rubric row needs a criterion.").max(120),
          weight: z.coerce.number().int("Weights must be whole numbers.").min(1).max(100),
        })
      )
      .min(1, "Add at least one rubric criterion.")
      .max(12, "At most 12 rubric criteria."),
    passThreshold: z.coerce.number().int().min(1).max(100),
    submissionWindowDays: z.coerce.number().int().min(1).max(30),
    insight: optionalText(1500),
    isActive: z.boolean().default(true),
    jobId: z.string().min(1).optional().or(z.literal("").transform(() => undefined)),
  })
  .superRefine((v, ctx) => {
    const total = v.rubric.reduce((s, r) => s + r.weight, 0);
    if (total !== 100) ctx.addIssue({ code: "custom", message: `Rubric weights must add up to 100 (currently ${total}).`, path: ["rubric"] });
    const names = v.rubric.map((r) => r.criterion.toLowerCase());
    if (new Set(names).size !== names.length) ctx.addIssue({ code: "custom", message: "Rubric criteria must be unique.", path: ["rubric"] });
    for (const s of v.sections) {
      if (s.items.length === 0 && !s.intro) ctx.addIssue({ code: "custom", message: `Section "${s.heading}" is empty.`, path: ["sections"] });
    }
  });

async function viewer() {
  const session = await auth();
  if (!session?.user?.id || (session.user.role !== "hr" && session.user.role !== "admin")) return null;
  return session.user;
}

/** Can this user edit an assessment scoped to `jobId` (null = global)? */
async function canEdit(user: { id: string; role?: string | null }, jobId: string | null) {
  if (user.role === "admin") return true;
  if (!jobId) return false; // global assessments are admin-only
  return (await getJobAccess(jobId, user)).canEditJob;
}

export async function saveAssessment(input: z.input<typeof assessmentSchema>) {
  const user = await viewer();
  if (!user) return { error: "Unauthorized" };

  const parsed = assessmentSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid assessment" };
  const { id, jobId, sections, rubric, ...fields } = parsed.data;

  if (!(await canEdit(user, jobId ?? null))) {
    return { error: jobId ? "You can only add assessments to jobs you own." : "Only admins can create assessments for all jobs." };
  }

  if (id) {
    const existing = await prisma.assessment.findUnique({ where: { id }, select: { jobId: true } });
    if (!existing) return { error: "Assessment not found." };
    if (!(await canEdit(user, existing.jobId))) return { error: "You can't edit this assessment." };
    await prisma.assessment.update({ where: { id }, data: { ...fields, sections, rubric, jobId: jobId ?? null } });
  } else {
    await prisma.assessment.create({ data: { ...fields, sections, rubric, jobId: jobId ?? null, createdById: user.id } });
  }

  revalidatePath("/hr/assessments");
  if (jobId) revalidatePath(`/hr/jobs/${jobId}`);
  return { success: true };
}

export async function setAssessmentActive(id: string, isActive: boolean) {
  const user = await viewer();
  if (!user) return { error: "Unauthorized" };
  const existing = await prisma.assessment.findUnique({ where: { id }, select: { jobId: true } });
  if (!existing) return { error: "Assessment not found." };
  if (!(await canEdit(user, existing.jobId))) return { error: "You can't change this assessment." };
  await prisma.assessment.update({ where: { id }, data: { isActive } });
  revalidatePath("/hr/assessments");
  return { success: true };
}

export async function deleteAssessment(id: string) {
  const user = await viewer();
  if (!user) return { error: "Unauthorized" };
  const existing = await prisma.assessment.findUnique({
    where: { id },
    select: { jobId: true, _count: { select: { tasks: true } } },
  });
  if (!existing) return { error: "Assessment not found." };
  if (!(await canEdit(user, existing.jobId))) return { error: "You can't delete this assessment." };
  if (existing._count.tasks > 0) {
    return { error: "This assessment has already been assigned — deactivate it instead so past candidates keep their brief." };
  }
  await prisma.assessment.delete({ where: { id } });
  revalidatePath("/hr/assessments");
  return { success: true };
}
