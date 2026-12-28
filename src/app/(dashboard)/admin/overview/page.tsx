import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { Briefcase, ChevronRight, Code2, Megaphone, Send } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { describeJobChange } from "@/lib/job-history";
import { expireJobsIfNeeded, liveJobsWhere } from "@/lib/jobs";
import { formatDate, formatDateTime, timeAgo, workTypeLabel } from "@/lib/utils";
import { JobReviewActions } from "@/components/admin/job-review-actions";
import { jobPlace } from "@/components/job/job-card";
import { Avatar } from "@/components/ui/avatar";
import { Columns, type Datum } from "@/components/ui/charts";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHero } from "@/components/ui/page-hero";
import { StatTile } from "@/components/ui/stat-tile";

export const metadata: Metadata = { title: "Platform", robots: { index: false, follow: false } };

const WEEKS = 12;
const DAY = 86_400_000;
const IST = 5.5 * 3_600_000;
const dayMonth = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });

/** Mondays, in India, of the last twelve weeks, oldest first. */
function weekStarts(now = Date.now()) {
  const local = new Date(now + IST);
  const monday = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) - ((local.getUTCDay() + 6) % 7) * DAY;
  return Array.from({ length: WEEKS }, (_, i) => new Date(monday - (WEEKS - 1 - i) * 7 * DAY));
}

/** Rows created in each week. Counted in the database, so it stays quick as tables grow. */
async function perWeek(table: "User" | "Application", weeks: Date[]): Promise<Datum[]> {
  const rows = await prisma.$queryRaw<{ week: string; n: number }[]>`
    SELECT to_char(date_trunc('week', "createdAt" + interval '5 hours 30 minutes'), 'YYYY-MM-DD') AS week, count(*)::int AS n
    FROM ${Prisma.raw(`"${table}"`)} WHERE "createdAt" >= ${new Date(weeks[0]!.getTime() - IST)} GROUP BY 1`;
  const byWeek = new Map(rows.map((r) => [r.week, r.n]));
  return weeks.map((w) => ({ label: dayMonth.format(w), value: byWeek.get(w.toISOString().slice(0, 10)) ?? 0 }));
}

export default async function AdminOverviewPage() {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "admin") redirect("/");
  await expireJobsIfNeeded();

  const weeks = weekStarts();
  const [roles, live, applications, signUps, applied, review, reviewCount, requests, requestCount, logs] = await Promise.all([
    prisma.user.groupBy({ by: ["role"], _count: { _all: true } }),
    prisma.job.count({ where: liveJobsWhere() }),
    prisma.application.count(),
    perWeek("User", weeks),
    perWeek("Application", weeks),
    prisma.job.findMany({
      where: { status: "review" },
      orderBy: { updatedAt: "asc" },
      take: 10,
      select: { id: true, slug: true, title: true, company: true, logoUrl: true, location: true, isRemote: true, salary: true, workType: true, skills: true, expiresAt: true, updatedAt: true, postedBy: { select: { name: true } } },
    }),
    prisma.job.count({ where: { status: "review" } }),
    prisma.hiringAccessRequest.findMany({ where: { status: "pending" }, orderBy: { updatedAt: "asc" }, take: 5, select: { id: true, companyName: true, updatedAt: true, user: { select: { name: true } } } }),
    prisma.hiringAccessRequest.count({ where: { status: "pending" } }),
    prisma.jobAuditLog.findMany({ orderBy: { createdAt: "desc" }, take: 10, include: { actor: { select: { name: true, image: true } }, job: { select: { id: true, title: true } } } }),
  ]);
  // Manager entries store the account's id; show who it was.
  const people = await prisma.user.findMany({ where: { id: { in: logs.flatMap((l) => (l.action.startsWith("job.manager_") && l.note ? [l.note] : [])) } }, select: { id: true, name: true } });
  const nameOf = new Map(people.map((p) => [p.id, p.name]));

  const n = (v: number) => v.toLocaleString("en-IN");
  const withRole = (role: string) => roles.find((r) => r.role === role)?._count._all ?? 0;
  const waiting = reviewCount + requestCount;
  const thisWeek = (d: Datum[]) => { const v = d.at(-1)!.value; return v ? `${n(v)} this week` : "None yet this week"; };
  const parts = [reviewCount && `${n(reviewCount)} ${reviewCount === 1 ? "role" : "roles"} to check`, requestCount && `${n(requestCount)} hiring ${requestCount === 1 ? "request" : "requests"} to answer`].filter(Boolean);

  return (
    <div className="page">
      <PageHero title="Platform" sub={waiting ? `${parts.join(" and ")}.` : "Nothing is waiting on an admin. Here's how Crew is doing."} how="platform" pose={waiting ? "read" : "celebrate"} mood="day" />

      <section aria-label="Totals" className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile icon={Code2} label="Developers" value={n(withRole("candidate"))} note="With an account" tone="mint" href="/admin/users?role=candidate" />
        <StatTile icon={Briefcase} label="Recruiters" value={n(withRole("hr"))} note={`And ${n(withRole("admin"))} ${withRole("admin") === 1 ? "admin" : "admins"}`} tone="violet" href="/admin/users?role=hr" />
        <StatTile icon={Megaphone} label="Live roles" value={n(live)} note="On the job board" tone="sun" href="/hr/jobs?status=live" />
        <StatTile icon={Send} label="Applications" value={n(applications)} note={thisWeek(applied)} tone="blue" />
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-6">
          <section>
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <h2 className="section-title">Roles waiting for review</h2>
              {reviewCount > 0 && <Link href="/hr/jobs?status=review" className="link">See all {n(reviewCount)}</Link>}
            </div>
            {review.length === 0 ? (
              <EmptyState pose="sleep" title="No roles to check">When a recruiter sends one for review, you can publish it from here.</EmptyState>
            ) : (
              <ul className="space-y-3">
                {review.map((job) => {
                  const ended = !!job.expiresAt && job.expiresAt <= new Date();
                  return (
                    <li key={job.id} className="panel p-5">
                      <div className="flex items-start gap-3.5">
                        <Avatar square src={job.logoUrl} name={job.company} size={52} />
                        <div className="min-w-0 flex-1">
                          <h3 className="text-[1.125rem] font-bold leading-snug tracking-tight">{job.title}</h3>
                          <p className="text-[var(--muted)]">{[job.company, jobPlace(job), workTypeLabel(job.workType)].join(", ")}</p>
                          <p className="tabular mt-1 font-semibold">{job.salary ?? "No pay given"}</p>
                        </div>
                      </div>
                      {job.skills.length > 0 && <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Skills">{job.skills.slice(0, 6).map((s) => <li key={s} className="tag">{s}</li>)}</ul>}
                      <p className="mt-3 text-sm text-[var(--muted)]">
                        From {job.postedBy.name ?? "a recruiter"}, {timeAgo(job.updatedAt).toLowerCase()}.{ended && ` Its end date, ${formatDate(job.expiresAt!)}, has passed. Return it so they can set a new one.`}
                      </p>
                      <div className="mt-3.5 flex flex-wrap items-center gap-2">
                        <JobReviewActions jobId={job.id} title={job.title} canPublish={!ended} />
                        <Link href={`/jobs/${job.slug}`} className="btn btn-plain btn-sm">Read it</Link>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="grid items-start gap-4 md:grid-cols-2">
            <Weekly title="Sign-ups" unit="sign-ups" data={signUps} color="var(--mint)" />
            <Weekly title="Applications" unit="applications" data={applied} color="var(--blue)" />
          </section>
        </div>

        <div className="min-w-0 space-y-6">
          <section className="panel p-5 sm:p-6">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="section-title">Hiring requests</h2>
              <Link href="/admin/hiring-access" className="link">{requestCount ? `Review ${n(requestCount)}` : "Past ones"}</Link>
            </div>
            {requests.length === 0 ? (
              <EmptyState bare pose="shield" title="Nobody waiting">People who ask to post roles show up here.</EmptyState>
            ) : (
              <ul className="mt-3 space-y-1">
                {requests.map((r) => (
                  <li key={r.id}>
                    <Link href="/admin/hiring-access" className="row-link -mx-2 flex items-center gap-3 rounded-2xl p-2">
                      <Avatar square name={r.companyName} size={42} />
                      <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{r.companyName}</span><span className="block truncate text-sm text-[var(--muted)]">{r.user.name ?? "Unnamed"}, {timeAgo(r.updatedAt).toLowerCase()}</span></span>
                      <ChevronRight className="h-5 w-5 shrink-0 text-[var(--muted-2)]" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="panel p-5 sm:p-6">
            <h2 className="section-title">What&apos;s been happening</h2>
            {logs.length === 0 ? (
              <p className="mt-2 text-[var(--muted)]">Changes to roles will be listed here.</p>
            ) : (
              <ul className="mt-4 space-y-4">
                {logs.map((l) => {
                  const { before, after } = describeJobChange(l, l.note ? nameOf.get(l.note) : null);
                  return (
                    <li key={l.id} className="flex items-start gap-3">
                      <Avatar src={l.actor.image} name={l.actor.name} size={36} />
                      <p className="min-w-0 leading-snug">
                        <span className="font-semibold">{l.actor.name ?? "Someone"}</span> {before} <Link href={`/hr/jobs/${l.job.id}`} className="font-semibold hover:text-[var(--blue)]">{l.job.title}</Link>{after && ` ${after}`}
                        <span className="mt-0.5 block text-sm text-[var(--muted)]">{formatDateTime(l.createdAt)}</span>
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function Weekly({ title, unit, data, color }: { title: string; unit: string; data: Datum[]; color: string }) {
  const total = data.reduce((sum, d) => sum + d.value, 0);
  return (
    <div className="panel min-w-0 p-5 sm:p-6">
      <h2 className="section-title">{title}</h2>
      <p className="mb-4 text-sm text-[var(--muted)]">{total ? `${total.toLocaleString("en-IN")} in the last ${WEEKS} weeks, by week` : `None in the last ${WEEKS} weeks`}</p>
      {total > 0 && <Columns data={data} unit={unit} color={color} height={150} />}
    </div>
  );
}
