import { prisma } from "@/lib/db";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { ResumeViewerDialog } from "@/components/profile/ResumeViewerDialog";
import {
  Star,
  GitBranch,
  Users,
  MapPin,
  Globe,
  Linkedin,
  Twitter,
  Zap,
  Code2,
  ExternalLink,
} from "lucide-react";
import { cn, formatNumber, experienceLevelLabel } from "@/lib/utils";
import type { Metadata } from "next";

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const user = await prisma.user.findUnique({
    where: { slug },
    include: { profile: { select: { primaryRole: true, stars: true, topLanguages: true, reputationScore: true } } },
  });
  if (!user) return { title: "Profile Not Found" };

  const role = user.profile?.primaryRole ?? "Developer";
  const stars = user.profile?.stars ?? 0;
  const langs = user.profile?.topLanguages?.slice(0, 3).join(", ") ?? "";
  const title = `${user.name} — ${role}`;
  const description = `${user.name} is a ${role} on Crew with ${stars.toLocaleString()} GitHub stars${langs ? `. Top languages: ${langs}` : ""}.`;
  const url = `https://crew.tinobritty.me/dev/${slug}`;

  return {
    title,
    description,
    openGraph: {
      title: `${title} | Crew`,
      description,
      url,
      images: user.image ? [{ url: user.image, width: 400, height: 400, alt: user.name ?? "Developer" }] : undefined,
      type: "profile",
    },
    twitter: {
      card: "summary",
      title: `${title} | Crew`,
      description,
      images: user.image ? [user.image] : undefined,
    },
    alternates: { canonical: url },
  };
}

export default async function CandidateProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const user = await prisma.user.findUnique({
    where: { slug },
    include: {
      profile: true,
      applications: {
        where: { status: "offer" },
        include: { job: { select: { title: true, company: true } } },
      },
    },
  });

  if (!user) notFound();

  const profile = user.profile;
  const skills = Array.isArray(profile?.skills)
    ? (profile.skills as string[])
    : [];
  const skillProficiency =
    typeof profile?.skillProficiency === "object" &&
    profile.skillProficiency !== null
      ? (profile.skillProficiency as Record<string, string>)
      : {};

  const proficiencyColor: Record<string, string> = {
    Beginner: "text-blue-400",
    Intermediate: "text-yellow-400",
    Advanced: "text-orange-400",
    Expert: "text-red-400",
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Hero */}
      <div className="relative rounded-2xl overflow-hidden panel p-0 border-0">
        {/* Banner gradient */}
        <div className="h-36 bg-gradient-to-br from-blue-500/20 via-[var(--surface)] to-indigo-500/20" />

        {/* Profile info */}
        <div className="px-8 pb-8 pt-0">
          <div className="flex flex-col sm:flex-row items-start sm:items-end gap-4 -mt-12">
            {/* Avatar */}
            <div className="relative">
              {user.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.image}
                  alt={user.name ?? "avatar"}
                  className="h-24 w-24 rounded-2xl ring-4"
                  style={{ borderColor: 'var(--blue)', backgroundColor: 'var(--surface)', "--tw-ring-color": "var(--surface)" } as React.CSSProperties}
                />
              ) : (
                <div
                  className="h-24 w-24 rounded-2xl ring-4 flex items-center justify-center text-white font-bold text-3xl"
                  style={{
                    background: 'linear-gradient(135deg, var(--blue) 0%, #818cf8 100%)',
                    boxShadow: '0 0 0 4px var(--surface)'
                  }}
                >
                  {user.name?.[0]?.toUpperCase() ?? "?"}
                </div>
              )}
              {profile?.isOpenSource && (
                <div
                  className="absolute -bottom-2 -right-2 h-7 w-7 rounded-full flex items-center justify-center"
                  style={{ background: 'var(--blue)', border: '2px solid var(--surface)' }}
                >
                  <Code2 className="h-3.5 w-3.5 text-white" />
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0 pt-4 sm:pt-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <h1 className="text-2xl font-bold" style={{ color: 'var(--text)' }}>{user.name}</h1>
                {profile?.reputationScore && (
                  <div className="flex items-center gap-1 px-2 py-0.5 rounded-full" style={{ background: 'var(--blue-dim)', border: '1px solid var(--blue-glow)' }}>
                    <Zap className="h-3 w-3" style={{ color: 'var(--blue-light)' }} />
                    <span className="text-xs font-bold" style={{ color: 'var(--blue-light)' }}>
                      {Math.round(profile.reputationScore)} rep
                    </span>
                  </div>
                )}
              </div>
              <p className="font-medium" style={{ color: 'var(--muted-2)' }}>
                {profile?.primaryRole ?? "Developer"}
                {profile?.experienceLevel && (
                  <span style={{ color: 'var(--muted)' }}>
                    {" "}
                    · {experienceLevelLabel(profile.experienceLevel)}
                  </span>
                )}
                {profile?.yearsExperience && (
                  <span style={{ color: 'var(--muted)' }}>
                    {" "}
                    · {profile.yearsExperience} years exp
                  </span>
                )}
              </p>
              <div className="flex flex-wrap items-center gap-3 mt-2 text-sm" style={{ color: 'var(--muted)' }}>
                {profile?.location && (
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" /> {profile.location}
                  </span>
                )}
                {profile?.availability && (
                  <span className="text-green-500 font-medium">
                    ✓ {profile.availability}
                  </span>
                )}
                {profile?.isOpenSource && (
                  <Badge variant="purple">Open Source Contributor</Badge>
                )}
              </div>
            </div>

            {/* Social links */}
            <div className="flex items-center gap-2">
              {profile?.githubUsername && (
                <a
                  href={`https://github.com/${profile.githubUsername}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-9 w-9 rounded-lg flex items-center justify-center transition-all bg-white/5 border border-white/10 hover:border-black/10 dark:hover:border-white/20"
                  style={{ color: 'var(--muted)', borderColor: 'var(--border)' }}
                >
                  <Code2 className="h-4 w-4" />
                </a>
              )}
              {profile?.linkedinUrl && (
                <a
                  href={profile.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-9 w-9 rounded-lg flex items-center justify-center transition-all bg-white/5 border border-white/10 hover:border-black/10 dark:hover:border-white/20"
                  style={{ color: 'var(--muted)', borderColor: 'var(--border)' }}
                >
                  <Linkedin className="h-4 w-4" />
                </a>
              )}
              {profile?.twitterUrl && (
                <a
                  href={profile.twitterUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-9 w-9 rounded-lg flex items-center justify-center transition-all bg-white/5 border border-white/10 hover:border-black/10 dark:hover:border-white/20"
                  style={{ color: 'var(--muted)', borderColor: 'var(--border)' }}
                >
                  <Twitter className="h-4 w-4" />
                </a>
              )}
              {profile?.websiteUrl && (
                <a
                  href={profile.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-9 w-9 rounded-lg flex items-center justify-center transition-all bg-white/5 border border-white/10 hover:border-black/10 dark:hover:border-white/20"
                  style={{ color: 'var(--muted)', borderColor: 'var(--border)' }}
                >
                  <Globe className="h-4 w-4" />
                </a>
              )}
              {profile?.resumeUrl && (
                <ResumeViewerDialog
                  resumeUrl={profile.resumeUrl}
                  triggerLabel="Resume"
                  buttonClassName="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-sm font-medium transition-all"
                  buttonStyle={{ background: 'var(--blue-dim)', color: 'var(--blue)', border: '1px solid var(--blue-glow)' }}
                />
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left column */}
        <div className="space-y-4">
          {/* GitHub signals */}
          <div className="rounded-xl p-5 panel">
            <h3 className="text-sm font-bold mb-4 flex items-center gap-2" style={{ color: 'var(--text)' }}>
              <Code2 className="h-4 w-4 text-blue-400" />
              GitHub Signals
            </h3>
            <div className="grid grid-cols-3 gap-3">
              {[
                { icon: Star, val: profile?.stars ?? 0, label: "Stars", color: "text-yellow-400" },
                { icon: GitBranch, val: profile?.repoCount ?? 0, label: "Repos", color: "text-blue-400" },
                { icon: Users, val: profile?.followers ?? 0, label: "Followers", color: "text-purple-400" },
              ].map(({ icon: Icon, val, label, color }) => (
                <div key={label} className="flex flex-col items-center rounded-lg py-3 gap-1" style={{ background: 'var(--surface-2)' }}>
                  <Icon className={cn("h-4 w-4", color)} />
                  <span className="text-lg font-bold" style={{ color: 'var(--text)' }}>{formatNumber(val)}</span>
                  <span className="text-xs" style={{ color: 'var(--muted)' }}>{label}</span>
                </div>
              ))}
            </div>

            {profile?.topRepo && (
              <div className="mt-3 flex items-center gap-2 rounded-lg px-3 py-2" style={{ background: 'var(--surface-2)' }}>
                <GitBranch className="h-3.5 w-3.5 text-blue-400" />
                <span className="font-mono text-xs truncate" style={{ color: 'var(--text)' }}>{profile.topRepo}</span>
                <ExternalLink className="h-3 w-3 ml-auto flex-shrink-0" style={{ color: 'var(--muted)' }} />
              </div>
            )}
          </div>

          {/* Languages */}
          {profile?.topLanguages && profile.topLanguages.length > 0 && (
            <div className="rounded-xl p-5 panel">
              <h3 className="text-sm font-bold mb-3" style={{ color: 'var(--text)' }}>Top Languages</h3>
              <div className="flex flex-wrap gap-1.5">
                {profile.topLanguages.map((lang) => (
                  <Badge key={lang} variant="secondary">{lang}</Badge>
                ))}
              </div>
            </div>
          )}

          {/* Work preferences */}
          {(profile?.remotePreference || profile?.hourlyRate || profile?.monthlySalary) && (
            <div className="rounded-xl p-5 space-y-3 panel">
              <h3 className="text-sm font-bold" style={{ color: 'var(--text)' }}>Work Preferences</h3>
              {profile.remotePreference && (
                <div className="flex justify-between text-sm">
                  <span className="" style={{ color: 'var(--muted)' }}>Remote</span>
                  <span className="capitalize" style={{ color: 'var(--text)' }}>{profile.remotePreference}</span>
                </div>
              )}
              {profile.hourlyRate && (
                <div className="flex justify-between text-sm">
                  <span className="" style={{ color: 'var(--muted)' }}>Hourly Rate</span>
                  <span className="" style={{ color: 'var(--text)' }}>${profile.hourlyRate}/hr</span>
                </div>
              )}
              {profile.monthlySalary && (
                <div className="flex justify-between text-sm">
                  <span className="" style={{ color: 'var(--muted)' }}>Monthly</span>
                  <span className="" style={{ color: 'var(--text)' }}>${formatNumber(profile.monthlySalary)}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Skills */}
          {skills.length > 0 && (
            <div className="rounded-xl p-6 panel">
              <h2 className="text-base font-bold mb-4" style={{ color: 'var(--text)' }}>Skills & Proficiency</h2>
              <div className="flex flex-wrap gap-2">
                {skills.map((skill) => {
                  const level = skillProficiency[skill];
                  return (
                    <div
                      key={skill}
                      className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5"
                      style={{ background: 'var(--surface-2)', borderColor: 'var(--border)' }}
                    >
                      <span className="text-sm font-medium" style={{ color: 'var(--text)' }}>{skill}</span>
                      {level && (
                        <span className={cn("text-xs font-medium", proficiencyColor[level] ?? "text-gray-400")}>
                          · {level}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Contribution graph */}
          <div className="rounded-xl p-6 panel">
            <h2 className="text-base font-bold mb-4" style={{ color: 'var(--text)' }}>
              Contribution Activity
            </h2>
            {profile?.githubUsername ? (
              <div className="overflow-hidden rounded-lg">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`https://ghchart.rshah.org/2563EB/${profile.githubUsername}`}
                  alt="GitHub contribution graph"
                  className="w-full opacity-90"
                />
              </div>
            ) : (
              <p className="text-sm" style={{ color: 'var(--muted)' }}>No GitHub connected.</p>
            )}
          </div>

          {/* Portfolio */}
          {profile?.portfolioUrl && (
            <div className="rounded-xl p-6 panel">
              <h2 className="text-base font-bold mb-3" style={{ color: 'var(--text)' }}>Portfolio</h2>
              <a
                href={profile.portfolioUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 font-medium transition-colors"
                style={{ color: 'var(--blue)' }}
              >
                <Globe className="h-4 w-4" />
                {profile.portfolioUrl}
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
