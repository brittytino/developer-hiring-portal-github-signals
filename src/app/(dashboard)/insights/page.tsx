import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Briefcase, Gauge, ListChecks, Target } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { goodFits, milestones, skillDemand, skillGap } from "@/lib/insights";
import { expireJobsIfNeeded, liveJobsWhere } from "@/lib/jobs";
import { calculateProfileCompletion } from "@/lib/profile";
import { signalFromProfile, signalInputFromProfile, signalLabel, skillNames } from "@/lib/scoring";
import { DemandList } from "@/components/insights/demand-list";
import { GapCard } from "@/components/insights/gap-card";
import { MilestoneGrid } from "@/components/insights/milestone-grid";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHero } from "@/components/ui/page-hero";
import { StatTile } from "@/components/ui/stat-tile";

export const metadata: Metadata = { title: "Insights | Crew" };

const SHOWN_GAPS = 6;
const SHOWN_SKILLS = 12;

export default async function InsightsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "candidate") redirect("/hr/dashboard");
  const userId = session.user.id;
  await expireJobsIfNeeded();

  const [profile, jobs, applications, tasksSubmitted, interviews, offers] = await Promise.all([
    prisma.candidateProfile.findUnique({ where: { userId } }),
    prisma.job.findMany({ where: liveJobsWhere(), select: { id: true, slug: true, title: true, company: true, logoUrl: true, difficulty: true, skills: true } }),
    prisma.application.count({ where: { userId } }),
    prisma.applicationTask.count({ where: { submittedAt: { not: null }, application: { userId } } }),
    prisma.application.count({ where: { userId, OR: [{ status: { in: ["interview", "offer"] } }, { events: { some: { toStatus: { in: ["interview", "offer"] } } } }] } }),
    prisma.application.count({ where: { userId, OR: [{ status: "offer" }, { events: { some: { toStatus: "offer" } } }] } }),
  ]);
  if (!profile) redirect("/profile");

  const { score } = signalFromProfile(profile);
  const activity = signalInputFromProfile(profile);
  const demand = skillDemand(profile, jobs);
  const gaps = skillGap(profile, jobs, score, demand);
  const fits = goodFits(profile, jobs, score);
  const covered = demand.filter((d) => d.has === "yes").length;
  const hasSkills = skillNames(profile.skills).length > 0;
  const earned = milestones({
    completion: calculateProfileCompletion({ ...profile, name: session.user.name, email: session.user.email }).score,
    signal: score, stars: profile.stars ?? 0, mergedPRs: profile.mergedPRs ?? 0, commits: activity.commits ?? 0, languages: activity.languageCount ?? 0,
    applications, tasksSubmitted, interviews, offers,
  });
  const top = gaps[0];

  return (
    <div className="page">
      <PageHero
        title="Insights" how="insights" mood="aurora" pose="read"
        sub={top ? `${top.name} is the skill you don't list that most open roles ask for.` : jobs.length ? "You cover every skill open roles ask for." : "Where you stand, and what would help most."}
      >
        <Link href="/profile?edit=skills" className="btn btn-scene">Edit skills</Link>
      </PageHero>

      <section aria-label="At a glance" className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile icon={Target} tone="mint" label="Good matches" value={fits} note={`of ${jobs.length} open ${jobs.length === 1 ? "role" : "roles"}`} href="/jobs?sort=match" />
        <StatTile icon={ListChecks} tone="violet" label="Skills covered" value={covered} note={`of ${demand.length} that teams ask for`} />
        <StatTile icon={Gauge} tone="blue" label="GitHub Signal" value={score} note={signalLabel(score)} href="/github-sync" />
        <StatTile icon={Briefcase} tone="sun" label="Applications" value={applications} note={interviews ? `${interviews} reached an interview` : "None at interview yet"} href="/applications" />
      </section>

      {jobs.length === 0 ? (
        <EmptyState pose="sleep" title="No open roles to learn from" action={<Link href="/alerts?new=1" className="btn btn-primary">Set a job alert</Link>}>
          Skill insights come from live roles. They&apos;ll be back when a team posts one.
        </EmptyState>
      ) : (
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:gap-6">
          <section className="min-w-0">
            <h2 className="section-title">Skills worth learning</h2>
            <p className="mb-4 mt-1 text-[var(--muted)]">{hasSkills ? "Not on your profile yet, most requested first." : "You haven't listed any skills yet, so everything shows here. Add yours first."}</p>
            {gaps.length > 0
              ? <ul className="space-y-3.5">{gaps.slice(0, SHOWN_GAPS).map((g, i) => <GapCard key={g.key} gap={g} totalJobs={jobs.length} tone={(["blue", "violet", "coral", "mint", "sun"] as const)[i % 5]!} />)}</ul>
              : <EmptyState pose="trophy" title="Nothing missing">Your profile covers every skill in the roles open right now.</EmptyState>}
          </section>
          <section className="panel min-w-0 p-5 sm:p-6 lg:sticky lg:top-24">
            <h2 className="section-title">What teams want</h2>
            <p className="mb-5 mt-1 text-[var(--muted)]">Open roles asking for each skill.</p>
            <DemandList demand={demand.slice(0, SHOWN_SKILLS)} totalJobs={jobs.length} />
          </section>
        </div>
      )}

      <section className="mt-10">
        <div className="mb-4 flex items-baseline justify-between gap-3">
          <h2 className="section-title">Milestones</h2>
          <p className="tabular font-semibold text-[var(--text-2)]">{earned.filter((m) => m.done).length} of {earned.length} earned</p>
        </div>
        <MilestoneGrid items={earned} />
      </section>
    </div>
  );
}
