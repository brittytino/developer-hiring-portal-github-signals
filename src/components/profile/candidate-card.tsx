import { cn, formatNumber, experienceLevelLabel } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Star, GitBranch, Users, MapPin, Zap } from "lucide-react";
import Link from "next/link";

interface CandidateCardProps {
  candidate: {
    slug: string;
    name?: string | null;
    image?: string | null;
    profile?: {
      primaryRole?: string | null;
      experienceLevel?: string | null;
      topLanguages: string[];
      stars?: number | null;
      repoCount?: number | null;
      followers?: number | null;
      topRepo?: string | null;
      location?: string | null;
      availability?: string | null;
      reputationScore?: number | null;
      skills: unknown;
    } | null;
  };
  href?: string;
}

export function CandidateCard({ candidate, href }: CandidateCardProps) {
  const profile = candidate.profile;
  const skills = Array.isArray(profile?.skills) ? (profile.skills as string[]) : [];

  return (
    <Link href={href ?? `/dev/${candidate.slug}`} className="block group">
      <div className="relative panel p-6 transition-all duration-200 hover:border-[#2563EB]/40 hover:shadow-lg hover:shadow-blue-900/10 hover:-translate-y-0.5">
        <div className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-gradient-to-br from-[#2563EB]/5 to-transparent pointer-events-none" />

        <div className="relative">
          {/* Avatar + name */}
          <div className="flex items-center gap-3 mb-4">
            {candidate.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={candidate.image}
                alt={candidate.name ?? "avatar"}
                className="h-12 w-12 rounded-full ring-2 ring-[#2563EB]/30 flex-shrink-0"
              />
            ) : (
              <div className="h-12 w-12 rounded-full bg-gradient-to-br from-[#2563EB] to-[#818CF8] flex items-center justify-center text-white font-bold text-lg flex-shrink-0">
                {candidate.name?.[0]?.toUpperCase() ?? "?"}
              </div>
            )}
            <div className="min-w-0">
              <h3 className="font-bold group-hover:text-[#2563eb] transition-colors truncate" style={{ color: 'var(--text)' }}>
                {candidate.name ?? "Anonymous Dev"}
              </h3>
              <p className="text-sm truncate" style={{ color: 'var(--muted-2)' }}>
                {profile?.primaryRole ?? "Developer"}
                {profile?.experienceLevel && (
                  <span style={{ color: 'var(--muted)' }}>
                    {" "}
                    · {experienceLevelLabel(profile.experienceLevel)}
                  </span>
                )}
              </p>
            </div>
            {profile?.reputationScore && (
              <div className="ml-auto flex items-center gap-1 px-2 py-1 rounded-lg bg-[#2563EB]/10 border border-[#2563EB]/20">
                <Zap className="h-3 w-3 text-[#60A5FA]" />
                <span className="text-xs font-bold text-[#60A5FA]">
                  {Math.round(profile.reputationScore)}
                </span>
              </div>
            )}
          </div>

          {/* GitHub stats */}
          <div className="grid grid-cols-3 gap-2 mb-4">
            {[
              {
                icon: Star,
                val: profile?.stars ?? 0,
                label: "Stars",
                color: "text-yellow-400",
              },
              {
                icon: GitBranch,
                val: profile?.repoCount ?? 0,
                label: "Repos",
                color: "text-blue-400",
              },
              {
                icon: Users,
                val: profile?.followers ?? 0,
                label: "Followers",
                color: "text-purple-400",
              },
            ].map(({ icon: Icon, val, label, color }) => (
              <div
                key={label}
                className="flex flex-col items-center rounded-lg py-2 px-1"
                style={{ background: 'var(--surface-2)', border: '1px solid var(--border)' }}
              >
                <Icon className={cn("h-3.5 w-3.5 mb-1", color)} />
                <span className="text-sm font-bold" style={{ color: 'var(--text)' }}>
                  {formatNumber(val)}
                </span>
                <span className="text-xs" style={{ color: 'var(--muted)' }}>{label}</span>
              </div>
            ))}
          </div>

          {/* Top languages */}
          {profile?.topLanguages && profile.topLanguages.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-3">
              {profile.topLanguages.slice(0, 4).map((lang) => (
                <Badge key={lang} variant="secondary">
                  {lang}
                </Badge>
              ))}
            </div>
          )}

          {/* Skills */}
          {skills.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-3">
              {skills.slice(0, 3).map((s) => (
                <Badge key={s} variant="default">
                  {s}
                </Badge>
              ))}
              {skills.length > 3 && (
                <Badge variant="secondary">+{skills.length - 3}</Badge>
              )}
            </div>
          )}

          {/* Meta */}
          <div className="flex items-center justify-between text-xs" style={{ color: 'var(--muted)' }}>
            {profile?.location && (
              <span className="flex items-center gap-1">
                <MapPin className="h-3 w-3" /> {profile.location}
              </span>
            )}
            {profile?.topRepo && (
              <span className="truncate max-w-[120px] text-[#60A5FA] font-mono text-xs">
                ⭐ {profile.topRepo}
              </span>
            )}
            {profile?.availability && (
              <span className="text-green-400">{profile.availability}</span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
