"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const roleSchema = z.enum(["candidate", "hr", "admin"]);

export async function updateUserRole(
  userId: string,
  newRole: string
): Promise<{ success?: boolean; error?: string }> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Not authenticated" };
  if (session.user.role !== "admin") return { error: "Admin only" };

  const parsed = roleSchema.safeParse(newRole);
  if (!parsed.success) return { error: "Invalid role" };

  // Admins cannot demote themselves
  if (userId === session.user.id && parsed.data !== "admin") {
    return { error: "You cannot remove your own admin role" };
  }

  try {
    await prisma.user.update({
      where: { id: userId },
      data: { role: parsed.data },
    });
    revalidatePath("/admin/users");
    return { success: true };
  } catch {
    return { error: "Database error" };
  }
}

export async function getUsers() {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "admin") return null;

  return prisma.user.findMany({
    orderBy: [{ role: "asc" }, { createdAt: "desc" }],
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      role: true,
      slug: true,
      createdAt: true,
      accounts: {
        where: { provider: "github" },
        select: { providerAccountId: true },
      },
      profile: {
        select: { githubUsername: true },
      },
    },
  });
}
