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
      <div className="rounded-2xl bg-[#111827] border border-white/[0.06] overflow-hidden">
        <div className="h-24 bg-gradient-to-r from-[#2563EB]/40 via-[#4F46E5]/30 to-transparent" />
        <div className="px-6 pb-6 -mt-10 flex flex-col sm:flex-row sm:items-end gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={profile.user.image ?? `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.user.name ?? "U")}&background=2563EB&color=fff`}
            alt={profile.user.name ?? "Candidate"}
            width={80}
            height={80}
            className="rounded-2xl border-4 border-[#0B0F1A] ring-2 ring-[#2563EB]/30"
          />
          <div className="flex-1 mb-1">
            <h1 className="text-2xl font-bold text-white">{profile.user.name}</h1>
            <p className="text-gray-400 text-sm">{profile.primaryRole ?? "Developer"}</p>
            {profile.location && (
              <p className="text-gray-500 text-xs flex items-center gap-1 mt-0.5">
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
          <div className="rounded-xl bg-[#111827] border border-white/[0.06] p-5">
            <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wider mb-4">
              GitHub Signals
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
              {[
                { icon: Star, label: "Stars", value: profile.stars ?? 0 },
                { icon: GitBranch, label: "Repos", value: profile.repoCount ?? 0 },
                { icon: Users, label: "Followers", value: profile.followers ?? 0 },
                { icon: Award, label: "Reputation", value: Math.round(profile.reputationScore ?? 0) },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="rounded-lg bg-[#0B0F1A] p-3 text-center">
                  <Icon className="h-4 w-4 text-[#60A5FA] mx-auto mb-1" />
                  <p className="text-lg font-bold text-white">{value.toLocaleString()}</p>
                  <p className="text-xs text-gray-500">{label}</p>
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
            <div className="rounded-xl bg-[#111827] border border-white/[0.06] p-5">
              <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wider mb-4">Skills</h2>
              <div className="flex flex-wrap gap-2">
                {skills.map((s) => (
                  <Badge key={s} variant="secondary">{s}</Badge>
                ))}
              </div>
            </div>
          )}

          {/* Resume */}
          {profile.resumeUrl && (
            <div className="rounded-xl bg-[#111827] border border-white/[0.06] p-5">
              <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wider mb-3">Resume</h2>
              <a
                href={profile.resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2563EB]/15 text-[#60A5FA] border border-[#2563EB]/25 text-sm hover:bg-[#2563EB]/25 transition-colors"
              >
                <FileText className="h-4 w-4" />
                View Resume
              </a>
            </div>
          )}
        </div>

        {/* Right: Applications */}
        <div className="space-y-4">
          <div className="rounded-xl bg-[#111827] border border-white/[0.06] p-5">
            <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wider mb-4">
              Applications
            </h2>

            {applications.length === 0 ? (
              <p className="text-gray-600 text-sm">No applications to your jobs.</p>
            ) : (
              <div className="space-y-4">
                {applications.map((app) => (
                  <div key={app.id} className="space-y-2">
                    <div>
                      <p className="text-sm font-semibold text-white">{app.job.title}</p>
                      <span className={`text-xs ${difficultyColor(app.job.difficulty)}`}>
                        {app.job.difficulty}
                      </span>
                    </div>
                    <Badge variant={statusColor(app.status) as any}>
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
                        className="w-full rounded-lg bg-[#0B0F1A] border border-white/[0.08] px-2 py-1.5 text-xs text-gray-300 focus:outline-none focus:border-[#2563EB]/50"
                      >
                        {STATUS_OPTIONS.map((s) => (
                          <option key={s} value={s}>{labelStatus(s)}</option>
                        ))}
                      </select>
                    </form>
                    <p className="text-xs text-gray-600">
                      Applied {new Date(app.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Work Preferences */}
          <div className="rounded-xl bg-[#111827] border border-white/[0.06] p-5">
            <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wider mb-4">
              Preferences
            </h2>
            <dl className="space-y-2 text-sm">
              {profile.experienceLevel && (
                <div className="flex justify-between">
                  <dt className="text-gray-500">Experience</dt>
                  <dd className="text-gray-300">{profile.experienceLevel}</dd>
                </div>
              )}
              {profile.remotePreference && (
                <div className="flex justify-between">
                  <dt className="text-gray-500">Remote</dt>
                  <dd className="text-gray-300">{profile.remotePreference}</dd>
                </div>
              )}
              {profile.yearsExperience != null && (
                <div className="flex justify-between">
                  <dt className="text-gray-500">Years Exp.</dt>
                  <dd className="text-gray-300">{profile.yearsExperience}</dd>
                </div>
              )}
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}

