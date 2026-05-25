import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import { SettingsClient } from "@/components/profile/SettingsClient";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Settings | Crew" };

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  if (session.user.role === "admin" || session.user.role === "hr") {
    redirect("/hr/dashboard");
  }

  const profile = await prisma.candidateProfile.findUnique({
    where: { userId: session.user.id },
  });

  return (
    <div className="h-screen overflow-hidden p-6 md:p-8 flex flex-col w-full">
      <SettingsClient session={session} profile={profile || {}} />
    </div>
  );
}
