import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { alertMatchesJob } from "@/lib/alert-match";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { expireJobsIfNeeded, liveJobsWhere } from "@/lib/jobs";
import { skillNames } from "@/lib/scoring";
import { AlertCard } from "@/components/alerts/alert-card";
import { AlertDialog, NewAlertButton } from "@/components/alerts/alert-dialog";
import { prefillFromParams, rulesOf } from "@/components/alerts/rules";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHero } from "@/components/ui/page-hero";

export const metadata: Metadata = { title: "Job alerts | Crew" };

export default async function AlertsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "candidate") redirect("/hr/dashboard");
  const userId = session.user.id;
  await expireJobsIfNeeded();

  const [params, alerts, jobs, profile] = await Promise.all([
    searchParams,
    prisma.jobAlert.findMany({ where: { userId }, orderBy: { createdAt: "desc" } }),
    prisma.job.findMany({
      where: liveJobsWhere(), orderBy: { createdAt: "desc" },
      select: { id: true, slug: true, title: true, company: true, logoUrl: true, description: true, skills: true, difficulty: true, workType: true, isRemote: true },
    }),
    prisma.candidateProfile.findUnique({ where: { userId }, select: { skills: true, topLanguages: true } }),
  ]);
  const on = alerts.filter((a) => a.isActive).length;

  return (
    <div className="page max-w-[62rem]">
      <PageHero
        title="Job alerts" how="alerts" mood="dawn" pose="bell"
        sub={on ? `${on} ${on === 1 ? "alert is" : "alerts are"} on. You'll hear the moment a matching role goes live.` : alerts.length ? "All your alerts are paused." : "Describe the role you want once, and hear when it opens."}
      >
        <NewAlertButton className="btn btn-scene">New alert</NewAlertButton>
      </PageHero>

      {alerts.length === 0 ? (
        <EmptyState pose="mail" title="No alerts yet" action={<><NewAlertButton className="btn btn-primary">Create an alert</NewAlertButton><Link href="/jobs" className="btn btn-ghost">Browse roles</Link></>}>
          Choose skills, a level or a kind of work. New roles that fit come to you.
        </EmptyState>
      ) : (
        <ul className="grid items-start gap-4 md:grid-cols-2">
          {alerts.map((a) => {
            const matching = jobs.filter((j) => alertMatchesJob(a, j));
            return (
              <AlertCard
                key={a.id}
                alert={{ id: a.id, isActive: a.isActive, ...rulesOf(a) }}
                count={matching.length}
                roles={matching.slice(0, 3).map(({ id, slug, title, company, logoUrl }) => ({ id, slug, title, company, logoUrl }))}
              />
            );
          })}
        </ul>
      )}

      <AlertDialog
        alerts={alerts.map((a) => ({ id: a.id, ...rulesOf(a) }))}
        prefill={prefillFromParams(params)}
        suggestions={[...skillNames(profile?.skills), ...(profile?.topLanguages ?? [])]}
      />
    </div>
  );
}
