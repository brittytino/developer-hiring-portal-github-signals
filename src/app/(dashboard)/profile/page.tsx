import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import { SyncGitHubButton } from "@/components/profile/SyncGitHubButton";
import { ResumeViewerDialog } from "@/components/profile/ResumeViewerDialog";
import { MotionDiv } from "@/components/dashboard/motion-wrapper";
import { 
  Briefcase, CheckCircle2, Clock, XCircle, MapPin, Mail, Github, 
  Linkedin, Camera, Edit2, GraduationCap, Calendar, 
  User, Building2, Sparkles, FileText, Download, MoreVertical,
  CheckCircle, Circle
} from "lucide-react";
import type { Metadata } from "next";
import { calculateProfileCompletion } from "@/lib/profile";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";

export const metadata: Metadata = { title: "Profile | Crew" };

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  if (session.user.role === "admin" || session.user.role === "hr") {
    redirect("/hr/dashboard");
  }

  const profile = await prisma.candidateProfile.findUnique({
    where: { userId: session.user.id },
  });

  if (!profile) {
    redirect("/settings"); // Fallback if no profile
  }

  const applications = await prisma.application.findMany({
    where: { userId: session.user.id },
    include: { job: true },
    orderBy: { createdAt: 'desc' },
    take: 5
  });

  const allApps = await prisma.application.findMany({ where: { userId: session.user.id } });
  
  const stats = {
    total: allApps.length,
    shortlisted: allApps.filter(a => a.status === 'interview' || a.status === 'offer').length,
    inReview: allApps.filter(a => a.status === 'reviewing').length,
    rejected: allApps.filter(a => a.status === 'rejected').length
  };

  const { score: completionScore } = calculateProfileCompletion({
    ...profile,
    name: session.user.name ?? null,
    email: session.user.email ?? null,
  });

  const skills = Array.isArray(profile.skills)
    ? (profile.skills as string[])
    : [];

  return (
    <div className="w-full max-w-[1200px] mx-auto p-6 md:p-8 space-y-6">
      {/* Header Profile Card */}
      <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="panel p-0 overflow-hidden bg-white dark:bg-zinc-900 border border-[var(--border)] rounded-[1.5rem] relative shadow-sm">
        <div className="h-28 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 w-full" />
        <div className="p-8 pt-0 flex flex-col xl:flex-row gap-8 justify-between relative">
          <div className="flex flex-col md:flex-row gap-6 -mt-12 items-center md:items-end text-center md:text-left">
            <div className="relative shrink-0">
              {session.user.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={session.user.image} alt={session.user.name ?? ""} className="w-[120px] h-[120px] rounded-full object-cover border-4 border-white dark:border-zinc-900 shadow-sm bg-[var(--surface-2)]" />
              ) : (
                <div className="w-[120px] h-[120px] rounded-full border-4 border-white dark:border-zinc-900 shadow-sm bg-blue-500/10 flex items-center justify-center text-4xl font-bold text-blue-500">
                  {session.user.name?.[0] ?? "U"}
                </div>
              )}
              <div className="absolute bottom-2 right-2 w-8 h-8 bg-white dark:bg-zinc-800 rounded-full border border-[var(--border)] flex items-center justify-center shadow-sm cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-700 transition-colors">
                 <Camera className="w-4 h-4 text-[var(--muted-2)]" />
              </div>
            </div>
            
            <div className="pb-2">
              <div className="flex flex-col md:flex-row items-center gap-3 mb-1">
                <h1 className="text-[24px] font-bold text-[var(--text)] tracking-tight">{session.user.name}</h1>
                <Badge className="bg-blue-50 text-blue-600 border-blue-100 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20 text-[11px] font-bold px-2.5 py-0.5 rounded-md">
                  {profile.experienceLevel === 'junior' ? 'Junior' : profile.experienceLevel === 'mid' ? 'Mid-Level' : profile.experienceLevel === 'senior' ? 'Senior' : 'Developer'}
                </Badge>
              </div>
              <p className="text-[15px] font-medium text-[var(--text)] mb-3">{profile.primaryRole || 'Software Engineer'}</p>
              
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 text-[13px] font-medium text-[var(--muted-2)]">
                <span className="flex items-center gap-1.5"><MapPin className="w-4 h-4" /> {profile.location || 'Add location'}</span>
                {session.user.email && <span className="flex items-center gap-1.5"><Mail className="w-4 h-4" /> {session.user.email}</span>}
                {profile.githubUsername && <span className="flex items-center gap-1.5"><Github className="w-4 h-4" /> {profile.githubUsername}</span>}
                {profile.linkedinUrl && <span className="flex items-center gap-1.5"><Linkedin className="w-4 h-4" /> {profile.linkedinUrl.split('/').pop()}</span>}
              </div>
            </div>
          </div>
          
          <div className="flex flex-col items-center xl:items-end justify-between pt-4 xl:pt-6">
            <Link href="/settings" className="hidden xl:flex btn bg-white dark:bg-zinc-800 border border-[var(--border)] h-9 px-4 rounded-xl text-[12px] font-bold shadow-sm hover:bg-zinc-50 dark:hover:bg-zinc-700 transition-colors items-center gap-2">
              <Edit2 className="w-3.5 h-3.5" /> Edit Profile
            </Link>
            
            <div className="flex flex-wrap justify-center xl:justify-end items-center gap-4 sm:gap-6 mt-6 xl:mt-0 w-full xl:w-auto">
              {/* Stats */}
              <div className="flex items-center gap-3">
                 <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-500/10 flex items-center justify-center shrink-0"><Briefcase className="w-5 h-5 text-purple-600 dark:text-purple-400" /></div>
                 <div>
                   <p className="text-[18px] font-black leading-none">{stats.total}</p>
                   <p className="text-[11px] font-bold text-[var(--text)] mt-1">Applications</p>
                   <p className="text-[10px] font-medium text-[var(--muted-2)]">Total Applied</p>
                 </div>
              </div>
              <div className="w-px h-10 bg-[var(--border)] hidden sm:block" />
              <div className="flex items-center gap-3">
                 <div className="w-10 h-10 rounded-xl bg-green-50 dark:bg-green-500/10 flex items-center justify-center shrink-0"><CheckCircle2 className="w-5 h-5 text-green-600 dark:text-green-400" /></div>
                 <div>
                   <p className="text-[18px] font-black leading-none">{stats.shortlisted}</p>
                   <p className="text-[11px] font-bold text-[var(--text)] mt-1">Shortlisted</p>
                   <p className="text-[10px] font-medium text-[var(--muted-2)]">Moving Forward</p>
                 </div>
              </div>
              <div className="w-px h-10 bg-[var(--border)] hidden sm:block" />
              <div className="flex items-center gap-3">
                 <div className="w-10 h-10 rounded-xl bg-orange-50 dark:bg-orange-500/10 flex items-center justify-center shrink-0"><Clock className="w-5 h-5 text-orange-600 dark:text-orange-400" /></div>
                 <div>
                   <p className="text-[18px] font-black leading-none">{stats.inReview}</p>
                   <p className="text-[11px] font-bold text-[var(--text)] mt-1">In Review</p>
                   <p className="text-[10px] font-medium text-[var(--muted-2)]">Under Review</p>
                 </div>
              </div>
              <div className="w-px h-10 bg-[var(--border)] hidden sm:block" />
              <div className="flex items-center gap-3">
                 <div className="w-10 h-10 rounded-xl bg-red-50 dark:bg-red-500/10 flex items-center justify-center shrink-0"><XCircle className="w-5 h-5 text-red-600 dark:text-red-400" /></div>
                 <div>
                   <p className="text-[18px] font-black leading-none">{stats.rejected}</p>
                   <p className="text-[11px] font-bold text-[var(--text)] mt-1">Rejected</p>
                   <p className="text-[10px] font-medium text-[var(--muted-2)]">Not Selected</p>
                 </div>
              </div>
            </div>
          </div>
        </div>
      </MotionDiv>

      {/* Main 3 columns */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Col 1: About Me */}
        <div className="space-y-6">
          <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="panel p-6 bg-white dark:bg-zinc-900 border border-[var(--border)] rounded-[1.5rem] shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-[16px] font-bold text-[var(--text)]">About Me</h2>
              <Link href="/settings" className="text-[12px] font-bold text-blue-500 flex items-center gap-1 hover:text-blue-600 transition-colors"><Edit2 className="w-3.5 h-3.5" /> Edit</Link>
            </div>
            <p className="text-[13.5px] font-medium text-[var(--muted-2)] leading-relaxed mb-6">
              {profile.bio || `Passionate ${profile.primaryRole || 'Developer'} with a strong foundation in building scalable web applications. Experienced in modern development tools and solving complex problems to create real impact.`}
            </p>
            <div className="space-y-4 pt-6 border-t border-[var(--border)]">
              <div className="grid grid-cols-[130px_1fr] gap-2 items-start text-[13px]">
                 <span className="flex items-center gap-2 text-[var(--muted-2)] font-medium"><MapPin className="w-4 h-4" /> Location</span>
                 <span className="font-bold text-[var(--text)]">{profile.location || "-"}</span>
              </div>
              <div className="grid grid-cols-[130px_1fr] gap-2 items-start text-[13px]">
                 <span className="flex items-center gap-2 text-[var(--muted-2)] font-medium"><Building2 className="w-4 h-4" /> College</span>
                 <span className="font-bold text-[var(--text)]">-</span>
              </div>
              <div className="grid grid-cols-[130px_1fr] gap-2 items-start text-[13px]">
                 <span className="flex items-center gap-2 text-[var(--muted-2)] font-medium"><GraduationCap className="w-4 h-4" /> Degree</span>
                 <span className="font-bold text-[var(--text)]">-</span>
              </div>
              <div className="grid grid-cols-[130px_1fr] gap-2 items-start text-[13px]">
                 <span className="flex items-center gap-2 text-[var(--muted-2)] font-medium"><Calendar className="w-4 h-4" /> Graduation Year</span>
                 <span className="font-bold text-[var(--text)]">-</span>
              </div>
              <div className="grid grid-cols-[130px_1fr] gap-2 items-start text-[13px]">
                 <span className="flex items-center gap-2 text-[var(--muted-2)] font-medium"><Clock className="w-4 h-4" /> Availability</span>
                 <span className="font-bold text-green-600 bg-green-50 dark:bg-green-500/10 dark:text-green-400 px-2.5 py-0.5 rounded-full w-fit">
                   {profile.availability || "Available for Opportunities"}
                 </span>
              </div>
              <div className="grid grid-cols-[130px_1fr] gap-2 items-start text-[13px]">
                 <span className="flex items-center gap-2 text-[var(--muted-2)] font-medium"><Briefcase className="w-4 h-4" /> Preferred Roles</span>
                 <span className="font-bold text-[var(--text)]">{profile.primaryRole || "Software Engineer"}</span>
              </div>
              <div className="grid grid-cols-[130px_1fr] gap-2 items-start text-[13px]">
                 <span className="flex items-center gap-2 text-[var(--muted-2)] font-medium"><User className="w-4 h-4" /> Experience Level</span>
                 <span className="font-bold text-[var(--text)] capitalize">{profile.experienceLevel || "Fresher"}</span>
              </div>
            </div>
          </MotionDiv>
        </div>
        
        {/* Col 2: Skills & Activity */}
        <div className="space-y-6">
           <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="panel p-6 bg-white dark:bg-zinc-900 border border-[var(--border)] rounded-[1.5rem] shadow-sm">
             <div className="flex items-center justify-between mb-5">
                <h2 className="text-[16px] font-bold text-[var(--text)]">Skills</h2>
                <Link href="/settings" className="text-[12px] font-bold text-blue-500 flex items-center gap-1 hover:text-blue-600 transition-colors"><Edit2 className="w-3.5 h-3.5" /> Edit</Link>
             </div>
             
             {skills.length > 0 ? (
               <div className="flex flex-wrap gap-2.5">
                  {skills.slice(0, 10).map((s, idx) => (
                     <div key={s} className="flex items-center gap-2.5 px-3 py-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-2)]">
                        <span className="text-[12px] font-bold text-[var(--text)]">{s}</span>
                        <div className="flex gap-0.5">
                           <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                           <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                           <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                           <span className="w-1.5 h-1.5 rounded-full bg-[var(--border)]" />
                        </div>
                     </div>
                  ))}
               </div>
             ) : (
               <p className="text-[13px] font-medium text-[var(--muted-2)]">No skills added yet.</p>
             )}
             {skills.length > 10 && (
               <button className="text-[12px] font-bold text-blue-500 mt-5 flex items-center gap-1 hover:text-blue-600 transition-colors">View all skills →</button>
             )}
           </MotionDiv>
           
           <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="panel p-6 bg-white dark:bg-zinc-900 border border-[var(--border)] rounded-[1.5rem] shadow-sm">
             <div className="flex items-center justify-between mb-6">
                <h2 className="text-[16px] font-bold text-[var(--text)]">Recent Activity</h2>
                <Link href="/applications" className="text-[12px] font-bold text-blue-500 hover:text-blue-600 transition-colors">View all</Link>
             </div>
             <div className="space-y-6">
                {applications.length > 0 ? applications.map(app => (
                  <div key={app.id} className="flex gap-4">
                    <div className="w-8 h-8 rounded-full bg-green-50 dark:bg-green-500/10 flex items-center justify-center shrink-0 mt-0.5">
                      <CheckCircle2 className="w-4 h-4 text-green-500" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-[13.5px] font-bold text-[var(--text)] truncate">Application submitted</h4>
                        <span className="text-[11px] font-medium text-[var(--muted-2)] whitespace-nowrap">{formatDistanceToNow(new Date(app.createdAt), { addSuffix: true })}</span>
                      </div>
                      <p className="text-[12.5px] font-medium text-[var(--muted-2)] mt-1 truncate">
                        {app.job.title} at {app.job.company || "Company"}
                      </p>
                    </div>
                  </div>
                )) : (
                  <div className="flex gap-4">
                    <div className="w-8 h-8 rounded-full bg-purple-50 dark:bg-purple-500/10 flex items-center justify-center shrink-0 mt-0.5">
                      <Edit2 className="w-4 h-4 text-purple-500" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-[13.5px] font-bold text-[var(--text)] truncate">Profile updated</h4>
                        <span className="text-[11px] font-medium text-[var(--muted-2)] whitespace-nowrap">Just now</span>
                      </div>
                      <p className="text-[12.5px] font-medium text-[var(--muted-2)] mt-1 truncate">
                        Skills and preferences updated
                      </p>
                    </div>
                  </div>
                )}
             </div>
           </MotionDiv>
        </div>

        {/* Col 3: Completion & Preferences */}
        <div className="space-y-6">
           <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="panel p-6 bg-white dark:bg-zinc-900 border border-[var(--border)] rounded-[1.5rem] shadow-sm">
             <h2 className="text-[16px] font-bold text-[var(--text)] mb-6">Profile Completion</h2>
             <div className="flex items-center gap-6">
               {/* Circle Chart */}
               <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
                 <svg className="absolute inset-0 w-full h-full transform -rotate-90">
                   <circle cx="56" cy="56" r="48" fill="none" stroke="var(--border)" strokeWidth="12" />
                   <circle cx="56" cy="56" r="48" fill="none" stroke="#6366f1" strokeWidth="12" strokeDasharray={2 * Math.PI * 48} strokeDashoffset={2 * Math.PI * 48 * (1 - (completionScore / 100))} strokeLinecap="round" className="transition-all duration-1000" />
                 </svg>
                 <div className="text-center z-10">
                   <span className="block text-[24px] font-black leading-none text-[var(--text)]">{completionScore}%</span>
                   <span className="block text-[10px] font-bold text-[var(--muted-2)] uppercase tracking-wider mt-1">Completed</span>
                 </div>
               </div>
               
               {/* Checklist */}
               <div className="space-y-2.5 flex-1">
                 {[
                   { label: "Basic Information", done: !!profile.location },
                   { label: "About You", done: !!profile.bio },
                   { label: "Skills", done: skills.length > 0 },
                   { label: "Experience", done: !!profile.yearsExperience },
                   { label: "Resume", done: !!profile.resumeUrl }
                 ].map((item, i) => (
                   <div key={i} className="flex items-center gap-2">
                     {item.done ? <CheckCircle className="w-4 h-4 text-green-500 shrink-0" /> : <Circle className="w-4 h-4 text-[var(--border)] shrink-0" />}
                     <span className={`text-[12px] font-medium ${item.done ? 'text-[var(--text)]' : 'text-[var(--muted-2)]'}`}>{item.label}</span>
                   </div>
                 ))}
               </div>
             </div>
             
             <Link href="/settings" className="w-full mt-6 h-10 rounded-xl bg-purple-50 dark:bg-purple-500/10 text-purple-600 dark:text-purple-400 font-bold text-[13px] border border-purple-100 dark:border-purple-500/20 flex items-center justify-center gap-2 hover:bg-purple-100 dark:hover:bg-purple-500/20 transition-colors">
               <Sparkles className="w-4 h-4" /> Improve Profile →
             </Link>
           </MotionDiv>

           <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="panel p-6 bg-white dark:bg-zinc-900 border border-[var(--border)] rounded-[1.5rem] shadow-sm">
             <div className="flex items-center justify-between mb-4">
                <h2 className="text-[16px] font-bold text-[var(--text)]">Preferences</h2>
                <Link href="/settings" className="text-[12px] font-bold text-blue-500 hover:text-blue-600 transition-colors">Edit</Link>
             </div>
             <div className="space-y-4">
                <div className="flex gap-3 items-start">
                  <div className="w-8 h-8 rounded-full bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-center shrink-0 mt-0.5">
                    <Briefcase className="w-4 h-4 text-[var(--muted)]" />
                  </div>
                  <div>
                    <h4 className="text-[13px] font-bold text-[var(--text)]">Job Types</h4>
                    <p className="text-[12px] font-medium text-[var(--muted-2)] mt-0.5">Full-time, Internship</p>
                  </div>
                </div>
                <div className="flex gap-3 items-start">
                  <div className="w-8 h-8 rounded-full bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-center shrink-0 mt-0.5">
                    <MapPin className="w-4 h-4 text-[var(--muted)]" />
                  </div>
                  <div>
                    <h4 className="text-[13px] font-bold text-[var(--text)]">Preferred Locations</h4>
                    <p className="text-[12px] font-medium text-[var(--muted-2)] mt-0.5">{profile.remotePreference === 'remote' ? 'Remote Only' : profile.remotePreference === 'hybrid' ? 'Hybrid, Remote' : profile.remotePreference === 'onsite' ? 'On-site Only' : 'Remote, Bengaluru, Coimbatore'}</p>
                  </div>
                </div>
                <div className="flex gap-3 items-start">
                  <div className="w-8 h-8 rounded-full bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-center shrink-0 mt-0.5">
                    <FileText className="w-4 h-4 text-[var(--muted)]" />
                  </div>
                  <div>
                    <h4 className="text-[13px] font-bold text-[var(--text)]">Salary Expectation</h4>
                    <p className="text-[12px] font-medium text-[var(--muted-2)] mt-0.5">{profile.monthlySalary ? `$${profile.monthlySalary}/mo` : 'Not specified'}</p>
                  </div>
                </div>
                <div className="flex gap-3 items-start">
                  <div className="w-8 h-8 rounded-full bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-center shrink-0 mt-0.5">
                    <Clock className="w-4 h-4 text-[var(--muted)]" />
                  </div>
                  <div>
                    <h4 className="text-[13px] font-bold text-[var(--text)]">Notice Period</h4>
                    <p className="text-[12px] font-medium text-[var(--muted-2)] mt-0.5">{profile.availability || 'Immediately'}</p>
                  </div>
                </div>
             </div>
           </MotionDiv>

           <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} className="panel p-6 bg-white dark:bg-zinc-900 border border-[var(--border)] rounded-[1.5rem] shadow-sm">
             <div className="flex items-center justify-between mb-4">
                <h2 className="text-[16px] font-bold text-[var(--text)]">Resume</h2>
                <Link href="/settings" className="text-[12px] font-bold text-blue-500 hover:text-blue-600 transition-colors">Update</Link>
             </div>
             {profile.resumeUrl ? (
               <div className="flex items-center gap-3 p-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]">
                 <div className="w-10 h-10 rounded-lg bg-red-50 dark:bg-red-500/10 flex items-center justify-center shrink-0">
                   <FileText className="w-5 h-5 text-red-500" />
                 </div>
                 <div className="flex-1 min-w-0">
                   <h4 className="text-[13px] font-bold text-[var(--text)] truncate">{session.user.name?.split(' ')[0]}_Resume.pdf</h4>
                   <p className="text-[11px] font-medium text-[var(--muted-2)] truncate">PDF Document</p>
                 </div>
                 <ResumeViewerDialog
                   resumeUrl={profile.resumeUrl}
                   triggerLabel=""
                   triggerIcon={<Download className="w-4 h-4 text-[var(--muted)]" />}
                   buttonClassName="w-8 h-8 rounded-lg bg-white dark:bg-zinc-800 border border-[var(--border)] flex items-center justify-center hover:bg-zinc-50 dark:hover:bg-zinc-700 shadow-sm shrink-0 p-0"
                 />
               </div>
             ) : (
               <div className="text-center py-4 border-2 border-dashed border-[var(--border)] rounded-xl bg-[var(--surface-2)]">
                 <p className="text-[13px] font-medium text-[var(--muted-2)] mb-2">No resume uploaded</p>
                 <Link href="/settings" className="text-[12px] font-bold text-blue-500">Upload now</Link>
               </div>
             )}
           </MotionDiv>
        </div>
      </div>

      {/* Connected Accounts */}
      <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }} className="panel p-6 bg-white dark:bg-zinc-900 border border-[var(--border)] rounded-[1.5rem] shadow-sm">
         <h2 className="text-[16px] font-bold text-[var(--text)] mb-6">Connected Accounts</h2>
         <div className="space-y-3">
            <div className="flex items-center justify-between p-4 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]">
              <div className="flex items-center gap-4">
                <Github className="w-6 h-6 text-[var(--text)]" />
                <div>
                  <h4 className="text-[14px] font-bold text-[var(--text)]">GitHub</h4>
                  <p className="text-[13px] font-medium text-[var(--muted-2)]">{profile.githubUsername || 'Not connected'}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                {profile.githubUsername ? (
                  <Badge className="bg-green-50 text-green-600 border-green-100 dark:bg-green-500/10 dark:text-green-400 dark:border-green-500/20 text-[11px] font-bold px-2.5 py-0.5 rounded-md hover:bg-green-50">Connected</Badge>
                ) : (
                  <SyncGitHubButton />
                )}
                <button className="text-[var(--muted)] hover:text-[var(--text)]"><MoreVertical className="w-5 h-5" /></button>
              </div>
            </div>
            
            <div className="flex items-center justify-between p-4 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]">
              <div className="flex items-center gap-4">
                <Linkedin className="w-6 h-6 text-blue-600" />
                <div>
                  <h4 className="text-[14px] font-bold text-[var(--text)]">LinkedIn</h4>
                  <p className="text-[13px] font-medium text-[var(--muted-2)]">{profile.linkedinUrl ? profile.linkedinUrl.split('/').pop() : 'Not connected'}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                {profile.linkedinUrl ? (
                  <Badge className="bg-green-50 text-green-600 border-green-100 dark:bg-green-500/10 dark:text-green-400 dark:border-green-500/20 text-[11px] font-bold px-2.5 py-0.5 rounded-md hover:bg-green-50">Connected</Badge>
                ) : (
                  <Link href="/settings" className="text-[12px] font-bold text-blue-500">Connect</Link>
                )}
                <button className="text-[var(--muted)] hover:text-[var(--text)]"><MoreVertical className="w-5 h-5" /></button>
              </div>
            </div>
         </div>
      </MotionDiv>
    </div>
  );
}
