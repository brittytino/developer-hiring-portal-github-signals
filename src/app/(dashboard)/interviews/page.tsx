import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { applicationSide, myApplicationsWhere } from "@/lib/conversations";
import { prisma } from "@/lib/db";
import { InterviewCard } from "@/components/interviews/interview-card";
import { ScheduleInterview, type InterviewCandidate } from "@/components/interviews/schedule-interview";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHero } from "@/components/ui/page-hero";

export const metadata: Metadata = { title: "Interviews | Crew" };

export default async function InterviewsPage({ searchParams }: { searchParams: Promise<{ schedule?: string }> }) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const viewer = session.user;
  const { schedule } = await searchParams;
  const team = viewer.role === "hr" || viewer.role === "admin";
  const now = new Date();
  const mine = myApplicationsWhere(viewer);
  const select = {
    id: true, title: true, startsAt: true, durationMinutes: true, location: true, note: true, status: true, responseNote: true, applicationId: true,
    application: { select: { user: { select: { name: true, image: true, slug: true } }, job: { select: { title: true, company: true, logoUrl: true } } } },
  } as const;

  const [upcoming, past, ready, asked] = await Promise.all([
    // An interview stays in "coming up" for its first hour, so nobody loses the link as it starts.
    prisma.interview.findMany({ where: { application: mine, startsAt: { gt: new Date(now.getTime() - 3_600_000) }, status: { not: "cancelled" } }, orderBy: { startsAt: "asc" }, take: 100, select }),
    prisma.interview.findMany({ where: { application: mine, OR: [{ startsAt: { lte: new Date(now.getTime() - 3_600_000) } }, { status: "cancelled" }] }, orderBy: { startsAt: "desc" }, take: 20, select }),
    team ? prisma.application.findMany({ where: { ...mine, status: "interview" }, orderBy: { updatedAt: "desc" }, take: 200, select: { id: true, user: { select: { name: true, image: true } }, job: { select: { title: true, company: true } }, interviews: { where: { status: { in: ["proposed", "confirmed"] }, startsAt: { gt: now } }, select: { id: true } } } }) : [],
    team && schedule ? applicationSide(schedule, viewer) : null,
  ]);

  const candidates: InterviewCandidate[] = ready.map((r) => ({ id: r.id, name: r.user.name ?? "Developer", image: r.user.image, role: `${r.job.title}, ${r.job.company}`, booked: r.interviews.length > 0 }));
  // An admin can arrive here for a role that isn't their own.
  if (asked?.side === "team" && asked.app.status === "interview" && !candidates.some((c) => c.id === asked.app.id)) {
    candidates.unshift({ id: asked.app.id, name: asked.app.user.name ?? "Developer", image: asked.app.user.image, role: `${asked.app.job.title}, ${asked.app.job.company}`, booked: false });
  }
  const waiting = candidates.filter((c) => !c.booked);
  const answer = upcoming.filter((i) => i.status === "proposed").length;

  return (
    <div className="page">
      <PageHero
        title="Interviews" how="interviews" pose="calendar" mood="dusk"
        sub={team ? (waiting.length ? `${waiting.length} ${waiting.length === 1 ? "person is" : "people are"} ready for a time.` : "Suggest a time. The candidate confirms it.") : answer ? `${answer} ${answer === 1 ? "time needs" : "times need"} your answer.` : "Times that hiring teams suggest, all in one place."}
      >
        {team && candidates.length > 0 && <ScheduleInterview candidates={candidates} initial={candidates.some((c) => c.id === schedule) ? schedule : undefined} />}
      </PageHero>

      <section>
        <h2 className="section-title mb-3">Coming up</h2>
        {upcoming.length ? (
          <ul className="grid gap-4 xl:grid-cols-2">{upcoming.map((i) => <li key={i.id} className="min-w-0"><InterviewCard interview={{ ...i, startsAt: i.startsAt.toISOString() }} side={team ? "team" : "candidate"} /></li>)}</ul>
        ) : (
          <EmptyState pose="calendar" title="Nothing booked" action={!team ? <Link href="/applications" className="btn btn-primary">See your applications</Link> : candidates.length === 0 ? <Link href="/hr/jobs" className="btn btn-primary">See your roles</Link> : undefined}>
            {team ? (candidates.length ? "Choose someone who passed their assessment and suggest a time." : "Candidates can be invited once they've passed an assessment.") : "Once you pass an assessment, the team can suggest a time here."}
          </EmptyState>
        )}
      </section>

      {past.length > 0 && (
        <section className="mt-8">
          <h2 className="section-title mb-3">Earlier</h2>
          <ul className="grid gap-4 xl:grid-cols-2">{past.map((i) => <li key={i.id} className="min-w-0"><InterviewCard past interview={{ ...i, startsAt: i.startsAt.toISOString() }} side={team ? "team" : "candidate"} /></li>)}</ul>
        </section>
      )}
    </div>
  );
}
