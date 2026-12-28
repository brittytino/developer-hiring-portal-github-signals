import type { Metadata, ResolvingMetadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import { ArrowLeft } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { expireJobsIfNeeded } from "@/lib/jobs";
import { getJobAccess } from "@/lib/job-access";
import { STAGE_LABEL } from "@/lib/pipeline";
import { APPLY_MIN_COMPLETION, calculateProfileCompletion } from "@/lib/profile";
import { matchLabel, matchProfileToJob, type JobMatch } from "@/lib/scoring";
import { difficultyLabel, formatDate, jobStatusLabel, statusColor, timeAgo, workTypeLabel } from "@/lib/utils";
import { ApplyButton } from "@/components/apply-button";
import { HowItWorks } from "@/components/how-it-works";
import { BookmarkButton } from "@/components/job/bookmark-button";
import { jobPlace } from "@/components/job/job-card";
import { Avatar } from "@/components/ui/avatar";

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

  const isCandidate = user?.role === "candidate";
  const [application, savedJob, profile, applicants] = await Promise.all([
    isCandidate ? prisma.application.findUnique({ where: { userId_jobId: { userId: user.id, jobId: job.id } }, select: { status: true } }) : null,
    isCandidate ? prisma.savedJob.findUnique({ where: { userId_jobId: { userId: user.id, jobId: job.id } }, select: { id: true } }) : null,
    isCandidate ? prisma.candidateProfile.findUnique({ where: { userId: user.id } }) : null,
    access.canManageApplicants
      ? prisma.application.findMany({
          where: { jobId: job.id },
          orderBy: { createdAt: "desc" },
          take: 5,
          select: { id: true, status: true, createdAt: true, user: { select: { name: true, image: true } } },
        })
      : [],
  ]);
  const completion = isCandidate ? calculateProfileCompletion({ ...profile, name: user.name, email: user.email }).score : 0;
  const match = profile ? matchProfileToJob(profile, job) : null;

  let action: ReactNode;
  if (access.canManageApplicants) {
    action = <Link href={`/hr/jobs/${job.id}`} className="btn btn-primary flex-1">View applicants</Link>;
  } else if (user && !isCandidate) {
    action = <p className="flex-1 text-sm text-[var(--muted)]">Hiring accounts can&apos;t apply to roles.</p>;
  } else if (isCandidate && !application && !user.email) {
    action = <Link href="/settings" className="btn btn-primary flex-1">Add email to apply</Link>;
  } else if (isCandidate && !application && completion < APPLY_MIN_COMPLETION) {
    action = <Link href={`/profile?next=${encodeURIComponent(`/jobs/${job.slug}`)}`} className="btn btn-primary flex-1">Complete profile to apply</Link>;
  } else {
    action = <ApplyButton jobId={job.id} isLoggedIn={!!user} jobTitle={job.title} companyName={job.company} className="flex-1" appliedLabel={application ? (application.status === "applied" ? "Applied" : application.status === "rejected" ? "Closed" : STAGE_LABEL[application.status]) : undefined} />;
  }
  const actions = (
    <>
      {action}
      {(!user || isCandidate) && <BookmarkButton jobId={job.id} initialSaved={!!savedJob} isLoggedIn={!!user} className="h-11 w-11 border border-[var(--border-2)]" />}
    </>
  );

  return (
    <div className="page max-w-[68rem]">
      <Link href="/jobs" className="mb-5 inline-flex items-center gap-1.5 text-[var(--muted)] hover:text-[var(--text)]">
        <ArrowLeft className="h-4 w-4" /> Open roles
      </Link>

      {!isLive && (
        <p className="panel mb-6 px-5 py-4">
          <strong className="font-semibold">Only your team can see this.</strong> Status: {jobStatusLabel(job.status).toLowerCase()}.
        </p>
      )}

      <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0">
          <header>
            <Avatar square src={job.logoUrl} name={job.company} size={60} />
            <h1 className="mt-5 font-serif text-[2.375rem] font-normal leading-[1.06] tracking-tight sm:text-5xl">{job.title}</h1>
            <p className="mt-2 text-lg text-[var(--text-2)]">{job.company}</p>
          </header>

          {/* On phones the facts and match come before the long description. */}
          <div className="mt-6 lg:hidden"><Facts job={job} /></div>
          {match && <div className="mt-6 lg:hidden"><MatchPanel match={match} /></div>}

          <section className="mt-8">
            <h2 className="section-title mb-3">About the role</h2>
            <div className="prose-crew"><ReactMarkdown>{job.description}</ReactMarkdown></div>
          </section>

          {job.requirements.length > 0 && (
            <section className="mt-8">
              <h2 className="section-title mb-3">What they need</h2>
              <ul className="prose-crew list-disc space-y-1.5 pl-5">{job.requirements.map((r, i) => <li key={i}>{r}</li>)}</ul>
            </section>
          )}

          {job.skills.length > 0 && (
            <section className="mt-8">
              <h2 className="section-title mb-3">Skills</h2>
              <ul className="flex flex-wrap gap-1.5">{job.skills.map((s) => <li key={s} className="tag">{s}</li>)}</ul>
            </section>
          )}
        </div>

        <aside className="min-w-0 space-y-5">
          <div className="space-y-5 lg:sticky lg:top-[calc(var(--topbar)+24px)]">
            <div className="hidden items-center gap-2 lg:flex">{actions}</div>
            <div className="hidden lg:block"><Facts job={job} /></div>
            {match && <div className="hidden lg:block"><MatchPanel match={match} /></div>}
            {access.canManageApplicants ? (
              <section className="panel p-5">
                <h2 className="section-title">Latest applicants</h2>
                {applicants.length === 0 ? (
                  <p className="mt-2 text-[var(--muted)]">No one has applied yet.</p>
                ) : (
                  <ul className="divide-theme mt-2">
                    {applicants.map((a) => (
                      <li key={a.id} className="flex items-center gap-3 py-2.5">
                        <Avatar src={a.user.image} name={a.user.name} size={32} />
                        <span className="min-w-0 flex-1 truncate font-medium">{a.user.name ?? "Unnamed"}</span>
                        <span className={`text-sm ${statusColor(a.status)}`}>{STAGE_LABEL[a.status]}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ) : (
              <div className="flex items-center justify-between gap-3">
                <p className="text-[var(--muted)]">What happens after you apply?</p>
                <HowItWorks topic="job" label="See the steps" />
              </div>
            )}
            <div className="flex items-center gap-3 text-sm text-[var(--muted)]">
              <Avatar src={job.postedBy.image} name={job.postedBy.name ?? job.company} size={32} />
              Posted by {job.postedBy.name ?? job.company}
            </div>
          </div>
        </aside>
      </div>

      {/* Phones: the action stays in reach, just above the bottom bar. */}
      <div className="sticky bottom-[calc(var(--tabbar)+4px)] z-30 mt-8 lg:hidden">
        <div className="glass-bar flex items-center gap-2 rounded-full p-1.5">{actions}</div>
      </div>
    </div>
  );
}

function Facts({ job }: { job: { isRemote: boolean; location: string | null; workType: string; difficulty: string; salary: string | null; createdAt: Date; expiresAt: Date | null; _count: { applications: number } } }) {
  const facts: [string, string][] = [
    ["Location", jobPlace(job)],
    ["Type", workTypeLabel(job.workType)],
    ["Level", difficultyLabel(job.difficulty)],
    ["Pay", job.salary ?? "Not given"],
    ["Posted", timeAgo(job.createdAt)],
  ];
  if (job.expiresAt) facts.push(["Closes", formatDate(job.expiresAt)]);
  if (job._count.applications > 0) facts.push(["Applicants", String(job._count.applications)]);
  return (
    <dl className="facts panel px-5 py-1.5">
      {facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd className="tabular">{v}</dd></div>)}
    </dl>
  );
}

function MatchPanel({ match }: { match: JobMatch }) {
  const lists: [string, string[]][] = [["You have", match.matchedSkills], ["Close to", match.relatedSkills], ["Not on your profile", match.missingSkills]];
  return (
    <section className="panel p-5">
      <h2 className="section-title">{matchLabel(match.score)}</h2>
      <p className="mt-2 flex items-baseline gap-1.5"><span className="figure text-4xl">{match.score}</span><span className="text-[var(--muted)]">of 100</span></p>
      <dl className="facts mt-3">
        {match.skillFit !== null && <div><dt>Skills</dt><dd className="tabular">{match.skillFit}%</dd></div>}
        <div><dt>Signal</dt><dd className="tabular">{match.signal}</dd></div>
        <div><dt>Level</dt><dd>{match.experienceFit === null ? <Link href="/profile?edit=1" className="link">Add yours</Link> : match.experienceFit >= 80 ? "Fits" : match.experienceFit >= 50 ? "Slightly below" : "Below"}</dd></div>
      </dl>
      {lists.map(([label, skills]) => skills.length > 0 && (
        <p key={label} className="mt-3 text-sm"><span className="text-[var(--muted)]">{label}: </span>{skills.join(", ")}</p>
      ))}
    </section>
  );
}
