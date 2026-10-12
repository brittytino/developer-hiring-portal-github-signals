import { cn, formatNumber, experienceLevelLabel } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Star, GitBranch, Users, MapPin, Zap } from "lucide-react";
import Link from "next/link";
import Image from "next/image";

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
  
  // GitHub Signal is already a 0–100 score.
  const reputationPercentage = Math.min(100, Math.max(0, Math.round(profile?.reputationScore ?? 0)));
  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (reputationPercentage / 100) * circumference;

  return (
    <Link href={href ?? `/dev/${candidate.slug}`} className="block group h-full">
      <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] p-5 shadow-sm hover:shadow-md hover:border-[#2563EB]/40 transition-all group relative flex flex-col justify-between h-full min-h-[220px]">
        {/* Top Info */}
        <div className="flex items-start justify-between mb-4 relative z-10">
          <div className="flex items-center gap-3">
             <div className="w-12 h-12 rounded-xl bg-blue-50 border border-[var(--border)] flex items-center justify-center text-[var(--text)] font-bold text-lg overflow-hidden flex-shrink-0">
               {candidate.image ? (
                 <Image src={candidate.image} alt={candidate.name ?? "avatar"} width={48} height={48} className="w-full h-full object-cover" unoptimized={false} />
               ) : (
                 <span>{candidate.name?.[0]?.toUpperCase()}</span>
               )}
             </div>
             <div>
               <h3 className="text-[15px] font-bold text-[var(--text)] group-hover:text-[#2563EB] transition-colors leading-snug line-clamp-1">
                 {candidate.name ?? "Anonymous Dev"}
               </h3>
               <p className="text-[13px] font-medium text-[var(--muted-2)] mt-0.5">
                 {profile?.primaryRole ?? "Developer"}
               </p>
             </div>
          </div>
          
          {/* Circular Progress for Reputation */}
          <div className="relative w-[44px] h-[44px] flex items-center justify-center shrink-0" title={`GitHub Signal ${reputationPercentage}/100`}>
            <svg className="absolute inset-0 w-full h-full transform -rotate-90">
              <circle cx="22" cy="22" r={radius} fill="none" stroke="var(--border)" strokeWidth="3" />
              <circle
                cx="22"
                cy="22"
                r={radius}
                fill="none"
                stroke={reputationPercentage >= 55 ? "#10b981" : reputationPercentage >= 35 ? "#3b82f6" : "#f59e0b"}
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-1000 ease-out"
              />
            </svg>
            <span className="text-[11px] font-black tabular-nums text-[var(--text)]">{reputationPercentage}</span>
          </div>
        </div>

        {/* Stats Row */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--muted)] mb-0.5">
              <Star className="w-3.5 h-3.5 text-yellow-500" /> Stars
            </div>
            <span className="text-[14px] font-black text-[var(--text)]">{formatNumber(profile?.stars ?? 0)}</span>
          </div>
          <div className="w-px h-8 bg-[var(--border)]" />
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--muted)] mb-0.5">
              <GitBranch className="w-3.5 h-3.5 text-[#2563EB]" /> Repos
            </div>
            <span className="text-[14px] font-black text-[var(--text)]">{formatNumber(profile?.repoCount ?? 0)}</span>
          </div>
          <div className="w-px h-8 bg-[var(--border)]" />
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--muted)] mb-0.5">
              <Users className="w-3.5 h-3.5 text-purple-500" /> Followers
            </div>
            <span className="text-[14px] font-black text-[var(--text)]">{formatNumber(profile?.followers ?? 0)}</span>
          </div>
        </div>

        {/* Skills */}
        {skills.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-4">
            {skills.slice(0, 3).map((s) => (
              <span key={s} className="px-2 py-1 rounded border border-[var(--border)] bg-[var(--surface-2)] text-[10px] font-bold text-[var(--text-2)]">
                {s}
              </span>
            ))}
            {skills.length > 3 && (
              <span className="px-2 py-1 rounded border border-[var(--border)] bg-[var(--surface-2)] text-[10px] font-bold text-[var(--muted)]">
                +{skills.length - 3}
              </span>
            )}
          </div>
        )}

        {/* Footer Meta */}
        <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--muted)] pt-3 border-t border-[var(--border)]">
          <div className="flex items-center gap-1 truncate max-w-[120px]">
            {profile?.location ? (
              <><MapPin className="w-3 h-3" /> <span className="truncate">{profile.location}</span></>
            ) : profile?.experienceLevel ? (
              <><Zap className="w-3 h-3 text-yellow-500" /> {experienceLevelLabel(profile.experienceLevel)}</>
            ) : null}
          </div>
          
          {profile?.availability ? (
            <span className="text-emerald-500">{profile.availability}</span>
          ) : (
            <span>Active</span>
          )}
        </div>
      </div>
    </Link>
  );
}
