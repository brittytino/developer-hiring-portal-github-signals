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

export async function updateAccountEmail(formData: FormData) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const { success } = await apiRatelimit.limit(session.user.id);
  if (!success) throw new Error("Too many requests. Please try again later.");

  const parsed = emailSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message || "Validation error");
  }

  await prisma.user.update({
    where: { id: session.user.id },
    data: { email: parsed.data.email },
  });

  revalidatePath("/profile");
}

export async function deleteAccount() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const { success } = await apiRatelimit.limit(session.user.id);
  if (!success) throw new Error("Too many requests. Please try again later.");

  await prisma.user.delete({
    where: { id: session.user.id },
  });
  
  redirect("/");
}
