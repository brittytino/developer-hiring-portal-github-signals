import { prisma } from "@/lib/db";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { ResumeViewerDialog } from "@/components/profile/ResumeViewerDialog";
import { MotionDiv, MotionCard } from "@/components/dashboard/motion-wrapper";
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
  Briefcase,
  CheckCircle
} from "lucide-react";
import { cn, formatNumber, experienceLevelLabel } from "@/lib/utils";
import type { Metadata, ResolvingMetadata } from "next";

export const revalidate = 300;

export async function generateMetadata(
  {
    params,
  }: {
    params: Promise<{ slug: string }>;
  },
  parent: ResolvingMetadata
): Promise<Metadata> {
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

  const previousImages = (await parent).openGraph?.images || [];
  const images = user.image ? [{ url: user.image, width: 400, height: 400, alt: user.name ?? "Developer" }, ...previousImages] : previousImages;

  return {
    title,
    description,
    openGraph: {
      title: `${title} | Crew`,
      description,
      url,
      images,
      type: "profile",
    },
    twitter: {
      card: "summary",
      title: `${title} | Crew`,
      description,
      images: user.image ? [user.image, ...previousImages] : previousImages,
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
    Beginner: "text-blue-500 bg-blue-500/10 border-blue-500/20",
    Intermediate: "text-yellow-600 dark:text-yellow-400 bg-yellow-500/10 border-yellow-500/20",
    Advanced: "text-orange-500 bg-orange-500/10 border-orange-500/20",
    Expert: "text-red-500 bg-red-500/10 border-red-500/20",
  };

  return (
    <div className="max-w-[1200px] mx-auto space-y-6 pb-12">
      {/* Hero */}
      <MotionDiv 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative rounded-2xl overflow-hidden border border-[var(--border)] shadow-sm panel p-0"
      >
        {/* Banner gradient matching the new dashboard aesthetic */}
        <div className="h-40 bg-gradient-to-r from-blue-100 via-indigo-100/80 to-purple-100 dark:from-blue-900/40 dark:via-indigo-900/30 dark:to-purple-900/40" />

        {/* Profile info */}
        <div className="px-8 pb-8 pt-0 bg-[var(--surface)]">
          <div className="flex flex-col sm:flex-row items-start sm:items-end gap-6 -mt-16 relative z-10">
            {/* Avatar */}
            <div className="relative flex-shrink-0">
              <div className="w-32 h-32 rounded-2xl p-1.5 bg-[var(--surface)] shadow-lg">
                {user.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={user.image}
                    alt={user.name ?? "avatar"}
                    className="w-full h-full rounded-xl object-cover"
                  />
                ) : (
                  <div
                    className="w-full h-full rounded-xl flex items-center justify-center text-white font-black text-4xl"
                    style={{ background: 'linear-gradient(135deg, #3b82f6 0%, #818cf8 100%)' }}
                  >
                    {user.name?.[0]?.toUpperCase() ?? "H"}
                  </div>
                )}
              </div>
              {profile?.isOpenSource && (
                <div className="absolute -bottom-2 -right-2 h-9 w-9 rounded-xl flex items-center justify-center bg-blue-600 shadow-lg shadow-blue-500/30 text-white border-[3px] border-[var(--surface)]">
                  <Code2 className="h-4 w-4" />
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0 pt-4 sm:pt-0 pb-1">
              <div className="flex flex-wrap items-center gap-3 mb-2">
                <h1 className="text-3xl font-extrabold text-[var(--text)]">{user.name}</h1>
                {profile?.reputationScore && (
                  <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20">
                    <Zap className="h-4 w-4 text-indigo-500" />
                    <span className="text-[13px] font-black text-indigo-600 dark:text-indigo-400">
                      {Math.round(profile.reputationScore)} rep
                    </span>
                  </div>
                )}
              </div>
              
              <div className="flex flex-wrap items-center gap-2 mb-4">
                <span className="text-base font-bold text-[var(--text-2)]">{profile?.primaryRole ?? "Developer"}</span>
                {profile?.experienceLevel && (
                  <>
                    <span className="text-[var(--border)]">•</span>
                    <span className="inline-flex px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400 text-[11px] font-bold border border-blue-500/20">
                      {experienceLevelLabel(profile.experienceLevel)}
                    </span>
                  </>
                )}
                {profile?.yearsExperience && (
                  <>
                    <span className="text-[var(--border)]">•</span>
                    <span className="text-sm font-semibold text-[var(--muted-2)]">
                      {profile.yearsExperience} yrs exp
                    </span>
                  </>
                )}
              </div>
              
              <div className="flex flex-wrap items-center gap-4 text-[13px] font-medium text-[var(--muted-2)]">
                {profile?.location && (
                  <span className="flex items-center gap-1.5">
                    <MapPin className="h-4 w-4" /> {profile.location}
                  </span>
                )}
                {profile?.availability && (
                  <span className="flex items-center gap-1.5 text-green-600 dark:text-green-400 font-bold">
                    <CheckCircle className="h-4 w-4" /> {profile.availability}
                  </span>
                )}
              </div>
            </div>

            {/* Social links & Actions */}
            <div className="flex items-center gap-3 w-full sm:w-auto mt-4 sm:mt-0">
              <div className="flex items-center gap-2">
                {profile?.githubUsername && (
                  <a href={`https://github.com/${profile.githubUsername}`} target="_blank" rel="noopener noreferrer" className="h-10 w-10 rounded-xl flex items-center justify-center bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text-2)] hover:bg-[var(--surface-3)] transition-colors">
                    <Code2 className="h-4 w-4" />
                  </a>
                )}
                {profile?.linkedinUrl && (
                  <a href={profile.linkedinUrl} target="_blank" rel="noopener noreferrer" className="h-10 w-10 rounded-xl flex items-center justify-center bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text-2)] hover:bg-[var(--surface-3)] transition-colors">
                    <Linkedin className="h-4 w-4" />
                  </a>
                )}
                {profile?.twitterUrl && (
                  <a href={profile.twitterUrl} target="_blank" rel="noopener noreferrer" className="h-10 w-10 rounded-xl flex items-center justify-center bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text-2)] hover:bg-[var(--surface-3)] transition-colors">
                    <Twitter className="h-4 w-4" />
                  </a>
                )}
                {profile?.websiteUrl && (
                  <a href={profile.websiteUrl} target="_blank" rel="noopener noreferrer" className="h-10 w-10 rounded-xl flex items-center justify-center bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text-2)] hover:bg-[var(--surface-3)] transition-colors">
                    <Globe className="h-4 w-4" />
                  </a>
                )}
              </div>
              {profile?.resumeUrl && (
                <div className="border-l border-[var(--border)] pl-3">
                  <ResumeViewerDialog
                    resumeUrl={profile.resumeUrl}
                    triggerLabel="View Resume"
                    buttonClassName="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-lg shadow-blue-500/20 transition-all active:scale-95"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </MotionDiv>

      <div className="grid lg:grid-cols-12 gap-6">
        
        {/* Left column (col-span-4) */}
        <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="lg:col-span-4 space-y-6">
          
          {/* Bio (if any) */}
          {profile?.bio && (
            <MotionCard className="p-6">
              <h3 className="text-[15px] font-bold text-[var(--text)] mb-3">About</h3>
              <p className="text-[13px] leading-relaxed text-[var(--text-2)]">{profile.bio}</p>
            </MotionCard>
          )}

          {/* GitHub signals */}
          <MotionCard className="p-6">
            <h3 className="text-[15px] font-bold text-[var(--text)] mb-5 flex items-center gap-2">
              <Code2 className="h-4 w-4 text-blue-500" />
              GitHub Signals
            </h3>
            
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="flex items-center gap-3 p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)]">
                <div className="w-10 h-10 rounded-lg bg-yellow-500/10 flex items-center justify-center text-yellow-500"><Star className="w-5 h-5" /></div>
                <div>
                  <div className="text-[15px] font-black text-[var(--text)]">{formatNumber(profile?.stars ?? 0)}</div>
                  <div className="text-[10px] font-bold text-[var(--muted-2)]">Stars</div>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)]">
                <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-500"><GitBranch className="w-5 h-5" /></div>
                <div>
                  <div className="text-[15px] font-black text-[var(--text)]">{formatNumber(profile?.repoCount ?? 0)}</div>
                  <div className="text-[10px] font-bold text-[var(--muted-2)]">Repos</div>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] col-span-2">
                <div className="w-10 h-10 rounded-lg bg-purple-500/10 flex items-center justify-center text-purple-500"><Users className="w-5 h-5" /></div>
                <div>
                  <div className="text-[15px] font-black text-[var(--text)]">{formatNumber(profile?.followers ?? 0)}</div>
                  <div className="text-[10px] font-bold text-[var(--muted-2)]">Followers</div>
                </div>
              </div>
            </div>

            {profile?.topRepo && (
              <div className="flex items-center justify-between p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] mt-2">
                <div className="flex items-center gap-2 min-w-0">
                  <GitBranch className="h-4 w-4 text-[var(--muted-2)] flex-shrink-0" />
                  <span className="font-mono text-[11px] font-bold text-[var(--text)] truncate">{profile.topRepo}</span>
                </div>
                {profile.githubUsername && (
                  <a href={`https://github.com/${profile.githubUsername}/${profile.topRepo}`} target="_blank" rel="noopener noreferrer" className="flex-shrink-0">
                    <ExternalLink className="h-3 w-3 text-[var(--muted)] hover:text-blue-500" />
                  </a>
                )}
              </div>
            )}
          </MotionCard>

          {/* Languages */}
          {profile?.topLanguages && profile.topLanguages.length > 0 && (
            <MotionCard className="p-6">
              <h3 className="text-[15px] font-bold text-[var(--text)] mb-4">Top Languages</h3>
              <div className="flex flex-wrap gap-2">
                {profile.topLanguages.map((lang) => (
                  <span key={lang} className="px-3 py-1.5 rounded-lg text-[12px] font-bold bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text-2)]">
                    {lang}
                  </span>
                ))}
              </div>
            </MotionCard>
          )}

          {/* Work preferences */}
          {(profile?.remotePreference || profile?.hourlyRate || profile?.monthlySalary) && (
            <MotionCard className="p-6">
              <h3 className="text-[15px] font-bold text-[var(--text)] mb-4 flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-orange-500" /> Work Preferences
              </h3>
              <div className="space-y-3">
                {profile.remotePreference && (
                  <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
                    <span className="text-[13px] font-medium text-[var(--muted-2)]">Environment</span>
                    <span className="text-[13px] font-bold capitalize text-[var(--text)]">{profile.remotePreference}</span>
                  </div>
                )}
                {profile.hourlyRate && (
                  <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
                    <span className="text-[13px] font-medium text-[var(--muted-2)]">Hourly Rate</span>
                    <span className="text-[13px] font-bold text-[var(--text)]">${profile.hourlyRate}/hr</span>
                  </div>
                )}
                {profile.monthlySalary && (
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-medium text-[var(--muted-2)]">Monthly Salary</span>
                    <span className="text-[13px] font-bold text-[var(--text)]">${formatNumber(profile.monthlySalary)}</span>
                  </div>
                )}
              </div>
            </MotionCard>
          )}
        </MotionDiv>

        {/* Right column (col-span-8) */}
        <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="lg:col-span-8 space-y-6">
          
          {/* Skills */}
          {skills.length > 0 && (
            <MotionCard className="p-6">
              <h2 className="text-[16px] font-bold text-[var(--text)] mb-5">Skills & Proficiency</h2>
              <div className="flex flex-wrap gap-2.5">
                {skills.map((skill) => {
                  const level = skillProficiency[skill];
                  const colorClass = level ? proficiencyColor[level] : "text-[var(--text-2)] bg-[var(--surface-2)] border-[var(--border)]";
                  return (
                    <div
                      key={skill}
                      className={cn("inline-flex items-center gap-2 rounded-xl border px-3 py-2 transition-colors", colorClass)}
                    >
                      <span className="text-[13px] font-bold">{skill}</span>
                      {level && (
                        <>
                          <div className="w-1 h-1 rounded-full bg-current opacity-50" />
                          <span className="text-[10px] font-black uppercase tracking-wider opacity-80">
                            {level}
                          </span>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </MotionCard>
          )}

          {/* Contribution graph */}
          <MotionCard className="p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-[16px] font-bold text-[var(--text)]">Contribution Activity</h2>
              {profile?.githubUsername && (
                <a href={`https://github.com/${profile.githubUsername}`} target="_blank" rel="noopener noreferrer" className="text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1">
                  View full history <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
            
            {profile?.githubUsername ? (
              <div className="overflow-hidden rounded-xl bg-[var(--surface-2)] p-2 border border-[var(--border)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`https://ghchart.rshah.org/2563EB/${profile.githubUsername}`}
                  alt="GitHub contribution graph"
                  className="w-full h-auto"
                />
              </div>
            ) : (
              <div className="py-8 text-center bg-[var(--surface-2)] rounded-xl border border-[var(--border)] border-dashed">
                <Code2 className="w-8 h-8 text-[var(--muted)] mx-auto mb-2" />
                <p className="text-[13px] font-medium text-[var(--muted-2)]">GitHub account not connected.</p>
              </div>
            )}
          </MotionCard>

          {/* Portfolio */}
          {profile?.portfolioUrl && (
            <MotionCard className="p-6">
              <h2 className="text-[16px] font-bold text-[var(--text)] mb-4">Portfolio</h2>
              <a
                href={profile.portfolioUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center gap-3 p-4 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] hover:border-blue-500/50 transition-colors"
              >
                <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-500">
                  <Globe className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[14px] font-bold text-[var(--text)] truncate">{profile.portfolioUrl.replace(/^https?:\/\//, '')}</div>
                  <div className="text-[11px] font-medium text-[var(--muted-2)]">Personal website</div>
                </div>
                <ExternalLink className="w-4 h-4 text-[var(--muted)] group-hover:text-blue-500 transition-colors" />
              </a>
            </MotionCard>
          )}

        </MotionDiv>
      </div>
    </div>
  );
}
