"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";

export async function updateProfileField(field: string, value: any) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  try {
    const updateData: any = {};
    updateData[field] = value;

    await prisma.candidateProfile.update({
      where: { userId: session.user.id },
      data: updateData,
    });

    return { success: true, message: `${field} updated successfully` };
  } catch (error: any) {
    console.error(`Update ${field} error:`, error);
    return { success: false, error: error.message || "Update failed" };
  }
}

export async function updateProfileMultiple(data: Record<string, any>) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  try {
    await prisma.candidateProfile.update({
      where: { userId: session.user.id },
      data,
    });

    return { success: true, message: "Profile updated successfully" };
  } catch (error: any) {
    console.error("Update profile error:", error);
    return { success: false, error: error.message || "Update failed" };
  }
}

export async function updateUserField(field: string, value: any) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  try {
    const updateData: any = {};
    updateData[field] = value;

    await prisma.user.update({
      where: { id: session.user.id },
      data: updateData,
    });

    return { success: true, message: "User info updated successfully" };
  } catch (error: any) {
    console.error(`Update ${field} error:`, error);
    return { success: false, error: error.message || "Update failed" };
  }
}
