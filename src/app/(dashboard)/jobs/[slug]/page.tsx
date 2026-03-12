import { prisma } from "@/lib/db";
import { auth } from "@/lib/auth";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import {
  MapPin,
  Clock,
  Users,
  Star,
  GitBranch,
  Zap,
  CheckCircle,
} from "lucide-react";
import { cn, difficultyColor } from "@/lib/utils";
import { applyToJob } from "@/actions/apply-job";
import type { Metadata } from "next";

export const revalidate = 60;

const workTypeLabel: Record<string, string> = {
  full_time: "Full-time",
  contract: "Contract",
  freelance: "Freelance",
  open_source: "Open Source",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const job = await prisma.job.findUnique({ where: { slug } });
  if (!job) return { title: "Job Not Found" };

  const title = `${job.title} at ${job.company}`;
  const description = `${job.difficulty} ${job.workType.replace("_", "-")} role at ${job.company}${job.location ? ` in ${job.location}` : ""}. ${job.skills.slice(0, 4).join(", ")} and more.`;
  const url = `https://crew.tinobritty.me/jobs/${slug}`;

  return {
    title,
    description,
    openGraph: {
      title: `${title} | Crew`,
      description,
      url,
      type: "article",
    },
    twitter: {
      card: "summary",
      title: `${title} | Crew`,
      description,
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

  const job = await prisma.job.findUnique({
    where: { slug },
    include: {
      postedBy: { select: { name: true, image: true } },
      _count: { select: { applications: true } },
    },
  });

  if (!job || !job.isActive) notFound();

  const existing = session?.user
    ? await prisma.application.findUnique({
        where: { userId_jobId: { userId: session.user.id, jobId: job.id } },
      })
    : null;

  const alreadyApplied = !!existing;

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Back */}
      <Link
        href="/jobs"
        className="inline-flex items-center gap-2 text-sm transition-colors hover:text-[var(--text)]"
        style={{ color: "var(--muted)" }}
      >
        ← Back to jobs
      </Link>

      {/* Hero card */}
      <div className="panel p-8 relative overflow-hidden">
        <div className="absolute -top-20 -right-20 h-64 w-64 rounded-full bg-blue-500/5 blur-3xl pointer-events-none" />

        <div className="relative">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 mb-6">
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
                  <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium bg-green-500/10 text-green-400 border border-green-500/20">
                    <span className="h-1.5 w-1.5 rounded-full bg-green-400 animate-pulse" />
                    Remote
                  </span>
                )}
                <Badge variant="default">
                  {workTypeLabel[job.workType] ?? job.workType}
                </Badge>
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold mb-1" style={{ color: 'var(--text)' }}>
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

            {/* Apply button */}
            <div className="flex-shrink-0">
              {alreadyApplied ? (
                <div className="flex items-center gap-2 px-6 py-3 rounded-xl bg-green-500/10 border border-green-500/20 text-green-600 dark:text-green-400 font-medium">
                  <CheckCircle className="h-5 w-5" />
                  Applied
                </div>
              ) : session?.user ? (
                <form action={applyToJob}>
                  <input type="hidden" name="jobId" value={job.id} />
                  <button
                    type="submit"
                    className="flex items-center gap-2 px-6 py-3 rounded-xl text-white font-semibold transition-all active:scale-[0.98]"
                    style={{ background: 'var(--blue)', boxShadow: 'var(--shadow-lg)' }}
                  >
                    <GitBranch className="h-4 w-4" />
                    Apply Now
                  </button>
                </form>
              ) : (
                <Link
                  href="/login"
                  className="flex items-center gap-2 px-6 py-3 rounded-xl text-white font-semibold transition-all"
                  style={{ background: 'var(--blue)' }}
                >
                  Sign in to Apply
                </Link>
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
              <p className="leading-relaxed whitespace-pre-wrap" style={{ color: 'var(--text-2)' }}>
                {job.description}
              </p>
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
        </div>
      </div>
    </div>
  );
}
