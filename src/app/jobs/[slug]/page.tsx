import type { Metadata, ResolvingMetadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { after, userAgent } from "next/server";
import ReactMarkdown from "react-markdown";
import { ArrowLeft, BarChart2, Building2, Check, ChevronRight, Clock3, MapPin, Wallet } from "lucide-react";
import type { ApplicationStatus } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { companyMood, companyPath } from "@/lib/companies";
import { expireJobsIfNeeded, liveJobsWhere } from "@/lib/jobs";
import { getJobAccess } from "@/lib/job-access";
import { STAGE_LABEL } from "@/lib/pipeline";
import { APPLY_MIN_COMPLETION, calculateProfileCompletion } from "@/lib/profile";
import { computeJobMatch, MATCH_WEIGHTS, matchLabel, matchProfileToJob, signalFromProfile, type JobMatch } from "@/lib/scoring";
import { difficultyLabel, formatDate, jobStatusLabel, statusColor, timeAgo, workTypeLabel } from "@/lib/utils";
import { ApplyButton } from "@/components/apply-button";
import { HowItWorks } from "@/components/how-it-works";
import { BookmarkButton } from "@/components/job/bookmark-button";
import { JobCard, jobPlace } from "@/components/job/job-card";
import { ShareButton } from "@/components/job/share-button";
import { Pip } from "@/components/art/pip";
import { Scene } from "@/components/art/scene";
import { Avatar } from "@/components/ui/avatar";
import { Ring } from "@/components/ui/charts";
import { StageTrack } from "@/components/ui/stage-track";
import { type Tone } from "@/components/ui/stat-tile";

export async function generateMetadata(
  {
    params,
  }: {
    params: Promise<{ slug: string }>;
  },
  parent: ResolvingMetadata
): Promise<Metadata> {
  const { slug } = await params;
  const job = await prisma.job.findUnique({ where: { slug } });
  if (!job) return { title: "Job Not Found" };

  const title = `${job.title} at ${job.company}`;
  const description = `${difficultyLabel(job.difficulty)} ${workTypeLabel(job.workType).toLowerCase()} role at ${job.company}${job.location ? ` in ${job.location}` : ""}. ${job.skills.slice(0, 4).join(", ")}.`;
  const url = `https://crew.tinobritty.in/jobs/${slug}`;

  const previousImages = (await parent).openGraph?.images || [];
  const images = job.logoUrl ? [job.logoUrl, ...previousImages] : previousImages;

  return {
    title,
    description,
    openGraph: {
      title: `${title} | Crew`,
      description,
      url,
      type: "article",
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | Crew`,
      description,
      images,
    },
    alternates: { canonical: url },
  };
}

/** Raw SQL, because Prisma would also move `updatedAt`, which means "edited" everywhere else. */
async function countView(jobId: string) {
  const h = await headers();
  // Saving or applying re-renders this page through a server action; that isn't another visit.
  if (h.has("next-action") || userAgent({ headers: h }).isBot) return;
  after(async () => {
    try {
      await prisma.$executeRaw`UPDATE "Job" SET "viewCount" = "viewCount" + 1 WHERE "id" = ${jobId}`;
    } catch (error) {
      console.error("[job view] not counted:", error);
    }
  });
}

/** Live roles that ask for the same skills, most in common first. */
async function similarRoles(job: { id: string; skills: string[]; difficulty: string }) {
  if (job.skills.length === 0) return [];
  const others = await prisma.job.findMany({
    where: { AND: [liveJobsWhere(), { id: { not: job.id } }] },
    orderBy: { createdAt: "desc" },
    take: 300,
    select: {
      id: true, slug: true, title: true, company: true, logoUrl: true, location: true, salary: true,
      difficulty: true, workType: true, isRemote: true, skills: true, createdAt: true,
    },
  });
  const known = job.skills.flatMap((s) => s.split(/\s*[/,&]\s*/)).filter(Boolean);
  return others
    .map((other) => ({ job: other, shared: computeJobMatch({ jobSkills: other.skills, candidateSkills: known, signalScore: 0 }).matchedSkills }))
    .filter((o) => o.shared.length > 0)
    .sort((a, b) => b.shared.length - a.shared.length || Number(b.job.difficulty === job.difficulty) - Number(a.job.difficulty === job.difficulty))
    .slice(0, 3);
}

export default async function JobDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const [{ slug }, session] = await Promise.all([params, auth()]);
  const user = session?.user;
  await expireJobsIfNeeded();

  const job = await prisma.job.findUnique({
    where: { slug },
    include: { postedBy: { select: { name: true, image: true } }, _count: { select: { applications: true } } },
  });
  if (!job) notFound();

  // Owner, admins and job managers can preview roles that aren't live and see who applied.
  const access = await getJobAccess(job.id, user);
  const isLive = job.isActive && job.status === "live";
  if (!isLive && !access.canManageApplicants) notFound();
  if (isLive && !access.canManageApplicants) await countView(job.id);

  const isCandidate = user?.role === "candidate";
  const [application, savedJobs, applied, profile, applicants, similar] = await Promise.all([
    isCandidate
      ? prisma.application.findUnique({
          where: { userId_jobId: { userId: user.id, jobId: job.id } },
          select: { id: true, status: true, updatedAt: true, events: { where: { toStatus: { notIn: ["rejected"] } }, orderBy: { createdAt: "desc" }, take: 1, select: { toStatus: true } } },
        })
      : null,
    isCandidate ? prisma.savedJob.findMany({ where: { userId: user.id }, select: { jobId: true } }) : [],
    isCandidate ? prisma.application.findMany({ where: { userId: user.id }, select: { jobId: true, status: true } }) : [],
    isCandidate ? prisma.candidateProfile.findUnique({ where: { userId: user.id } }) : null,
    access.canManageApplicants
      ? prisma.application.findMany({
          where: { jobId: job.id },
          orderBy: { createdAt: "desc" },
          take: 5,
          select: { id: true, status: true, createdAt: true, user: { select: { name: true, image: true } } },
        })
      : [],
    similarRoles(job),
  ]);
  const completion = isCandidate ? calculateProfileCompletion({ ...profile, name: user.name, email: user.email }).score : 0;
  const signal = profile ? signalFromProfile(profile).score : 0;
  const match = profile ? matchProfileToJob(profile, job, signal) : null;
  const savedIds = new Set(savedJobs.map((s) => s.jobId));
  const statusByJob = new Map<string, ApplicationStatus>(applied.map((a) => [a.jobId, a.status]));
  const next = encodeURIComponent(`/jobs/${job.slug}`);

  let action: ReactNode;
  if (access.canManageApplicants) {
    action = <Link href={`/hr/jobs/${job.id}`} className="btn btn-primary flex-1">View applicants</Link>;
  } else if (user && !isCandidate) {
    action = <p className="flex-1 px-3 text-sm text-[var(--muted)]">Hiring accounts can&apos;t apply to roles.</p>;
  } else if (isCandidate && !application && !user.email) {
    action = <Link href="/settings" className="btn btn-primary flex-1">Add email to apply</Link>;
  } else if (isCandidate && !application && completion < APPLY_MIN_COMPLETION) {
    action = <Link href={`/profile?next=${next}`} className="btn btn-primary flex-1">Complete profile to apply</Link>;
  } else {
    action = <ApplyButton jobId={job.id} isLoggedIn={!!user} jobTitle={job.title} companyName={job.company} className="flex-1" appliedLabel={application ? (application.status === "applied" ? "Applied" : application.status === "rejected" ? "Closed" : STAGE_LABEL[application.status]) : undefined} />;
  }
  const actions = (
    <>
      {action}
      {(!user || isCandidate) && <BookmarkButton jobId={job.id} initialSaved={savedIds.has(job.id)} isLoggedIn={!!user} className="h-11 w-11 border border-[var(--border-2)] bg-[var(--surface)]" />}
    </>
  );

  const tiles: { icon: typeof MapPin; label: string; value: string; tone: Tone }[] = [
    { icon: MapPin, label: "Location", value: jobPlace(job), tone: "mint" },
    { icon: Wallet, label: "Pay", value: job.salary || "Not given", tone: "sun" },
    { icon: BarChart2, label: "Level", value: difficultyLabel(job.difficulty), tone: "violet" },
    { icon: Clock3, label: "Type", value: workTypeLabel(job.workType), tone: "blue" },
  ];
  const applicantsCount = job._count.applications;

  return (
    <div className="page max-w-[72rem]">
      <Link href="/jobs" className="mb-4 inline-flex items-center gap-1.5 font-medium text-[var(--muted)] hover:text-[var(--text)]">
        <ArrowLeft className="h-4 w-4" /> Open roles
      </Link>

      {!isLive && (
        <p className="tone-sun mb-5 rounded-[22px] px-5 py-4">
          <strong className="font-bold">Only your team can see this.</strong> Status: {jobStatusLabel(job.status).toLowerCase()}.
        </p>
      )}

      <header className="relative isolate overflow-hidden rounded-[26px] text-white sm:rounded-[30px]">
        <Scene mood={companyMood(job.company)} className="-z-10" />
        <div className="relative flex min-h-[260px] flex-col justify-end p-5 sm:min-h-[290px] sm:p-8 lg:p-10">
          <Avatar square src={job.logoUrl} name={job.company} size={68} className="border-[3px] border-white" />
          <h1 className="display mt-4 max-w-[74%] text-[1.75rem] text-white [overflow-wrap:anywhere] sm:max-w-[62%] sm:text-[2.75rem]">{job.title}</h1>
          <div className="relative z-10 mt-4 flex max-w-[68%] flex-wrap gap-2 sm:max-w-[62%]">
            {isLive ? <Link href={companyPath(job.company)} className="btn btn-scene btn-sm max-w-full"><Building2 className="h-[18px] w-[18px]" /><span className="min-w-0 truncate">{job.company}</span></Link> : <p className="self-center text-lg font-semibold">{job.company}</p>}
            {isLive && <ShareButton title={`${job.title} at ${job.company}`} className="btn-scene-line btn-sm" />}
          </div>
          <Pip pose="code" className="absolute bottom-1 right-1 w-[112px] sm:bottom-2 sm:right-[5%] sm:w-[190px] lg:w-[208px]" />
        </div>
      </header>

      <dl className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map(({ icon: Icon, label, value, tone }) => (
          <div key={label} className={`tone-${tone} rounded-[22px] p-4`}>
            <dt className="flex items-center justify-between gap-2 text-sm font-semibold">{label}<Icon className="h-5 w-5" strokeWidth={2.2} /></dt>
            <dd className="tabular mt-2.5 text-[1.0625rem] font-bold leading-snug tracking-tight text-[var(--text)] [overflow-wrap:anywhere] sm:text-xl">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-[var(--muted)]">
        Posted {timeAgo(job.createdAt).replace(/^(Today|Yesterday)$/, (d) => d.toLowerCase())}
        {job.expiresAt && `, closes ${formatDate(job.expiresAt)}`}
        {applicantsCount > 0 && `. ${applicantsCount.toLocaleString("en-IN")} ${applicantsCount === 1 ? "person has" : "people have"} applied`}.
      </p>

      {application && (
        <section className="panel mt-5 p-5 sm:p-6">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="section-title">Your application</h2>
            <Link href={`/applications#app-${application.id}`} className="link inline-flex items-center gap-1">Open <ChevronRight className="h-4 w-4" /></Link>
          </div>
          <StageTrack status={application.status} reached={application.events[0]?.toStatus} className="mt-5" />
        </section>
      )}

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        {/* On phones the match comes before the long description. */}
        <aside className="min-w-0 space-y-5 lg:sticky lg:top-[calc(var(--topbar)+24px)] lg:order-2">
          <div className="hidden items-center gap-2 lg:flex">{actions}</div>
          {match && <MatchPanel match={match} />}
          {!user && (
            <section className="tone-violet flex items-center gap-2 overflow-hidden rounded-[22px] pl-5">
              <div className="min-w-0 flex-1 py-5">
                <h2 className="section-title">Would you be a match?</h2>
                <p className="mt-1 text-[var(--text-2)]">Sign in to compare your skills and GitHub Signal with this role.</p>
                <Link href={`/login?next=${next}`} className="link mt-2 inline-block font-bold">Check my match</Link>
              </div>
              <Pip pose="search" shadow={false} className="w-[108px] self-end" />
            </section>
          )}
          {access.canManageApplicants && (
            <section className="panel p-5">
              <h2 className="section-title">Latest applicants</h2>
              {applicants.length === 0 ? (
                <p className="mt-2 text-[var(--muted)]">No one has applied yet.</p>
              ) : (
                <ul className="mt-2">
                  {applicants.map((a) => (
                    <li key={a.id} className="flex items-center gap-3 py-2">
                      <Avatar src={a.user.image} name={a.user.name} size={38} />
                      <span className="min-w-0 flex-1 truncate font-semibold">{a.user.name ?? "Unnamed"}</span>
                      <span className={`text-sm font-bold ${statusColor(a.status)}`}>{STAGE_LABEL[a.status]}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </aside>

        <div className="min-w-0 space-y-6">
          <section className="panel p-5 sm:p-8">
            <h2 className="display text-2xl">About the role</h2>
            <div className="prose-crew mt-3"><ReactMarkdown>{job.description}</ReactMarkdown></div>
          </section>

          {job.requirements.length > 0 && (
            <section className="panel p-5 sm:p-8">
              <h2 className="display text-2xl">What they need</h2>
              <ul className="mt-4 space-y-3">
                {job.requirements.map((r, i) => (
                  <li key={i} className="flex gap-3 text-[1.0625rem] text-[var(--text-2)]">
                    <span aria-hidden className="tone-mint mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-lg"><Check className="h-4 w-4" strokeWidth={3} /></span>
                    <span className="min-w-0 [overflow-wrap:anywhere]">{r}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {!match && job.skills.length > 0 && (
            <section className="panel p-5 sm:p-8">
              <h2 className="display text-2xl">Skills</h2>
              <ul className="mt-4 flex flex-wrap gap-2">{job.skills.map((s) => <li key={s} className="tag tone-blue px-3 py-1.5 text-[0.9375rem]">{s}</li>)}</ul>
            </section>
          )}

          <section className="panel flex flex-wrap items-center gap-4 p-5">
            <Avatar src={job.postedBy.image} name={job.postedBy.name ?? job.company} size={48} />
            <p className="min-w-0 flex-1"><span className="block text-sm text-[var(--muted)]">Posted by</span><span className="block truncate font-bold">{job.postedBy.name ?? job.company}</span></p>
            <HowItWorks topic="job" label="What happens after I apply?" />
          </section>
        </div>
      </div>

      {similar.length > 0 && (
        <section className="mt-10">
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <h2 className="section-title">Similar roles</h2>
            <Link href="/jobs" className="link">All roles</Link>
          </div>
          <div className="job-grid">
            {similar.map(({ job: other, shared }) => (
              <JobCard
                key={other.id} job={other} note={`Also asks for ${shared.slice(0, 2).join(" and ")}`} match={profile ? matchProfileToJob(profile, other, signal) : undefined}
                applicationStatus={statusByJob.get(other.id)} isSaved={savedIds.has(other.id)} isLoggedIn={!!user} canSave={!user || isCandidate}
              />
            ))}
          </div>
        </section>
      )}

      {/* Phones: the action stays in reach, just above the bottom bar. */}
      <div className="sticky bottom-[calc(var(--tabbar)+4px)] z-30 mt-8 lg:hidden">
        <div className="glass-bar flex items-center gap-2 rounded-full p-1.5">{actions}</div>
      </div>
    </div>
  );
}

function MatchPanel({ match }: { match: JobMatch }) {
  const parts: { label: string; weight: number; value: number | null; color: string }[] = [
    { label: "Skills", weight: MATCH_WEIGHTS.skills, value: match.skillFit, color: "var(--mint)" },
    { label: "Signal", weight: MATCH_WEIGHTS.signal, value: match.signal, color: "var(--blue)" },
    { label: "Level", weight: MATCH_WEIGHTS.experience, value: match.experienceFit, color: "var(--violet)" },
  ];
  const lists: { label: string; skills: string[]; cls: string }[] = [
    { label: "You have", skills: match.matchedSkills, cls: "tone-mint" },
    { label: "You know something close", skills: match.relatedSkills, cls: "tone-sun" },
    { label: "Not on your profile", skills: match.missingSkills, cls: "" },
  ];
  return (
    <section className="panel p-5">
      <div className="flex items-center gap-4">
        <Ring value={match.score} size={104} stroke={12} color={match.score >= 75 ? "var(--mint)" : "var(--blue)"} label={`Match ${match.score} of 100`}>
          <span className="figure text-[1.75rem]">{match.score}%</span>
        </Ring>
        <div className="min-w-0">
          <h2 className="text-xl font-bold tracking-tight">{matchLabel(match.score)}</h2>
          <p className="mt-0.5 text-sm text-[var(--muted)]">How your profile compares with this role. It never decides for the team.</p>
        </div>
      </div>
      <dl className="mt-5 space-y-3">
        {parts.map((p) => (
          <div key={p.label} className="grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-3 text-[0.9375rem]">
            <dt className="font-medium">{p.label}</dt>
            <dd aria-hidden className="h-3 overflow-hidden rounded-full bg-[var(--surface-3)]"><span className="block h-full rounded-full" style={{ width: `${p.value ?? 0}%`, background: p.color }} /></dd>
            <dd className="tabular min-w-[2.25rem] text-right font-semibold">{p.value ?? (p.label === "Level" ? <Link href="/profile?edit=1" className="link">Add yours</Link> : "None listed")}</dd>
          </div>
        ))}
      </dl>
      {lists.map(({ label, skills, cls }) => skills.length > 0 && (
        <div key={label} className="mt-5">
          <h3 className="text-sm font-semibold">{label}</h3>
          <ul className="mt-2 flex flex-wrap gap-1.5">{skills.map((s) => <li key={s} className={`tag ${cls}`}>{s}</li>)}</ul>
        </div>
      ))}
    </section>
  );
}
