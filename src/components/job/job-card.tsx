import { cn, statusColor } from "@/lib/utils";
import { Clock, Users, Zap, Bookmark, BarChart2, ArrowRight } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { BookmarkButton } from "./bookmark-button";

interface JobCardProps {
  job: {
    id: string;
    slug: string;
    title: string;
    company: string;
    logoUrl?: string | null;
    location?: string | null;
    salary?: string | null;
    difficulty: string;
    workType: string;
    isRemote: boolean;
    skills: string[];
    createdAt: Date;
    isFeatured?: boolean;
    _count?: { applications: number };
  };
  applied?: boolean;
  applicationStatus?: string;
  isSaved?: boolean;
}



function timeAgo(date: Date): string {
  const diff = Date.now() - new Date(date).getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days}d ago`;
  if (days < 30) return `${Math.floor(days / 7)}w ago`;
  return `${Math.floor(days / 30)}mo ago`;
}

// Generate a color based on company name
function getCompanyColor(company: string) {
  let hash = 0;
  for (let i = 0; i < company.length; i++) {
    hash = company.charCodeAt(i) + ((hash << 5) - hash);
  }
  const c = (hash & 0x00ffffff).toString(16).toUpperCase();
  return "#" + "00000".substring(0, 6 - c.length) + c;
}

export function JobCard({ job, applied, applicationStatus, isSaved = false }: JobCardProps) {
  const skills = Array.isArray(job.skills) ? job.skills : [];

  return (
    <div className="bg-[var(--surface)] rounded-2xl p-6 border border-[var(--border)] shadow-[var(--shadow-sm)] hover:shadow-[var(--shadow-lg)] hover:border-[var(--border-2)] transition-all duration-200 group relative">
      <Link href={`/jobs/${job.slug}`} className="absolute inset-0 z-0" aria-label={`View ${job.title}`} />
      
      <div className="flex flex-col sm:flex-row gap-6 relative z-10">
        
        {/* Left Icon (Company Placeholder) */}
        <div className="shrink-0 hidden sm:block">
          <div className="w-16 h-16 rounded-2xl bg-[#111827] flex items-center justify-center shadow-inner relative overflow-hidden">
            {job.logoUrl ? (
              <Image src={job.logoUrl} alt={`${job.company} logo`} width={64} height={64} className="w-full h-full object-cover relative z-10 bg-white" unoptimized={false} />
            ) : (
              <>
                <div className="absolute inset-0 opacity-20" style={{ backgroundColor: getCompanyColor(job.company) }} />
                <Zap className="w-8 h-8 text-white relative z-10 fill-white" />
              </>
            )}
          </div>
        </div>

        {/* Center Content */}
        <div className="flex-1 min-w-0 flex flex-col justify-between">
          <div>
            {job.isFeatured && (
              <div className="mb-2">
                <span className="inline-block px-2.5 py-1 text-[10px] font-bold tracking-wider uppercase text-blue-600 bg-blue-600/10 rounded-md">
                  Featured
                </span>
              </div>
            )}
            <h3 className="text-lg font-bold text-[var(--text)] leading-tight group-hover:text-[var(--blue)] transition-colors">
              {job.title}
            </h3>
            <div className="flex items-center gap-2 mt-1.5">
              <p className="text-sm font-semibold text-[var(--text-2)]">
                {job.company}
              </p>
              {job.salary && (
                <span className="text-sm text-[var(--muted)]">• {job.salary}</span>
              )}
            </div>

            {/* Metadata row */}
            <div className="flex items-center gap-4 mt-3 text-xs text-[var(--muted)] font-medium">
              {job.isRemote ? (
                <span className="flex items-center gap-1.5 text-emerald-600">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  Remote
                </span>
              ) : job.location ? (
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[var(--muted-2)]" />
                  {job.location}
                </span>
              ) : null}
              
              <span className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                {timeAgo(job.createdAt)}
              </span>

              {job._count !== undefined && (
                <span className="flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" />
                  {job._count.applications} applicant{job._count.applications !== 1 ? 's' : ''}
                </span>
              )}
            </div>
          </div>

          {/* Skills Row */}
          <div className="flex flex-wrap items-center gap-2 mt-5">
            {skills.slice(0, 5).map((skill) => (
              <span key={skill} className="px-3 py-1 rounded-full bg-[var(--surface-2)] border border-[var(--border)] text-xs font-medium text-[var(--text-2)]">
                {skill}
              </span>
            ))}
            {skills.length > 5 && (
              <span className="px-3 py-1 rounded-full bg-[var(--surface-2)] border border-[var(--border)] text-xs font-medium text-[var(--muted)]">
                +{skills.length - 5} more
              </span>
            )}
            {skills.length === 0 && (
              <span className="px-3 py-1 rounded-full bg-[var(--surface-2)] border border-[var(--border)] text-xs font-medium text-[var(--muted)]">
                Skills on request
              </span>
            )}
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex flex-col items-end justify-between shrink-0 mt-4 sm:mt-0">
          <div className="flex items-center gap-3">
            {/* Difficulty Badge */}
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-300 text-xs font-bold capitalize">
              <BarChart2 className="w-3.5 h-3.5" />
              {job.difficulty}
            </div>
            
            {/* Bookmark button */}
            <BookmarkButton jobId={job.id} initialSaved={isSaved} />
          </div>

          {/* View Details Link */}
          <Link 
            href={`/jobs/${job.slug}`}
            className="flex items-center gap-2 text-sm font-semibold text-[var(--text-2)] hover:text-blue-600 transition-colors z-20 relative mt-auto pt-6"
          >
            View details
            <ArrowRight className="w-4 h-4" />
          </Link>
          
          {/* Application Status (if applied) */}
          {applied && applicationStatus && (
            <div className="mt-2 text-right">
              <span className={cn("inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase", statusColor(applicationStatus))}>
                {applicationStatus}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
