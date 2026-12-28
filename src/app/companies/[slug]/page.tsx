import type { Metadata } from "next";
import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Briefcase, Home, MapPin } from "lucide-react";
import type { ApplicationStatus } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { companyMood, companySlug, groupCompanies, skillCounts } from "@/lib/companies";
import { expireJobsIfNeeded, liveJobsWhere } from "@/lib/jobs";
import { matchProfileToJob, matchSelect, signalFromProfile } from "@/lib/scoring";
import { difficultyLabel, workTypeLabel } from "@/lib/utils";
import { Scene } from "@/components/art/scene";
import { Pip } from "@/components/art/pip";
import { HowItWorks } from "@/components/how-it-works";
import { JobCard } from "@/components/job/job-card";
import { ShareButton } from "@/components/job/share-button";
import { Avatar } from "@/components/ui/avatar";
import { BarList } from "@/components/ui/charts";
import { StatTile } from "@/components/ui/stat-tile";

/** Every live role whose company name gives this slug, newest first. */
const loadCompany = cache(async (slug: string) => {
  const names = await prisma.job.findMany({ where: liveJobsWhere(), distinct: ["company"], select: { company: true } });
  const mine = names.map((n) => n.company).filter((name) => companySlug(name) === slug);
  if (mine.length === 0) return null;
  const jobs = await prisma.job.findMany({
    where: { AND: [liveJobsWhere(), { company: { in: mine } }] },
    orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
    select: {
      id: true, slug: true, title: true, company: true, logoUrl: true, location: true, salary: true,
      difficulty: true, workType: true, isRemote: true, skills: true, createdAt: true,
    },
  });
  const company = groupCompanies(jobs)[0];
  return company ? { company, jobs } : null;
});

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const found = await loadCompany(slug);
  if (!found) return { title: "Company not found" };
  const { company } = found;
  const title = `${company.name} developer jobs`;
  const description = `${company.roles} open developer ${company.roles === 1 ? "role" : "roles"} at ${company.name}${company.skills.length ? `, working with ${company.skills.slice(0, 4).join(", ")}` : ""}.`;
  const url = `https://crew.tinobritty.in/companies/${slug}`;
  return { title, description, openGraph: { title: `${title} | Crew`, description, url }, twitter: { title: `${title} | Crew`, description }, alternates: { canonical: url } };
}

const LEVELS = ["entry", "mid", "senior", "staff"];
const count = <T,>(list: T[], test: (item: T) => boolean) => list.filter(test).length;

export default async function CompanyPage({ params }: Props) {
  const [{ slug }, session] = await Promise.all([params, auth()]);
  await expireJobsIfNeeded();
  const found = await loadCompany(slug);
  if (!found) notFound();
  const { company, jobs } = found;

  const userId = session?.user?.id;
  const isCandidate = session?.user?.role === "candidate";
  const ids = jobs.map((j) => j.id);
  const [profile, applications, saved] = await Promise.all([
    isCandidate ? prisma.candidateProfile.findUnique({ where: { userId }, select: matchSelect }) : null,
    isCandidate ? prisma.application.findMany({ where: { userId, jobId: { in: ids } }, select: { jobId: true, status: true } }) : [],
    isCandidate ? prisma.savedJob.findMany({ where: { userId, jobId: { in: ids } }, select: { jobId: true } }) : [],
  ]);
  const signal = profile ? signalFromProfile(profile).score : 0;
  const statusByJob = new Map<string, ApplicationStatus>(applications.map((a) => [a.jobId, a.status]));
  const savedIds = new Set(saved.map((s) => s.jobId));

  const stack = skillCounts(jobs).slice(0, 8);
  const levels = LEVELS.map((l) => ({ label: difficultyLabel(l), value: count(jobs, (j) => j.difficulty === l) })).filter((l) => l.value > 0);
  const types = [...new Set(jobs.map((j) => j.workType))];
  const roles = (n: number) => `${n} ${n === 1 ? "role" : "roles"}`;

  return (
    <div className="page">
      <Link href="/companies" className="mb-4 inline-flex items-center gap-1.5 font-medium text-[var(--muted)] hover:text-[var(--text)]"><ArrowLeft className="h-4 w-4" /> Companies</Link>

      <header className="relative isolate mb-6 overflow-hidden rounded-[26px] text-white sm:rounded-[30px]">
        <Scene mood={companyMood(company.name)} className="-z-10" />
        <div className="relative flex min-h-[250px] flex-col justify-end p-5 sm:min-h-[270px] sm:p-8 lg:p-10">
          <Avatar square src={company.logoUrl} name={company.name} size={76} className="border-[3px] border-white" />
          <h1 className="display mt-4 max-w-[72%] text-[1.875rem] text-white [overflow-wrap:anywhere] sm:max-w-[62%] sm:text-[2.75rem]">{company.name}</h1>
          <div className="relative z-10 mt-4 flex flex-wrap gap-2">
            <ShareButton title={`${company.name} on Crew`} className="btn-scene btn-sm" />
            <HowItWorks topic="companies" className="btn-scene-line" />
          </div>
          <Pip pose="wave" className="absolute bottom-1 right-1 w-[118px] sm:bottom-2 sm:right-[5%] sm:w-[186px] lg:w-[204px]" />
        </div>
      </header>

      <section aria-label="At a glance" className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatTile icon={Briefcase} label="Open roles" value={company.roles} note={types.map(workTypeLabel).join(", ")} tone="blue" />
        <StatTile icon={Home} label="Open to remote" value={company.remote} note={`of ${roles(company.roles)}`} tone="mint" />
        <div className="tone-sun col-span-2 rounded-[22px] p-4 sm:p-5 lg:col-span-1">
          <p className="flex items-center justify-between gap-2 text-[0.9375rem] font-semibold leading-tight">Where they work <MapPin className="h-[22px] w-[22px]" strokeWidth={2.2} /></p>
          <p className="mt-4 text-xl font-bold leading-snug tracking-tight text-[var(--text)]">{company.locations.join(", ") || (company.remote ? "Remote" : "Not given")}</p>
        </div>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <section className="min-w-0">
          <h2 className="section-title mb-3">Open roles</h2>
          <div className="job-grid">
            {jobs.map((job) => (
              <JobCard
                key={job.id} job={job} match={profile ? matchProfileToJob(profile, job, signal) : undefined} applicationStatus={statusByJob.get(job.id)}
                isSaved={savedIds.has(job.id)} isLoggedIn={!!userId} canSave={!userId || isCandidate}
              />
            ))}
          </div>
        </section>
        <div className="min-w-0 space-y-6">
          {stack.length > 0 && (
            <section className="panel p-5 sm:p-6">
              <h2 className="section-title">What they build with</h2>
              {/* Bars only say something once a skill is asked for more than once. */}
              {stack[0]!.value > 1 ? (
                <>
                  <p className="mb-5 mt-0.5 text-[var(--muted)]">Skills by how many of their roles ask for them</p>
                  <BarList data={stack} max={company.roles} format={roles} />
                </>
              ) : (
                <ul className="mt-4 flex flex-wrap gap-2">{stack.map((s) => <li key={s.label} className="tag tone-blue px-3 py-1.5 text-[0.9375rem]">{s.label}</li>)}</ul>
              )}
            </section>
          )}
          <section className="panel p-5 sm:p-6">
            <h2 className="section-title mb-5">Levels they&apos;re hiring</h2>
            <BarList data={levels} max={company.roles} format={roles} color="var(--violet)" />
          </section>
        </div>
      </div>
    </div>
  );
}
