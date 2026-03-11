import { prisma } from "@/lib/db";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import {
  Star,
  GitBranch,
  Users,
  MapPin,
  Globe,
  Linkedin,
  Twitter,
  FileText,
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
      <div className="relative rounded-2xl overflow-hidden">
        {/* Banner gradient */}
        <div className="h-36 bg-gradient-to-br from-[#2563EB]/30 via-[#111827] to-[#818CF8]/20" />

        {/* Profile info */}
        <div className="bg-[#111827] border border-white/[0.06] border-t-0 px-8 pb-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-end gap-4 -mt-12">
            {/* Avatar */}
            <div className="relative">
              {user.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.image}
                  alt={user.name ?? "avatar"}
                  className="h-24 w-24 rounded-2xl ring-4 ring-[#0B0F1A] border-2 border-[#2563EB]/40"
                />
              ) : (
                <div className="h-24 w-24 rounded-2xl ring-4 ring-[#0B0F1A] bg-gradient-to-br from-[#2563EB] to-[#818CF8] flex items-center justify-center text-white font-bold text-3xl">
                  {user.name?.[0]?.toUpperCase() ?? "?"}
                </div>
              )}
              {profile?.isOpenSource && (
                <div className="absolute -bottom-2 -right-2 h-7 w-7 rounded-full bg-[#2563EB] border-2 border-[#0B0F1A] flex items-center justify-center">
                  <Code2 className="h-3.5 w-3.5 text-white" />
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0 pt-4 sm:pt-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <h1 className="text-2xl font-bold text-white">{user.name}</h1>
                {profile?.reputationScore && (
                  <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#2563EB]/10 border border-[#2563EB]/20">
                    <Zap className="h-3 w-3 text-[#60A5FA]" />
                    <span className="text-xs font-bold text-[#60A5FA]">
                      {Math.round(profile.reputationScore)} rep
                    </span>
                  </div>
                )}
              </div>
              <p className="text-gray-400 font-medium">
                {profile?.primaryRole ?? "Developer"}
                {profile?.experienceLevel && (
                  <span className="text-gray-600">
                    {" "}
                    · {experienceLevelLabel(profile.experienceLevel)}
                  </span>
                )}
                {profile?.yearsExperience && (
                  <span className="text-gray-600">
                    {" "}
                    · {profile.yearsExperience} years exp
                  </span>
                )}
              </p>
              <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-gray-500">
                {profile?.location && (
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" /> {profile.location}
                  </span>
                )}
                {profile?.availability && (
                  <span className="text-green-400 font-medium">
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
                  className="h-9 w-9 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-gray-400 hover:text-white hover:border-white/20 transition-all"
                >
                  <Code2 className="h-4 w-4" />
                </a>
              )}
              {profile?.linkedinUrl && (
                <a
                  href={profile.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-9 w-9 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-gray-400 hover:text-blue-400 hover:border-blue-400/20 transition-all"
                >
                  <Linkedin className="h-4 w-4" />
                </a>
              )}
              {profile?.twitterUrl && (
                <a
                  href={profile.twitterUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-9 w-9 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-gray-400 hover:text-sky-400 hover:border-sky-400/20 transition-all"
                >
                  <Twitter className="h-4 w-4" />
                </a>
              )}
              {profile?.websiteUrl && (
                <a
                  href={profile.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-9 w-9 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-gray-400 hover:text-white hover:border-white/20 transition-all"
                >
                  <Globe className="h-4 w-4" />
                </a>
              )}
              {profile?.resumeUrl && (
                <a
                  href={profile.resumeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-[#2563EB]/10 border border-[#2563EB]/20 text-[#60A5FA] text-sm font-medium hover:bg-[#2563EB]/20 transition-all"
                >
                  <FileText className="h-3.5 w-3.5" />
                  Resume
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left column */}
        <div className="space-y-4">
          {/* GitHub stats */}
          <div className="rounded-xl bg-[#111827] border border-white/[0.06] p-5">
            <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
              <Code2 className="h-4 w-4 text-[#60A5FA]" />
              GitHub Signals
            </h3>
            <div className="grid grid-cols-3 gap-3">
              {[
                { icon: Star, val: profile?.stars ?? 0, label: "Stars", color: "text-yellow-400" },
                { icon: GitBranch, val: profile?.repoCount ?? 0, label: "Repos", color: "text-blue-400" },
                { icon: Users, val: profile?.followers ?? 0, label: "Followers", color: "text-purple-400" },
              ].map(({ icon: Icon, val, label, color }) => (
                <div key={label} className="flex flex-col items-center rounded-lg bg-white/[0.03] py-3 gap-1">
                  <Icon className={cn("h-4 w-4", color)} />
                  <span className="text-lg font-bold text-white">{formatNumber(val)}</span>
                  <span className="text-xs text-gray-500">{label}</span>
                </div>
              ))}
            </div>

            {profile?.topRepo && (
              <div className="mt-3 flex items-center gap-2 rounded-lg bg-white/[0.03] px-3 py-2">
                <GitBranch className="h-3.5 w-3.5 text-[#60A5FA]" />
                <span className="font-mono text-xs text-white truncate">{profile.topRepo}</span>
                <ExternalLink className="h-3 w-3 text-gray-600 ml-auto flex-shrink-0" />
              </div>
            )}
          </div>

          {/* Languages */}
          {profile?.topLanguages && profile.topLanguages.length > 0 && (
            <div className="rounded-xl bg-[#111827] border border-white/[0.06] p-5">
              <h3 className="text-sm font-bold text-white mb-3">Top Languages</h3>
              <div className="flex flex-wrap gap-1.5">
                {profile.topLanguages.map((lang) => (
                  <Badge key={lang} variant="secondary">{lang}</Badge>
                ))}
              </div>
            </div>
          )}

          {/* Work preferences */}
          {(profile?.remotePreference || profile?.hourlyRate || profile?.monthlySalary) && (
            <div className="rounded-xl bg-[#111827] border border-white/[0.06] p-5 space-y-3">
              <h3 className="text-sm font-bold text-white">Work Preferences</h3>
              {profile.remotePreference && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Remote</span>
                  <span className="text-white capitalize">{profile.remotePreference}</span>
                </div>
              )}
              {profile.hourlyRate && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Hourly Rate</span>
                  <span className="text-white">${profile.hourlyRate}/hr</span>
                </div>
              )}
              {profile.monthlySalary && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Monthly</span>
                  <span className="text-white">${formatNumber(profile.monthlySalary)}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Skills */}
          {skills.length > 0 && (
            <div className="rounded-xl bg-[#111827] border border-white/[0.06] p-6">
              <h2 className="text-base font-bold text-white mb-4">Skills & Proficiency</h2>
              <div className="flex flex-wrap gap-2">
                {skills.map((skill) => {
                  const level = skillProficiency[skill];
                  return (
                    <div
                      key={skill}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-white/[0.03] border border-white/[0.06] px-3 py-1.5"
                    >
                      <span className="text-sm text-white font-medium">{skill}</span>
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
          <div className="rounded-xl bg-[#111827] border border-white/[0.06] p-6">
            <h2 className="text-base font-bold text-white mb-4">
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
              <p className="text-gray-500 text-sm">No GitHub connected.</p>
            )}
          </div>

          {/* Portfolio */}
          {profile?.portfolioUrl && (
            <div className="rounded-xl bg-[#111827] border border-white/[0.06] p-6">
              <h2 className="text-base font-bold text-white mb-3">Portfolio</h2>
              <a
                href={profile.portfolioUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-[#60A5FA] hover:text-[#2563EB] transition-colors font-medium"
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
