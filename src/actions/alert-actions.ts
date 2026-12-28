"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

type Result = { ok: true } | { error: string };
const MAX_ALERTS = 10;

const schema = z.object({
  name: z.string().trim().min(2, "Give the alert a name.").max(60),
  query: z.string().trim().max(80).optional(),
  skills: z.array(z.string().trim().min(1).max(40)).max(10).default([]),
  difficulty: z.enum(["entry", "mid", "senior", "staff"]).nullish(),
  workType: z.enum(["full_time", "contract", "freelance", "open_source"]).nullish(),
  remoteOnly: z.boolean().default(false),
});

export async function saveJobAlert(input: z.input<typeof schema>, id?: string): Promise<Result> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Your session has ended. Sign in again." };
  if (session.user.role !== "candidate") return { error: "Job alerts are for developer accounts." };
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the alert." };
  const d = parsed.data;
  if (!d.query && !d.skills.length && !d.difficulty && !d.workType && !d.remoteOnly) return { error: "Choose at least one rule, or you'd be told about every role." };
  const data = { name: d.name, query: d.query || null, skills: d.skills, difficulty: d.difficulty ?? null, workType: d.workType ?? null, remoteOnly: d.remoteOnly };
  if (id) {
    const { count } = await prisma.jobAlert.updateMany({ where: { id, userId: session.user.id }, data });
    if (!count) return { error: "That alert no longer exists." };
  } else {
    if ((await prisma.jobAlert.count({ where: { userId: session.user.id } })) >= MAX_ALERTS) return { error: `You can have up to ${MAX_ALERTS} alerts. Delete one first.` };
    await prisma.jobAlert.create({ data: { ...data, userId: session.user.id } });
  }
  revalidatePath("/alerts");
  return { ok: true };
}

export async function setJobAlertActive(id: string, isActive: boolean): Promise<Result> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Your session has ended. Sign in again." };
  const { count } = await prisma.jobAlert.updateMany({ where: { id, userId: session.user.id }, data: { isActive } });
  if (!count) return { error: "That alert no longer exists." };
  revalidatePath("/alerts");
  return { ok: true };
}

export async function deleteJobAlert(id: string): Promise<Result> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Your session has ended. Sign in again." };
  await prisma.jobAlert.deleteMany({ where: { id, userId: session.user.id } });
  revalidatePath("/alerts");
  return { ok: true };
}
