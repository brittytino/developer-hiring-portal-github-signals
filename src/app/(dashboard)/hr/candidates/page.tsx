import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ApplicationStatus, ExperienceLevel, Prisma } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { accessibleJobsWhere, ownedOrManagedJobsWhere } from "@/lib/job-access";
import { PIPELINE, STAGE_LABEL } from "@/lib/pipeline";
import { isRecentlyActive, normalizeSkill, signalFromProfile, signalSelect, skillNames } from "@/lib/scoring";
import { cn, experienceLevelLabel, formatNumber, statusColor } from "@/lib/utils";
import { ListFilters } from "@/components/hr/list-filters";
import { SignalBar } from "@/components/signal-bar";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";

export const metadata: Metadata = {
  title: "Candidates",
  description: "Developers who applied to your roles, ranked by GitHub Signal.",
  robots: { index: false, follow: false },
};

const PER_PAGE = 20;
const LEVELS: ExperienceLevel[] = ["junior", "mid", "senior", "staff", "principal"];
const STARS = [10, 50, 100, 500, 1000];

type Params = { q?: string; level?: string; language?: string; stars?: string; stage?: string; active?: string; page?: string };

export default async function HRCandidatesPage({ searchParams }: { searchParams: Promise<Params> }) {
  const [session, params] = await Promise.all([auth(), searchParams]);
  if (!session?.user || (session.user.role !== "hr" && session.user.role !== "admin")) redirect("/");
  const isAdmin = session.user.role === "admin";

  const level = LEVELS.find((l) => l === params.level);
  const stars = STARS.find((s) => String(s) === params.stars);
  const stage = PIPELINE.find((s) => s === params.stage);
  // Stages match the overview, which counts roles you posted or manage, for admins too.
  const jobs: Prisma.JobWhereInput = stage ? ownedOrManagedJobsWhere(session.user.id) : accessibleJobsWhere(session.user);

  // Admins see every candidate. Recruiters only see people who applied to roles they own or manage.
  const scope: Prisma.UserWhereInput = { role: "candidate", slug: { not: null }, ...(isAdmin ? {} : { applications: { some: { job: jobs } } }) };

  // The Signal is worked out in code, so ranking reads the score columns of everyone in
  // scope, here on the server. Only the page on screen is sent to the browser.
  const pool = await prisma.user.findMany({
    where: {
      AND: [
        scope,
        ...(stage ? [{ applications: { some: { status: stage, job: jobs } } }] : []),
        ...(level ? [{ profile: { experienceLevel: level } }] : []),
        ...(stars ? [{ profile: { stars: { gte: stars } } }] : []),
      ],
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true, slug: true, name: true, image: true,
      profile: { select: { ...signalSelect, skills: true, primaryRole: true, experienceLevel: true, location: true, githubUsername: true } },
    },
  });

  const languageUse = new Map<string, number>();
  for (const { profile } of pool) for (const l of profile?.topLanguages ?? []) languageUse.set(l, (languageUse.get(l) ?? 0) + 1);
  const languages = [...languageUse].sort((a, b) => b[1] - a[1]).slice(0, 20).map(([l]) => l);
  if (params.language && !languages.includes(params.language)) languages.unshift(params.language);

  const text = params.q?.trim().toLowerCase();
  const skill = text ? normalizeSkill(text) : "";
  const matches = pool
    .filter(({ name, slug, profile: p }) => {
      if (params.language && !p?.topLanguages.includes(params.language)) return false;
      if (params.active === "1" && !isRecentlyActive(p?.contributionData)) return false;
      if (!text) return true;
      if ([name, slug, p?.primaryRole, p?.location, p?.githubUsername].some((v) => v?.toLowerCase().includes(text))) return true;
      return [...skillNames(p?.skills), ...(p?.topLanguages ?? [])].some((s) => s.toLowerCase().includes(text) || (!!skill && normalizeSkill(s) === skill));
    })
    .map((c) => ({ ...c, signal: signalFromProfile(c.profile) }))
    .sort((a, b) => b.signal.score - a.signal.score);

  const totalPages = Math.max(1, Math.ceil(matches.length / PER_PAGE));
  const page = Math.min(Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1), totalPages);
  const shown = matches.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  const applications = await prisma.application.findMany({
    where: { userId: { in: shown.map((c) => c.id) }, job: jobs, ...(stage ? { status: stage } : {}) },
    orderBy: { updatedAt: "desc" },
    select: { userId: true, status: true, job: { select: { title: true } } },
  });
  const byUser = new Map<string, { status: ApplicationStatus; title: string; more: number }>();
  for (const a of applications) {
    const seen = byUser.get(a.userId);
    if (seen) seen.more++;
    else byUser.set(a.userId, { status: a.status, title: a.job.title, more: 0 });
  }

  const filtered = !!(text || params.language || params.active === "1" || level || stars || stage);

  return (
    <div className="page max-w-[60rem]">
      <PageHeader title="Candidates" sub={isAdmin ? "Every developer on Crew, strongest Signal first." : "People who applied to your roles, strongest Signal first."} how="candidates" />

      {matches.length === 0 && !filtered ? (
        <EmptyState title="No candidates yet" action={!isAdmin && <Link href="/hr/jobs" className="btn btn-primary">See your postings</Link>}>
          {isAdmin ? "Developers appear here once they sign up." : "People appear here once they apply to one of your roles."}
        </EmptyState>
      ) : (
        <>
          <ListFilters
            placeholder="Name, role, skill or place" label="Search candidates"
            selects={[
              { key: "level", label: "Level", options: LEVELS.map((l) => [l, experienceLevelLabel(l)]) },
              { key: "language", label: "Language", options: languages.map((l) => [l, l]) },
              { key: "stage", label: "Stage", options: PIPELINE.map((s) => [s, STAGE_LABEL[s]]) },
              { key: "stars", label: "Stars", any: "Any stars", options: STARS.map((s) => [String(s), `${s.toLocaleString("en-IN")}+ stars`]) },
            ]}
            toggles={[{ key: "active", label: "Pushed code in 30 days" }]}
          />
          <p className="mb-3 text-sm text-[var(--muted)]" aria-live="polite">
            {matches.length.toLocaleString("en-IN")} {matches.length === 1 ? "person" : "people"}{filtered && " match"}{filtered && matches.length === 1 && "es"}
          </p>
          {shown.length === 0 ? (
            <EmptyState title="No one matches" action={<Link href="/hr/candidates" className="btn btn-primary">Clear filters</Link>}>Try fewer filters, or a broader search.</EmptyState>
          ) : (
            <ul className="rows">
              {shown.map((c) => {
                const p = c.profile;
                const app = byUser.get(c.id);
                const facts = [p?.experienceLevel && experienceLevelLabel(p.experienceLevel), p?.location].filter(Boolean).join(", ");
                return (
                  <li key={c.id} className="row-link relative grid gap-x-8 gap-y-3 p-4 sm:grid-cols-[minmax(0,1fr)_13rem] sm:p-5">
                    <div className="flex min-w-0 gap-3.5">
                      <Avatar src={c.image} name={c.name} size={46} />
                      <div className="min-w-0 flex-1">
                        <h2 className="text-[1.0625rem] font-semibold leading-snug">
                          <Link href={`/hr/candidates/${c.slug}`} className="after:absolute after:inset-0">{c.name ?? "Unnamed"}</Link>
                        </h2>
                        <p className="text-[var(--text-2)]">{p?.primaryRole ?? "Developer"}</p>
                        {facts && <p className="text-sm text-[var(--muted)]">{facts}</p>}
                        {app && (
                          <p className="mt-1.5 text-sm">
                            <span className={cn("font-medium", statusColor(app.status))}>{STAGE_LABEL[app.status]}</span>
                            <span className="text-[var(--muted)]"> for {app.title}{app.more > 0 && ` and ${app.more} more`}</span>
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="max-sm:pl-[60px]">
                      <p className="flex items-baseline justify-between gap-3">
                        <span className="text-sm text-[var(--muted)]">Signal</span>
                        <span className="figure text-xl">{c.signal.score}</span>
                      </p>
                      <SignalBar components={c.signal.components} className="mt-1.5" />
                      <p className="mt-2 text-sm text-[var(--muted)]">
                        {[...(p?.topLanguages ?? []).slice(0, 3), ...(p?.stars ? [`${formatNumber(p.stars)} ${p.stars === 1 ? "star" : "stars"}`] : [])].join(", ")}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <Pagination page={page} totalPages={totalPages} path="/hr/candidates" params={params} />
        </>
      )}
    </div>
  );
}
