import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect, notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { updateApplicationStatus } from "@/actions/hr-actions";
import { statusColor, difficultyColor } from "@/lib/utils";
import { Star, GitBranch, Users, MapPin, ExternalLink, Award, FileText } from "lucide-react";
import type { Metadata } from "next";
import type { ApplicationStatus } from "@prisma/client";

type Props = { params: Promise<{ slug: string }> };

const STATUS_OPTIONS: ApplicationStatus[] = [
  "applied",
  "reviewing",
  "interview",
  "offer",
  "rejected",
];

function labelStatus(s: ApplicationStatus) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const candidate = await prisma.candidateProfile.findFirst({
    where: { user: { slug } },
    include: { user: { select: { name: true } } },
  });
  return { title: candidate?.user.name ?? "Candidate" };
}

export default async function HRCandidatePage({ params }: Props) {
  const { slug } = await params;
  const session = await auth();
  if (!session?.user || (session.user.role !== "hr" && session.user.role !== "admin")) {
    redirect("/");
  }

  const profile = await prisma.candidateProfile.findFirst({
    where: { user: { slug } },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          image: true,
          email: true,
          createdAt: true,
        },
      },
    },
  });

  if (!profile) notFound();

  // Fetch applications for this candidate (on HR's jobs)
  const applications = await prisma.application.findMany({
    where: {
      userId: profile.user.id,
      job: { postedById: session.user.id },
    },
    include: {
      job: { select: { id: true, title: true, slug: true, difficulty: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const skills = Array.isArray(profile.skills) ? (profile.skills as string[]) : [];

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Hero */}
      <div className="rounded-2xl overflow-hidden panel">
        <div className="h-24 bg-gradient-to-r from-blue-600/40 via-indigo-600/30 to-transparent" />
        <div className="px-6 pb-6 -mt-10 flex flex-col sm:flex-row sm:items-end gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={profile.user.image ?? `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.user.name ?? "U")}&background=2563EB&color=fff`}
            alt={profile.user.name ?? "Candidate"}
            width={80}
            height={80}
            className="rounded-2xl border-4 ring-2 ring-blue-500/30"
            style={{ borderColor: 'var(--surface)' }}
          />
          <div className="flex-1 mb-1">
            <h1 className="text-2xl font-bold" style={{ color: 'var(--text)' }}>{profile.user.name}</h1>
            <p className="text-sm" style={{ color: 'var(--muted-2)' }}>{profile.primaryRole ?? "Developer"}</p>
            {profile.location && (
              <p className="text-xs flex items-center gap-1 mt-0.5" style={{ color: 'var(--muted)' }}>
                <MapPin className="h-3 w-3" />
                {profile.location}
              </p>
            )}
          </div>
          {profile.portfolioUrl && (
            <a
              href={profile.portfolioUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm text-[#60A5FA] hover:underline"
            >
              Portfolio <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: GitHub + Profile */}
        <div className="lg:col-span-2 space-y-6">
          {/* GitHub Signals */}
          <div className="panel p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wider mb-4" style={{ color: 'var(--muted-2)' }}>
              GitHub Signals
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
              {[
                { icon: Star, label: "Stars", value: profile.stars ?? 0 },
                { icon: GitBranch, label: "Repos", value: profile.repoCount ?? 0 },
                { icon: Users, label: "Followers", value: profile.followers ?? 0 },
                { icon: Award, label: "Reputation", value: Math.round(profile.reputationScore ?? 0) },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="rounded-lg p-3 text-center" style={{ background: 'var(--surface-2)' }}>
                  <Icon className="h-4 w-4 text-blue-500 mx-auto mb-1" />
                  <p className="text-lg font-bold" style={{ color: 'var(--text)' }}>{value.toLocaleString()}</p>
                  <p className="text-xs" style={{ color: 'var(--muted)' }}>{label}</p>
                </div>
              ))}
            </div>
            {profile.topLanguages && profile.topLanguages.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {profile.topLanguages.map((lang) => (
                  <Badge key={lang} variant="purple">{lang}</Badge>
                ))}
              </div>
            )}
          </div>

          {/* Skills */}
          {skills.length > 0 && (
            <div className="panel p-5">
              <h2 className="text-sm font-semibold uppercase tracking-wider mb-4" style={{ color: 'var(--muted-2)' }}>Skills</h2>
              <div className="flex flex-wrap gap-2">
                {skills.map((s) => (
                  <Badge key={s} variant="secondary">{s}</Badge>
                ))}
              </div>
            </div>
          )}

          {/* Resume */}
          {profile.resumeUrl && (
            <div className="panel p-5">
              <h2 className="text-sm font-semibold uppercase tracking-wider mb-3" style={{ color: 'var(--muted-2)' }}>Resume</h2>
              <a
                href={profile.resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm transition-colors"
                style={{
                  background: 'var(--blue-dim)',
                  color: 'var(--blue)',
                  border: '1px solid var(--blue-glow)'
                }}
              >
                <FileText className="h-4 w-4" />
                View Resume
              </a>
            </div>
          )}
        </div>

        {/* Right: Applications */}
        <div className="space-y-4">
          <div className="panel p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wider mb-4" style={{ color: 'var(--muted-2)' }}>
              Applications
            </h2>

            {applications.length === 0 ? (
              <p className="text-sm" style={{ color: 'var(--muted)' }}>No applications to your jobs.</p>
            ) : (
              <div className="space-y-4">
                {applications.map((app) => (
                  <div key={app.id} className="space-y-2">
                    <div>
                      <p className="text-sm font-semibold" style={{ color: 'var(--text)' }}>{app.job.title}</p>
                      <span className={`text-xs ${difficultyColor(app.job.difficulty)}`}>
                        {app.job.difficulty}
                      </span>
                    </div>
                    <Badge className={statusColor(app.status)}>
                      {labelStatus(app.status)}
                    </Badge>

                    {/* Status changer */}
                    <form action={updateApplicationStatus}>
                      <input type="hidden" name="applicationId" value={app.id} />
                      <input type="hidden" name="jobId" value={app.job.id} />
                      <select
                        name="status"
                        defaultValue={app.status}
                        onChange={(e) => {
                          const form = e.currentTarget.form;
                          if (form) form.requestSubmit();
                        }}
                        className="field text-xs py-1.5"
                      >
                        {STATUS_OPTIONS.map((s) => (
                          <option key={s} value={s}>{labelStatus(s)}</option>
                        ))}
                      </select>
                    </form>
                    <p className="text-xs" style={{ color: 'var(--muted)' }}>
                      Applied {new Date(app.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Work Preferences */}
          <div className="panel p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wider mb-4" style={{ color: 'var(--muted-2)' }}>
              Preferences
            </h2>
            <dl className="space-y-2 text-sm">
              {profile.experienceLevel && (
                <div className="flex justify-between">
                  <dt style={{ color: 'var(--muted)' }}>Experience</dt>
                  <dd style={{ color: 'var(--text)' }}>{profile.experienceLevel}</dd>
                </div>
              )}
              {profile.remotePreference && (
                <div className="flex justify-between">
                  <dt style={{ color: 'var(--muted)' }}>Remote</dt>
                  <dd style={{ color: 'var(--text)' }}>{profile.remotePreference}</dd>
                </div>
              )}
              {profile.yearsExperience != null && (
                <div className="flex justify-between">
                  <dt style={{ color: 'var(--muted)' }}>Years Exp.</dt>
                  <dd style={{ color: 'var(--text)' }}>{profile.yearsExperience}</dd>
                </div>
              )}
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}

