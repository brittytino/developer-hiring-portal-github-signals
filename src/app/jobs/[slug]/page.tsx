import { prisma } from "@/lib/db";
import { auth } from "@/lib/auth";
import { notFound } from "next/navigation";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import { Badge } from "@/components/ui/badge";
import {
  MapPin,
  Clock,
  Users,
  Star,
  Mail,
  User,
  Zap,
  CheckCircle,
} from "lucide-react";
import { cn, difficultyColor } from "@/lib/utils";
import { ApplyButton } from "@/components/apply-button";
import { BookmarkButton } from "@/components/job/bookmark-button";
import type { Metadata, ResolvingMetadata } from "next";
import { calculateProfileCompletion } from "@/lib/profile";
import { expireJobsIfNeeded } from "@/lib/jobs";
import { getJobAccess } from "@/lib/job-access";

export const revalidate = 60;

const workTypeLabel: Record<string, string> = {
  full_time: "Full-time",
  contract: "Contract",
  freelance: "Freelance",
  open_source: "Open Source",
};

function checkIsExpired(expiresAt: Date | null): boolean {
  if (!expiresAt) return false;
  return expiresAt.getTime() <= Date.now();
}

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
  const description = `${job.difficulty} ${job.workType.replace("_", "-")} role at ${job.company}${job.location ? ` in ${job.location}` : ""}. ${job.skills.slice(0, 4).join(", ")} and more.`;
  const url = `https://crew.tinobritty.me/jobs/${slug}`;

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

export default async function JobDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const session = await auth();

  await expireJobsIfNeeded();

  const job = await prisma.job.findUnique({
    where: { slug },
    include: {
      postedBy: { select: { name: true, image: true } },
      _count: { select: { applications: true } },
      applications: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          status: true,
          createdAt: true,
          user: {
            select: {
              name: true,
              email: true,
            },
          },
        },
      },
    },
  });

  if (!job) notFound();

  const existing = session?.user
    ? await prisma.application.findUnique({
        where: { userId_jobId: { userId: session.user.id, jobId: job.id } },
      })
    : null;

  const isSaved = session?.user
    ? !!(await prisma.savedJob.findUnique({
        where: { userId_jobId: { userId: session.user.id, jobId: job.id } },
      }))
    : false;

  const isOwner = session?.user?.id === job.postedById;
  const isHiringAccount =
    session?.user?.role === "hr" || session?.user?.role === "admin";
  // Owner, admins and assigned job managers can see applicants and preview non-live jobs.
  const access = await getJobAccess(job.id, session?.user);
  const canViewApplicants = access.canManageApplicants;

  const isExpired = checkIsExpired(job.expiresAt);
  const canPreview = access.canManageApplicants;

  const isPubliclyLive = job.isActive && job.status === "live" && !isExpired;

  const candidateProfile =
    session?.user?.role === "candidate"
      ? await prisma.candidateProfile.findUnique({
          where: { userId: session.user.id },
          select: {
            githubUsername: true,
            primaryRole: true,
            experienceLevel: true,
            location: true,
            bio: true,
            skills: true,
            resumeUrl: true,
            portfolioUrl: true,
            websiteUrl: true,
            linkedinUrl: true,
            availability: true,
            yearsExperience: true,
            repoCount: true,
            stars: true,
          },
        })
      : null;

  const { score: profileScore } = calculateProfileCompletion({
    ...candidateProfile,
    name: session?.user?.name ?? null,
    email: session?.user?.email ?? null,
  });
  const hasCompleteProfile = profileScore >= 80;
  const needsEmail = session?.user?.role === "candidate" && !session.user.email;

  if ((!job.isActive || job.status !== "live" || isExpired) && !canPreview) {
    notFound();
  }

  const alreadyApplied = !!existing;

  return (
    <div className="w-full max-w-[1400px] mx-auto px-6 md:px-10 lg:px-16 pt-24 sm:pt-28 pb-12 space-y-8 relative z-10">
      {canPreview && (!job.isActive || job.status !== "live" || isExpired) && (
        <div className="panel p-4 border" style={{ borderColor: "rgba(251, 191, 36, 0.4)", background: "rgba(251, 191, 36, 0.08)" }}>
          <p className="text-sm" style={{ color: "var(--text)" }}>
            This job is not publicly visible. Status: {job.status}{isExpired ? " (expired)" : ""}.
          </p>
        </div>
      )}
      {/* Back */}
      <Link
        href="/jobs"
        className="inline-flex items-center gap-2 text-sm transition-colors hover:text-[var(--text)]"
        style={{ color: "var(--muted)" }}
      >
        ← Back to jobs
      </Link>

      {/* Hero card */}
      <div className="panel p-8 relative overflow-hidden bg-gradient-to-r from-[var(--surface)] via-[var(--surface)] to-blue-500/5 dark:to-blue-500/10">
        <div className="absolute -top-20 -right-20 h-64 w-64 rounded-full bg-[var(--blue-glow)] blur-[100px] pointer-events-none z-0" />
        <div className="absolute top-0 right-0 w-[40%] h-full bg-gradient-to-l from-blue-500/5 dark:from-blue-500/10 to-transparent pointer-events-none z-0" />

        <div className="relative z-10">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 mb-6">
            <div className="flex gap-4 sm:gap-6">
              {job.logoUrl && (
                <div className="shrink-0 mt-1">
                  <img src={job.logoUrl} alt={`${job.company} logo`} className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover bg-white shadow-sm border border-[var(--border)]" />
                </div>
              )}
              <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span
                  className={cn(
                    "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium border",
                    difficultyColor(job.difficulty)
                  )}
                >
                  <Zap className="h-3 w-3 mr-1" />
                  {job.difficulty} level
                </span>
                {job.isRemote && (
                  <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium bg-[var(--success)]/10 text-[var(--success)] border border-[var(--success)]/20">
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--success)] animate-pulse" />
                    Remote
                  </span>
                )}
                <Badge variant="default">
                  {workTypeLabel[job.workType] ?? job.workType}
                </Badge>
              </div>

              <h1 className="text-3xl sm:text-4xl font-normal mb-1 font-serif tracking-tight" style={{ color: 'var(--text)', fontFamily: "'Instrument Serif', serif" }}>
                {job.title}
              </h1>
              <p className="text-lg font-medium" style={{ color: 'var(--muted-2)' }}>{job.company}</p>

              <div className="flex flex-wrap items-center gap-4 mt-3 text-sm" style={{ color: 'var(--muted)' }}>
                {job.location && (
                  <span className="flex items-center gap-1.5">
                    <MapPin className="h-4 w-4" /> {job.location}
                  </span>
                )}
                <span className="flex items-center gap-1.5">
                  <Users className="h-4 w-4" /> {job._count.applications}{" "}
                  applicants
                </span>
                <span className="flex items-center gap-1.5">
                  <Clock className="h-4 w-4" /> Posted{" "}
                  {new Date(job.createdAt).toLocaleDateString()}
                </span>
                {job.salary && (
                  <span className="flex items-center gap-1.5 font-medium" style={{ color: 'var(--yellow)' }}>
                    <Star className="h-4 w-4" /> {job.salary}
                  </span>
                )}
              </div>
            </div>
          </div>

            {/* Apply button & Bookmark */}
            <div className="flex-shrink-0 flex items-center gap-3">
              <div className="h-11">
                <BookmarkButton jobId={job.id} initialSaved={isSaved} />
              </div>
              {!isPubliclyLive ? (
                <div className="flex items-center gap-2 px-6 py-3 rounded-xl border font-medium" style={{ borderColor: 'var(--border)', color: 'var(--muted-2)', background: 'var(--surface-2)' }}>
                  Not live
                </div>
              ) : isOwner ? (
                <div className="flex items-center gap-2 px-6 py-3 rounded-xl border font-medium" style={{ borderColor: 'var(--blue-glow)', color: 'var(--blue)', background: 'var(--blue-dim)' }}>
                  You posted this job
                </div>
              ) : isHiringAccount ? (
                <div className="flex items-center gap-2 px-6 py-3 rounded-xl border font-medium" style={{ borderColor: 'var(--border)', color: 'var(--muted-2)', background: 'var(--surface-2)' }}>
                  Hiring accounts cannot apply
                </div>
              ) : needsEmail ? (
                <Link
                  href={`/profile?next=${encodeURIComponent(`/jobs/${job.slug}`)}`}
                  className="flex items-center gap-2 px-6 py-3 rounded-xl text-white font-semibold transition-all hover:opacity-90"
                  style={{ background: 'var(--blue)', boxShadow: 'var(--shadow-lg)' }}
                >
                  Add email to apply
                </Link>
              ) : session?.user?.role === "candidate" && !hasCompleteProfile ? (
                <Link
                  href={`/profile?next=${encodeURIComponent(`/jobs/${job.slug}`)}`}
                  className="flex items-center gap-2 px-6 py-3 rounded-xl text-white font-semibold transition-all hover:opacity-90"
                  style={{ background: 'var(--blue)', boxShadow: 'var(--shadow-lg)' }}
                >
                  Complete profile ({profileScore}%)
                </Link>
              ) : alreadyApplied ? (
                <div className="flex items-center gap-2 px-6 py-3 rounded-xl bg-[var(--success)]/10 border border-[var(--success)]/20 text-[var(--success)] font-medium">
                  <CheckCircle className="h-5 w-5" />
                  Applied
                </div>
              ) : (
                <ApplyButton
                  jobId={job.id}
                  isLoggedIn={!!session?.user}
                  jobTitle={job.title}
                  companyName={job.company}
                />
              )}
            </div>
          </div>

          {/* Skills */}
          <div className="flex flex-wrap gap-2">
            {job.skills.map((skill) => (
              <Badge key={skill} variant="secondary">
                {skill}
              </Badge>
            ))}
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Description */}
        <div className="lg:col-span-2 space-y-6">
          <div className="panel p-6">
            <h2 className="text-lg font-bold mb-4" style={{ color: 'var(--text)' }}>
              About this role
            </h2>
            <div className="prose prose-sm max-w-none theme-prose">
              <div className="leading-relaxed whitespace-pre-wrap text-[var(--text-2)] prose-headings:text-[var(--text)] prose-strong:text-[var(--text)] prose-a:text-blue-500 hover:prose-a:text-blue-600 prose-ul:list-disc prose-ul:ml-4 prose-ol:list-decimal prose-ol:ml-4 mb-8">
                <ReactMarkdown>{job.description}</ReactMarkdown>
              </div>
            </div>
          </div>

          {/* Requirements */}
          {job.requirements.length > 0 && (
            <div className="panel p-6">
              <h2 className="text-lg font-bold mb-4" style={{ color: 'var(--text)' }}>
                Requirements
              </h2>
              <ul className="space-y-2">
                {job.requirements.map((req, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm" style={{ color: 'var(--text-2)' }}>
                    <CheckCircle className="h-4 w-4 text-blue-500 flex-shrink-0 mt-0.5" />
                    {req}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Sidebar info */}
        <div className="space-y-4">
          <div className="panel p-5 space-y-4">
            <h3 className="font-bold text-sm" style={{ color: 'var(--text)' }}>Job Details</h3>
            {[
              { label: "Work Type", value: workTypeLabel[job.workType] ?? job.workType },
              { label: "Difficulty", value: job.difficulty },
              { label: "Remote", value: job.isRemote ? "Yes" : "No" },
              { label: "Location", value: job.location ?? "Remote" },
              { label: "Salary", value: job.salary ?? "Not disclosed" },
            ].map(({ label, value }) => (
              <div key={label} className="flex justify-between text-sm">
                <span style={{ color: 'var(--muted)' }}>{label}</span>
                <span className="font-medium" style={{ color: 'var(--text)' }}>{value}</span>
              </div>
            ))}
          </div>

          {/* Posted by */}
          <div className="panel p-5">
            <h3 className="font-bold text-sm mb-3" style={{ color: 'var(--text)' }}>Posted by</h3>
            <div className="flex items-center gap-3">
              {job.postedBy.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={job.postedBy.image}
                  alt={job.postedBy.name ?? ""}
                  className="h-8 w-8 rounded-full"
                />
              ) : (
                <div
                  className="h-8 w-8 rounded-full flex items-center justify-center text-white text-sm"
                  style={{ background: 'var(--blue)' }}
                >
                  {job.postedBy.name?.[0]}
                </div>
              )}
              <span className="text-sm" style={{ color: 'var(--text)' }}>{job.postedBy.name}</span>
            </div>
          </div>

          {canViewApplicants && (
            <div className="panel p-5">
              <h3 className="font-bold text-sm mb-3" style={{ color: 'var(--text)' }}>
                Applicants ({job.applications.length})
              </h3>
              {job.applications.length === 0 ? (
                <p className="text-sm" style={{ color: 'var(--muted)' }}>
                  No applications yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {job.applications.slice(0, 10).map((application) => (
                    <div key={application.id} className="rounded-lg border p-3" style={{ borderColor: 'var(--border)' }}>
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold" style={{ color: 'var(--text)' }}>
                          {application.user.name ?? "Unknown"}
                        </p>
                        <Badge className={cn("text-[10px]", application.status === "rejected" ? "bg-red-500/15 text-red-300 border-red-500/30" : application.status === "offer" ? "bg-green-500/15 text-green-300 border-green-500/30" : application.status === "interview" ? "bg-purple-500/15 text-purple-300 border-purple-500/30" : application.status === "reviewing" ? "bg-yellow-500/15 text-yellow-300 border-yellow-500/30" : "bg-blue-500/15 text-blue-300 border-blue-500/30")}>
                          {application.status}
                        </Badge>
                      </div>
                      <div className="mt-2 space-y-1 text-xs" style={{ color: 'var(--muted-2)' }}>
                        <p className="flex items-center gap-1.5">
                          <Mail className="h-3.5 w-3.5" />
                          {application.user.email ?? "No email"}
                        </p>
                        <p className="flex items-center gap-1.5">
                          <User className="h-3.5 w-3.5" />
                          Applied {new Date(application.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
