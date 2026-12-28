import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { localPath } from "@/lib/profile-links";
import { formatDate } from "@/lib/utils";
import { SettingsClient } from "@/components/profile/SettingsClient";
import { PageHero } from "@/components/ui/page-hero";

export const metadata: Metadata = { title: "Settings | Crew" };

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const account = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { name: true, email: true, role: true, createdAt: true, profile: { select: { githubUsername: true } } },
  });
  if (!account) redirect("/login");

  return (
    <div className="page page-narrow">
      <PageHero title="Settings" sub="Your account, your data, your call." how="settings" mood="dusk" pose="shield" />
      <SettingsClient
        name={account.name ?? ""}
        email={account.email ?? ""}
        role={account.role}
        githubUsername={account.profile?.githubUsername ?? null}
        memberSince={formatDate(account.createdAt)}
        returnTo={localPath((await searchParams).next)}
      />
    </div>
  );
}
