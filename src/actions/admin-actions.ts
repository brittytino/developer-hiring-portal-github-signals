"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { Prisma, UserRole } from "@prisma/client";

const roleSchema = z.enum(["candidate", "hr", "admin"]);

export async function updateUserRole(
  userId: string,
  newRole: string
): Promise<{ success?: boolean; error?: string }> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Please sign in again." };
  if (session.user.role !== "admin") return { error: "Only admins can change roles." };

  const parsed = roleSchema.safeParse(newRole);
  if (!parsed.success) return { error: "That isn't a role." };

  // Admins cannot demote themselves
  if (userId === session.user.id && parsed.data !== "admin") {
    return { error: "You can't remove your own admin role." };
  }

  try {
    await prisma.user.update({
      where: { id: userId },
      data: { role: parsed.data },
    });
    revalidatePath("/admin/users");
    return { success: true };
  } catch (error) {
    console.error("[admin] role change failed", error);
    return { error: "The role wasn't changed. Try again." };
  }
}

const USERS_PER_PAGE = 25;

/** One page of accounts, newest first, with how many there are in each role. Admins only. */
export async function getUsers({ q, role, page = 1 }: { q?: string; role?: string; page?: number } = {}) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "admin") return null;

  const wantedRole = roleSchema.safeParse(role);
  const text = typeof q === "string" ? q.trim().replace(/^@/, "").slice(0, 100) : "";
  const contains = { contains: text, mode: "insensitive" as const };
  const search: Prisma.UserWhereInput = text ? { OR: [{ name: contains }, { email: contains }, { profile: { githubUsername: contains } }] } : {};
  const where: Prisma.UserWhereInput = { AND: [search, wantedRole.success ? { role: wantedRole.data } : {}] };

  // Counts follow the search, so each role's number is what choosing it will show.
  const byRole = await prisma.user.groupBy({ by: ["role"], where: search, _count: { _all: true } });
  const counts: Record<UserRole, number> = { candidate: 0, hr: 0, admin: 0 };
  for (const r of byRole) counts[r.role] = r._count._all;
  const total = wantedRole.success ? counts[wantedRole.data] : counts.candidate + counts.hr + counts.admin;
  const totalPages = Math.max(1, Math.ceil(total / USERS_PER_PAGE));
  const current = Math.min(Math.max(1, Math.trunc(Number(page)) || 1), totalPages);

  const users = await prisma.user.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    skip: (current - 1) * USERS_PER_PAGE,
    take: USERS_PER_PAGE,
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      role: true,
      slug: true,
      createdAt: true,
      profile: { select: { githubUsername: true, location: true, primaryRole: true } },
      _count: { select: { applications: true, postedJobs: true, managedJobs: true } },
    },
  });
  return { users, counts, total, page: current, totalPages };
}
