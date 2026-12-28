"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { apiRatelimit } from "@/lib/rate-limit";

const emailSchema = z.object({
  email: z.string().email().max(320),
});

export async function updateAccountEmail(formData: FormData): Promise<{ ok: true } | { error: string }> {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const { success } = await apiRatelimit.limit(session.user.id);
  if (!success) return { error: "Too many requests. Please try again later." };

  const parsed = emailSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Validation error" };
  }

  const email = parsed.data.email.toLowerCase();
  const taken = await prisma.user.findFirst({ where: { email, NOT: { id: session.user.id } }, select: { id: true } });
  if (taken) return { error: "That email is already used by another account." };

  await prisma.user.update({
    where: { id: session.user.id },
    data: { email },
  });

  revalidatePath("/profile");
  revalidatePath("/settings");
  return { ok: true };
}

export async function deleteAccount(): Promise<{ error: string } | void> {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const { success } = await apiRatelimit.limit(session.user.id);
  if (!success) return { error: "Too many requests. Please try again later." };

  // Job postings carry other candidates' applications, so they are never deleted implicitly.
  const jobs = await prisma.job.count({ where: { postedById: session.user.id } });
  if (jobs > 0) {
    return { error: `You still own ${jobs} job posting${jobs === 1 ? "" : "s"}. Ask an admin to transfer or remove them before deleting your account.` };
  }

  // Deleting the user cascades to sessions, so the session cookie stops working immediately.
  await prisma.user.delete({
    where: { id: session.user.id },
  });

  redirect("/");
}
