import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { MotionDiv } from "@/components/dashboard/motion-wrapper";
import { Bookmark, MapPin, DollarSign, Clock, Building2, Briefcase, ExternalLink, Trash2 } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Saved Jobs | Crew" };

export default async function SavedJobsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  if (session.user.role === "admin" || session.user.role === "hr") {
    redirect("/hr/dashboard");
  }

  // Mock data to match the premium UI requested, as Prisma doesn't have a SavedJob model yet.
  const savedJobs = [
    {
      id: "1",
      title: "Senior Frontend Engineer",
      company: "Vercel",
      logo: "https://logo.clearbit.com/vercel.com",
      location: "San Francisco, CA (Remote)",
      salary: "$160k - $210k",
      type: "Full-time",
      savedAt: "2 days ago",
      tags: ["React", "Next.js", "TypeScript"],
      isHot: true,
    },
    {
      id: "2",
      title: "Full Stack Developer",
      company: "Linear",
      logo: "https://logo.clearbit.com/linear.app",
      location: "Remote (US & EU)",
      salary: "$140k - $180k",
      type: "Full-time",
      savedAt: "5 days ago",
      tags: ["TypeScript", "Node.js", "GraphQL"],
      isHot: false,
    },
    {
      id: "3",
      title: "React Native Engineer",
      company: "Raycast",
      logo: "https://logo.clearbit.com/raycast.com",
      location: "London, UK (Hybrid)",
      salary: "£90k - £130k",
      type: "Full-time",
      savedAt: "1 week ago",
      tags: ["React Native", "Swift", "C++"],
      isHot: false,
    }
  ];

  return (
    <div className="space-y-8 pb-12 max-w-[1200px] mx-auto">
      {/* Header */}
      <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-500">
              <Bookmark className="w-5 h-5" />
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-[var(--text)]">
              Saved Jobs
            </h1>
          </div>
          <p className="text-[15px] text-[var(--muted-2)] font-medium pl-13">
            Your curated list of roles you're interested in applying for.
          </p>
        </div>
        <div className="flex items-center gap-4">
          <p className="text-[13px] font-bold text-[var(--muted-2)] bg-[var(--surface-2)] px-4 py-2 rounded-xl border border-[var(--border)]">
            <span className="text-[var(--text)]">{savedJobs.length}</span> saved roles
          </p>
        </div>
      </MotionDiv>

      {/* Grid of Saved Jobs */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {savedJobs.map((job, index) => (
          <MotionDiv 
            key={job.id} 
            initial={{ opacity: 0, y: 10 }} 
            animate={{ opacity: 1, y: 0 }} 
            transition={{ delay: index * 0.1 }}
            className="panel p-6 flex flex-col group hover:border-blue-500/50 transition-all relative overflow-hidden"
          >
            {job.isHot && (
              <div className="absolute top-0 right-0 bg-orange-500 text-white text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-bl-xl z-10 shadow-sm">
                Hot Role
              </div>
            )}
            
            <div className="flex items-start gap-4 mb-4">
              <img 
                src={job.logo} 
                alt={`${job.company} logo`} 
                className="w-12 h-12 rounded-xl bg-white border border-[var(--border)] shadow-sm object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${job.company}&background=random`;
                }}
              />
              <div>
                <h3 className="text-[16px] font-bold text-[var(--text)] leading-tight group-hover:text-blue-500 transition-colors">
                  {job.title}
                </h3>
                <p className="text-[14px] font-medium text-[var(--muted-2)] mt-0.5">
                  {job.company}
                </p>
              </div>
            </div>

            <div className="space-y-2 mb-6">
              <div className="flex items-center gap-2 text-[13px] font-medium text-[var(--muted)]">
                <MapPin className="w-4 h-4 text-[var(--muted-2)]" /> {job.location}
              </div>
              <div className="flex items-center gap-2 text-[13px] font-medium text-[var(--muted)]">
                <DollarSign className="w-4 h-4 text-[var(--muted-2)]" /> {job.salary}
              </div>
              <div className="flex items-center gap-2 text-[13px] font-medium text-[var(--muted)]">
                <Briefcase className="w-4 h-4 text-[var(--muted-2)]" /> {job.type}
              </div>
              <div className="flex items-center gap-2 text-[13px] font-medium text-[var(--muted)]">
                <Clock className="w-4 h-4 text-[var(--muted-2)]" /> Saved {job.savedAt}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 mb-6">
              {job.tags.map(tag => (
                <span key={tag} className="px-2.5 py-1 bg-[var(--surface-2)] border border-[var(--border)] rounded-md text-[11px] font-bold text-[var(--text-2)]">
                  {tag}
                </span>
              ))}
            </div>

            <div className="mt-auto grid grid-cols-2 gap-3 pt-4 border-t border-[var(--border)]">
              <button className="btn btn-ghost h-10 text-[12px] font-bold rounded-xl flex items-center justify-center gap-2 border border-[var(--border)] hover:bg-[var(--surface-2)]">
                View Details <ExternalLink className="w-3.5 h-3.5" />
              </button>
              <button className="btn btn-primary h-10 text-[12px] font-bold rounded-xl shadow-lg shadow-blue-500/20">
                Apply Now
              </button>
            </div>
            
            <button className="absolute top-4 right-4 p-2 text-[var(--muted-2)] hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-colors opacity-0 group-hover:opacity-100 disabled:opacity-0" title="Unsave Job" aria-label="Unsave">
               {/* Just visual mock as requested */}
               <Trash2 className="w-4 h-4" />
            </button>
          </MotionDiv>
        ))}
      </div>
      
      {savedJobs.length === 0 && (
        <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="panel p-16 text-center border-dashed">
          <Bookmark className="w-12 h-12 text-[var(--muted)] mx-auto mb-4" />
          <h2 className="text-xl font-bold text-[var(--text)] mb-2">No saved jobs yet</h2>
          <p className="text-[14px] text-[var(--muted-2)] font-medium max-w-sm mx-auto mb-6">
            When you find roles you're interested in, save them to easily access them later when you're ready to apply.
          </p>
          <a href="/jobs" className="btn btn-primary h-11 px-6 rounded-xl text-[13px] font-bold">
            Browse Jobs
          </a>
        </MotionDiv>
      )}
    </div>
  );
}
