import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Briefcase, CalendarDays, CalendarX2, ChevronRight, ClipboardCheck, ClipboardList, Clock3, MessageCircle, PartyPopper, ShieldCheck, UserPlus, type LucideIcon } from "lucide-react";
import type { ApplicationStatus } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { unreadWhere } from "@/lib/conversations";
import { ownedOrManagedJobsWhere } from "@/lib/job-access";
import { expireJobsIfNeeded, liveJobsWhere } from "@/lib/jobs";
import { PIPELINE, STAGE_LABEL } from "@/lib/pipeline";
import { cn, formatDate, formatDateTime, statusColor, timeAgo } from "@/lib/utils";
import { Funnel } from "@/components/hr/funnel";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHero } from "@/components/ui/page-hero";
import { IconTile, StatTile, type Tone } from "@/components/ui/stat-tile";

export const metadata: Metadata = {
  title: "Overview",
  description: "Your hiring pipeline and what is waiting on you.",
  robots: { index: false, follow: false },
};

/** Waiting items on screen before "and more". */
const MAX_WAITING = 8;
const lower = (when: string) => when.replace(/^(Today|Yesterday)$/, (d) => d.toLowerCase());
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export default async function HRDashboardPage() {
  const session = await auth();
  if (!session?.user || (session.user.role !== "hr" && session.user.role !== "admin")) redirect("/");
  const isAdmin = session.user.role === "admin";
  await expireJobsIfNeeded();

  // Roles this user posted or helps manage.
  const mine = ownedOrManagedJobsWhere(session.user.id);
  const openTask = { reviewStatus: "pending", application: { status: "assessment", job: mine } } as const;
  const taskSelect = {
    title: true, submittedAt: true, dueAt: true,
    application: { select: { id: true, jobId: true, job: { select: { title: true } }, user: { select: { name: true, slug: true } } } },
  } as const;

  // eslint-disable-next-line react-hooks/purity -- a server component renders once per request
  const now = Date.now(), person = { select: { name: true, image: true, slug: true } } as const;

  const [groups, postings, liveRoles, submitted, missed, recent, requests, toPublish, liveCount, unread, interviews, interviewCount, declined, answered] = await Promise.all([
    prisma.application.groupBy({ by: ["jobId", "status"], where: { job: mine }, _count: { _all: true } }),
    prisma.job.count({ where: mine }),
    prisma.job.findMany({ where: { AND: [mine, liveJobsWhere()] }, orderBy: { createdAt: "desc" }, take: 6, select: { id: true, title: true, company: true, expiresAt: true } }),
    prisma.applicationTask.findMany({ where: { ...openTask, submittedAt: { not: null } }, orderBy: { submittedAt: "asc" }, take: 6, select: taskSelect }),
    prisma.applicationTask.findMany({ where: { ...openTask, submittedAt: null, dueAt: { lt: new Date() } }, orderBy: { dueAt: "asc" }, take: 4, select: taskSelect }),
    prisma.application.findMany({
      where: { job: mine }, orderBy: { createdAt: "desc" }, take: 6,
      select: { id: true, status: true, createdAt: true, jobId: true, user: { select: { name: true, image: true, slug: true } }, job: { select: { title: true } } },
    }),
    isAdmin ? prisma.hiringAccessRequest.count({ where: { status: "pending" } }) : 0,
    isAdmin ? prisma.job.count({ where: { status: "review" } }) : 0,
    prisma.job.count({ where: { AND: [mine, liveJobsWhere()] } }),
    prisma.message.findMany({ where: unreadWhere(session.user), orderBy: { createdAt: "desc" }, distinct: ["applicationId"], take: 4, select: { applicationId: true, body: true, createdAt: true, sender: { select: { name: true } } } }),
    prisma.interview.findMany({
      where: { application: { job: mine }, status: { in: ["proposed", "confirmed"] }, startsAt: { gt: new Date(now) } }, orderBy: { startsAt: "asc" }, take: 5,
      select: { id: true, title: true, startsAt: true, status: true, application: { select: { user: person, job: { select: { title: true } } } } },
    }),
    prisma.interview.count({ where: { application: { job: mine }, status: { in: ["proposed", "confirmed"] }, startsAt: { gt: new Date(now) } } }),
    // Someone said no to a time and hasn't been offered another.
    prisma.interview.findMany({
      where: { status: "declined", application: { job: mine, status: "interview", interviews: { none: { status: { in: ["proposed", "confirmed"] } } } } }, orderBy: { updatedAt: "desc" }, distinct: ["applicationId"], take: 4,
      select: { applicationId: true, responseNote: true, application: { select: { user: { select: { name: true } }, job: { select: { title: true } } } } },
    }),
    prisma.application.findMany({
      where: { job: mine, status: "offer", offerResponse: { not: null }, offerRespondedAt: { gt: new Date(now - 7 * 86_400_000) } }, orderBy: { offerRespondedAt: "desc" }, take: 3,
      select: { id: true, offerResponse: true, jobId: true, user: { select: { name: true, slug: true } }, job: { select: { title: true } } },
    }),
  ]);

  const byStage = Object.fromEntries(PIPELINE.map((s) => [s, 0])) as Record<ApplicationStatus, number>;
  const byJob = new Map<string, number>();
  const newByJob = new Map<string, number>();
  for (const { jobId, status, _count } of groups) {
    byStage[status] += _count._all;
    byJob.set(jobId, (byJob.get(jobId) ?? 0) + _count._all);
    if (status === "applied") newByJob.set(jobId, _count._all);
  }
  const newest = [...newByJob].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const newJobs = await prisma.job.findMany({ where: { id: { in: newest.map(([id]) => id) } }, select: { id: true, title: true } });
  const titleOf = new Map(newJobs.map((j) => [j.id, j.title]));

  const candidateHref = (t: (typeof submitted)[number]) =>
    t.application.user.slug ? `/hr/candidates/${t.application.user.slug}#application-${t.application.id}` : `/hr/jobs/${t.application.jobId}?status=assessment`;
  const waiting: { key: string; href: string; title: string; text: string; icon: LucideIcon; tone: Tone }[] = [
    ...answered.map((a) => ({
      key: `o${a.id}`, href: a.user.slug ? `/hr/candidates/${a.user.slug}#application-${a.id}` : `/hr/jobs/${a.jobId}?status=offer`, icon: PartyPopper, tone: "mint" as const,
      title: `${a.user.name ?? "A candidate"} ${a.offerResponse} your offer`, text: a.job.title,
    })),
    ...submitted.map((t) => ({
      key: `s${t.application.id}`, href: candidateHref(t), icon: ClipboardCheck, tone: "sun" as const, title: `Review ${t.application.user.name ?? "an applicant"}'s task`,
      text: `${t.application.job.title}. Sent ${lower(timeAgo(t.submittedAt!))}`,
    })),
    ...declined.map((i) => ({
      key: `d${i.applicationId}`, href: `/interviews?schedule=${i.applicationId}`, icon: CalendarX2, tone: "coral" as const, title: `${i.application.user.name ?? "A candidate"} needs another time`,
      text: i.responseNote ? `"${i.responseNote}"` : `They declined the interview for ${i.application.job.title}`,
    })),
    ...unread.map((m) => ({
      key: `u${m.applicationId}`, href: `/messages?a=${m.applicationId}`, icon: MessageCircle, tone: "violet" as const, title: `${m.sender.name ?? "A candidate"} wrote to you`, text: m.body,
    })),
    ...newest.map(([id, n]) => ({
      key: `n${id}`, href: `/hr/jobs/${id}?status=applied`, icon: UserPlus, tone: "blue" as const, title: plural(n, "new applicant"), text: titleOf.get(id) ?? "",
    })),
    ...missed.map((t) => ({
      key: `m${t.application.id}`, href: candidateHref(t), icon: Clock3, tone: "coral" as const, title: `${t.application.user.name ?? "An applicant"} missed the deadline`,
      text: `${t.title}. Give them more time or close it`,
    })),
    ...(requests ? [{ key: "requests", href: "/admin/hiring-access", icon: ShieldCheck, tone: "violet" as const, title: plural(requests, "hiring request"), text: "People asking to post roles" }] : []),
    ...(toPublish ? [{ key: "publish", href: "/hr/jobs?status=review", icon: Briefcase, tone: "sun" as const, title: `${plural(toPublish, "role")} to check`, text: "Waiting for an admin before going live" }] : []),
  ];
  const total = [...byJob.values()].reduce((a, b) => a + b, 0);

  const firstName = session.user.name?.trim().split(/\s+/)[0];

  return (
    <div className="page">
      <PageHero
        title={firstName ? `Hello, ${firstName}` : "Hello"}
        sub={waiting.length ? `${plural(waiting.length, "thing")} waiting on you.` : "Nothing is waiting on you right now."}
        how="hrDashboard" pose={waiting.length ? "bell" : "read"} mood="day"
      >
        <Link href="/hr/jobs/new" className="btn btn-scene">Post a role</Link>
      </PageHero>

      {waiting.length > 0 && (
        <section className="mb-6">
          <h2 className="section-title mb-3">Waiting on you</h2>
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {waiting.slice(0, MAX_WAITING).map((w) => (
              <li key={w.key}>
                <Link href={w.href} className="panel card-link flex h-full items-center gap-4 p-4">
                  <IconTile icon={w.icon} tone={w.tone} />
                  <span className="min-w-0 flex-1"><span className="block font-bold">{w.title}</span><span className="block truncate text-sm text-[var(--muted)]">{w.text}</span></span>
                  <ChevronRight className="h-5 w-5 shrink-0 text-[var(--muted-2)]" />
                </Link>
              </li>
            ))}
          </ul>
          {waiting.length > MAX_WAITING && <p className="mt-3 text-sm text-[var(--muted)]">And {waiting.length - MAX_WAITING} more, which move up as you clear these.</p>}
        </section>
      )}

      {postings === 0 ? (
        <EmptyState pose="mail" title="Post your first role" action={<Link href="/hr/jobs/new" className="btn btn-primary">Post a role</Link>}>
          Applicants arrive ranked by how well their skills, GitHub Signal and level fit.
        </EmptyState>
      ) : (
        <>
          <section aria-label="At a glance" className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatTile icon={Briefcase} label="Live roles" value={liveCount} note={`${plural(postings, "posting")} in total`} tone="blue" href="/hr/jobs" />
            <StatTile icon={UserPlus} label="Not reviewed" value={byStage.applied} note={`${plural(total, "application")} in total`} tone="violet" href="/hr/candidates?stage=applied" />
            <StatTile icon={ClipboardList} label="On a task" value={byStage.assessment} note={submitted.length ? "Some are ready to review" : "None ready to review"} tone="sun" href="/hr/candidates?stage=assessment" />
            <StatTile icon={CalendarDays} label="Interviews" value={interviewCount} note={interviews[0] ? `Next ${formatDate(interviews[0].startsAt)}` : "None booked"} tone="coral" href="/interviews" />
          </section>

          <div className="mb-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
            <section className="panel p-5 sm:p-6">
              <div className="mb-3 flex items-baseline justify-between gap-3">
                <h2 className="section-title">Where everyone is</h2>
                <Link href="/hr/analytics" className="link">Analytics</Link>
              </div>
              <Funnel total={Math.max(1, ...PIPELINE.map((s) => byStage[s]))} rows={PIPELINE.map((s) => ({ stage: s, count: byStage[s], href: `/hr/candidates?stage=${s}` }))} height={28} />
            </section>
            <section className="panel p-5 sm:p-6">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="section-title">Coming up</h2>
                <Link href="/interviews" className="link">Interviews</Link>
              </div>
              {interviews.length === 0 ? <EmptyState bare pose="calendar" title="No interviews booked">Propose a time once someone passes their task.</EmptyState> : (
                <ul className="divide-theme mt-2">
                  {interviews.map((i) => (
                    <li key={i.id} className="flex items-center gap-3.5 py-3">
                      <Avatar src={i.application.user.image} name={i.application.user.name} size={42} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-bold">{i.application.user.name ?? "Unnamed"}</p>
                        <p className="truncate text-sm text-[var(--muted)]">{i.title}, {i.application.job.title}</p>
                        <p className="text-sm font-semibold">{formatDateTime(i.startsAt)} IST{i.status === "proposed" && <span className="font-normal text-[var(--muted)]">, not confirmed yet</span>}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
            <section className="min-w-0">
              <div className="mb-3 flex items-baseline justify-between gap-3">
                <h2 className="section-title">Live roles</h2>
                <Link href="/hr/jobs" className="link">All postings</Link>
              </div>
              {liveRoles.length > 0 ? (
                <ul className="rows">
                  {liveRoles.map((j) => (
                    <li key={j.id}>
                      <Link href={`/hr/jobs/${j.id}`} className="row-link flex items-baseline justify-between gap-4 p-4 sm:px-5">
                        <div className="min-w-0">
                          <p className="font-medium">{j.title}</p>
                          <p className="text-sm text-[var(--muted)]">{j.company}{j.expiresAt && `, closes ${formatDate(j.expiresAt)}`}</p>
                        </div>
                        <p className="shrink-0 text-sm text-[var(--muted)]">{plural(byJob.get(j.id) ?? 0, "applicant")}</p>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="panel p-5 text-[var(--muted)]">None of your roles are live.</p>
              )}
            </section>

            <section className="min-w-0">
              <div className="mb-3 flex items-baseline justify-between gap-3">
                <h2 className="section-title">Latest applicants</h2>
                <Link href="/hr/candidates" className="link">All candidates</Link>
              </div>
              {recent.length > 0 ? (
                <ul className="rows">
                  {recent.map((a) => (
                    <li key={a.id}>
                      <Link href={a.user.slug ? `/hr/candidates/${a.user.slug}` : `/hr/jobs/${a.jobId}`} className="row-link flex items-center gap-3.5 p-4 sm:px-5">
                        <Avatar src={a.user.image} name={a.user.name} size={38} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium">{a.user.name ?? "Unnamed"}</p>
                          <p className="truncate text-sm text-[var(--muted)]">{a.job.title}</p>
                        </div>
                        <div className="shrink-0 text-right text-sm">
                          <p className={cn("font-medium", statusColor(a.status))}>{STAGE_LABEL[a.status]}</p>
                          <p className="text-[var(--muted)]">{timeAgo(a.createdAt)}</p>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="panel p-5 text-[var(--muted)]">No one has applied yet.</p>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
