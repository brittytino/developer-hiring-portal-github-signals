import { Badge } from "@/components/ui/badge";
import { cn, difficultyColor, statusColor } from "@/lib/utils";
import { MapPin, Clock, Star, Users, Zap } from "lucide-react";
import Link from "next/link";

interface JobCardProps {
  job: {
    id: string;
    slug: string;
    title: string;
    company: string;
    location?: string | null;
    salary?: string | null;
    difficulty: string;
    workType: string;
    isRemote: boolean;
    skills: string[];
    createdAt: Date;
    _count?: { applications: number };
  };
  applied?: boolean;
  applicationStatus?: string;
}

const workTypeLabel: Record<string, string> = {
  full_time: "Full-time",
  contract: "Contract",
  freelance: "Freelance",
  open_source: "Open Source",
};

function timeAgo(date: Date): string {
  const diff = Date.now() - new Date(date).getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days}d ago`;
  if (days < 30) return `${Math.floor(days / 7)}w ago`;
  return `${Math.floor(days / 30)}mo ago`;
}

export function JobCard({ job, applied, applicationStatus }: JobCardProps) {
  const skills = Array.isArray(job.skills) ? job.skills : [];

  return (
    <Link href={`/jobs/${job.slug}`} className="block group">
      <div className="panel panel-hover relative p-5">
        {/* Glow on hover */}
        <div className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-gradient-to-br from-[#2563EB]/10 to-transparent pointer-events-none" />

        <div className="relative">
          {/* Header */}
          <div className="flex items-start justify-between gap-3 mb-4">
            <div className="flex-1 min-w-0">
              <h3 className="text-base font-bold group-hover:text-[#2563eb] transition-colors" style={{ color: 'var(--text)' }}>
                {job.title}
              </h3>
              <p className="mt-0.5 text-sm font-medium" style={{ color: 'var(--muted-2)' }}>
                {job.company}
              </p>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <span
                className={cn(
                  "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium border",
                  difficultyColor(job.difficulty)
                )}
              >
                <Zap className="h-3 w-3 mr-1" />
                {job.difficulty}
              </span>
            </div>
          </div>

          {/* Meta */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mb-4 text-xs" style={{ color: 'var(--muted)' }}>
            {job.location && (
              <span className="flex items-center gap-1">
                <MapPin className="h-3 w-3" /> {job.location}
              </span>
            )}
            {job.isRemote && (
              <span className="flex items-center gap-1 text-green-400">
                <span className="h-1.5 w-1.5 rounded-full bg-green-400 animate-pulse" />
                Remote
              </span>
            )}
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" /> {timeAgo(job.createdAt)}
            </span>
            {job._count && (
              <span className="flex items-center gap-1">
                <Users className="h-3 w-3" /> {job._count.applications}{" "}
                applicants
              </span>
            )}
          </div>

          {/* Skills */}
          <div className="flex flex-wrap gap-1.5 mb-4">
            {skills.slice(0, 5).map((skill) => (
              <Badge key={skill} variant="secondary">
                {skill}
              </Badge>
            ))}
            {skills.length > 5 && (
              <Badge variant="secondary">+{skills.length - 5}</Badge>
            )}
            {skills.length === 0 && (
              <Badge variant="secondary">Skills on request</Badge>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Badge variant="default">
                {workTypeLabel[job.workType] ?? job.workType}
              </Badge>
            </div>
            {job.salary && (
              <div className="flex items-center gap-1 text-sm font-semibold" style={{ color: 'var(--text)' }}>
                <Star className="h-3.5 w-3.5 text-yellow-400" />
                {job.salary}
              </div>
            )}
            {applied && applicationStatus && (
              <span
                className={cn(
                  "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
                  statusColor(applicationStatus)
                )}
              >
                {applicationStatus}
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
