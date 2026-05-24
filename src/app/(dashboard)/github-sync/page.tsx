import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import { SyncGitHubButton } from "@/components/profile/SyncGitHubButton";
import { MotionDiv } from "@/components/dashboard/motion-wrapper";
import { Github, Star, GitBranch, Users, ExternalLink, Calendar, Code2, Rocket, History, RefreshCw, CheckCircle } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "GitHub Sync | Crew" };

export default async function GitHubSyncPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  if (session.user.role === "admin" || session.user.role === "hr") {
    redirect("/hr/dashboard");
  }

  const profile = await prisma.candidateProfile.findUnique({
    where: { userId: session.user.id },
  });

  const hasGitHub = !!profile?.githubUsername;
  const hasGitHubStats = hasGitHub && (profile?.repoCount != null || profile?.stars != null);
  
  // Try to parse pinnedRepos if available
  let pinnedRepos: any[] = [];
  try {
    if (profile?.pinnedRepos) {
      pinnedRepos = Array.isArray(profile.pinnedRepos) 
        ? profile.pinnedRepos 
        : typeof profile.pinnedRepos === 'string' 
          ? JSON.parse(profile.pinnedRepos) 
          : [];
    }
  } catch (e) {
    console.error("Failed to parse pinnedRepos", e);
  }

  return (
    <div className="space-y-8 pb-12 max-w-[1200px] mx-auto">
      {/* Header */}
      <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="max-w-2xl">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500">
              <Github className="w-5 h-5" />
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-[var(--text)]">
              GitHub Sync
            </h1>
          </div>
          <p className="text-[15px] text-[var(--muted-2)] font-medium pl-13">
            Pull the latest repositories, star counts, and contribution history from your connected GitHub account to boost your hiring profile.
          </p>
        </div>
        
        <div className="flex items-center gap-4">
           {hasGitHubStats && (
             <div className="text-right hidden md:block">
               <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted-2)]">Last Synced</p>
               <p className="text-[13px] font-bold text-[var(--text)]">
                 {profile.updatedAt ? new Date(profile.updatedAt).toLocaleDateString() : "Recently"}
               </p>
             </div>
           )}
           <div className="bg-[var(--surface-2)] p-1 rounded-xl border border-[var(--border)]">
             <SyncGitHubButton />
           </div>
        </div>
      </MotionDiv>

      {!hasGitHubStats ? (
        <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="panel p-12 text-center border-blue-500/20 shadow-lg shadow-blue-500/5 bg-gradient-to-b from-blue-500/5 to-transparent">
          <div className="w-20 h-20 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center mx-auto mb-6 text-blue-500">
            <Github className="w-10 h-10" />
          </div>
          <h2 className="text-2xl font-bold text-[var(--text)] mb-3">Sync your GitHub data</h2>
          <p className="text-[15px] text-[var(--muted-2)] font-medium max-w-lg mx-auto mb-8">
            Connect your GitHub account to automatically showcase your best work, top languages, and open-source contributions to top hiring teams.
          </p>
          <div className="inline-block scale-110">
            <SyncGitHubButton />
          </div>
        </MotionDiv>
      ) : (
        <div className="grid gap-8 lg:grid-cols-12">
          
          {/* Main Content Area */}
          <div className="lg:col-span-8 space-y-8">
            
            {/* Stats Overview */}
            <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="panel p-5 relative overflow-hidden group hover:border-yellow-500/50 transition-colors">
                <div className="absolute inset-0 bg-gradient-to-b from-yellow-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <Star className="w-6 h-6 text-yellow-500 mb-3" />
                <p className="text-3xl font-black text-[var(--text)] mb-1">{profile.stars?.toLocaleString() ?? 0}</p>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted-2)]">Total Stars</p>
              </div>
              <div className="panel p-5 relative overflow-hidden group hover:border-blue-500/50 transition-colors">
                <div className="absolute inset-0 bg-gradient-to-b from-blue-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <GitBranch className="w-6 h-6 text-blue-500 mb-3" />
                <p className="text-3xl font-black text-[var(--text)] mb-1">{profile.repoCount ?? 0}</p>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted-2)]">Repositories</p>
              </div>
              <div className="panel p-5 relative overflow-hidden group hover:border-purple-500/50 transition-colors">
                <div className="absolute inset-0 bg-gradient-to-b from-purple-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <Users className="w-6 h-6 text-purple-500 mb-3" />
                <p className="text-3xl font-black text-[var(--text)] mb-1">{profile.followers?.toLocaleString() ?? 0}</p>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted-2)]">Followers</p>
              </div>
              <div className="panel p-5 relative overflow-hidden group hover:border-green-500/50 transition-colors">
                <div className="absolute inset-0 bg-gradient-to-b from-green-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <Calendar className="w-6 h-6 text-green-500 mb-3" />
                <p className="text-[20px] leading-[36px] font-black text-[var(--text)] mb-1">
                  {profile.githubCreatedAt ? new Date(profile.githubCreatedAt).getFullYear() : "-"}
                </p>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted-2)]">Joined GitHub</p>
              </div>
            </MotionDiv>

            {/* Pinned Repositories */}
            <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="panel p-0 overflow-hidden">
              <div className="p-6 border-b border-[var(--border)] bg-[var(--surface-2)] flex items-center justify-between">
                <h2 className="text-[16px] font-bold text-[var(--text)] flex items-center gap-2">
                  <Rocket className="w-4 h-4 text-blue-500" />
                  Top Pinned Repositories
                </h2>
              </div>
              
              <div className="p-6">
                {pinnedRepos && pinnedRepos.length > 0 ? (
                  <div className="grid md:grid-cols-2 gap-4">
                    {pinnedRepos.map((repo: any, i: number) => (
                      <a 
                        key={i} 
                        href={repo.url} 
                        target="_blank" 
                        rel="noreferrer"
                        className="block p-5 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:border-blue-500/50 hover:bg-[var(--surface-2)] transition-all group"
                      >
                        <div className="flex items-start justify-between mb-2">
                          <h3 className="text-[14px] font-bold text-[var(--text)] group-hover:text-blue-500 transition-colors truncate flex items-center gap-2">
                            <Code2 className="w-4 h-4 text-[var(--muted)]" />
                            {repo.name}
                          </h3>
                          <ExternalLink className="w-3.5 h-3.5 text-[var(--muted)] opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                        
                        <p className="text-[12px] font-medium text-[var(--muted-2)] line-clamp-2 mb-4 h-9">
                          {repo.description || "No description provided."}
                        </p>
                        
                        <div className="flex items-center gap-4">
                          <div className="flex items-center gap-1.5 text-[12px] font-bold text-[var(--text-2)]">
                            <Star className="w-3.5 h-3.5 text-yellow-500" /> {repo.stargazerCount?.toLocaleString() || 0}
                          </div>
                          <div className="flex items-center gap-1.5 text-[12px] font-bold text-[var(--text-2)]">
                            <GitBranch className="w-3.5 h-3.5 text-[var(--muted)]" /> {repo.forkCount?.toLocaleString() || 0}
                          </div>
                          {repo.primaryLanguage && (
                            <div className="flex items-center gap-1.5 text-[12px] font-bold text-[var(--text-2)] ml-auto">
                              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: repo.primaryLanguage.color || "var(--blue)" }} />
                              {repo.primaryLanguage.name}
                            </div>
                          )}
                        </div>
                      </a>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 border-2 border-dashed border-[var(--border)] rounded-xl">
                    <History className="w-10 h-10 text-[var(--muted)] mx-auto mb-3" />
                    <p className="text-[14px] font-bold text-[var(--text)]">No pinned repositories</p>
                    <p className="text-[13px] text-[var(--muted-2)] font-medium mt-1">
                      Pin some repositories on your GitHub profile and sync again to show them here.
                    </p>
                  </div>
                )}
              </div>
            </MotionDiv>

          </div>

          {/* Right Sidebar */}
          <div className="lg:col-span-4 space-y-8">
            <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="panel p-0 overflow-hidden border-blue-500/20 shadow-lg shadow-blue-500/5">
              <div className="bg-gradient-to-r from-blue-500/10 to-transparent p-5 border-b border-[var(--border)]">
                <h3 className="text-[14px] font-bold text-[var(--text)] flex items-center gap-2">
                  <Github className="w-4 h-4 text-blue-500" /> Connected Account
                </h3>
              </div>
              <div className="p-5 text-center">
                <div className="w-20 h-20 rounded-full bg-[var(--surface-2)] mx-auto mb-4 border-4 border-[var(--surface)] shadow-md overflow-hidden">
                   {session.user.image ? (
                     <img src={session.user.image} alt={session.user.name ?? "Avatar"} className="w-full h-full object-cover" />
                   ) : (
                     <div className="w-full h-full flex items-center justify-center text-xl font-bold bg-blue-500/20 text-blue-500">
                       {session.user.name?.[0] ?? "C"}
                     </div>
                   )}
                </div>
                <h3 className="text-[16px] font-bold text-[var(--text)]">@{profile.githubUsername}</h3>
                <p className="text-[13px] font-medium text-[var(--muted-2)] mt-1">{session.user.name}</p>
                
                <a 
                  href={`https://github.com/${profile.githubUsername}`} 
                  target="_blank" 
                  rel="noreferrer"
                  className="btn btn-ghost w-full mt-6 h-10 text-[12px] font-bold rounded-xl border border-[var(--border)] hover:bg-[var(--surface-2)] flex items-center justify-center gap-2"
                >
                  View on GitHub <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </MotionDiv>

            <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="panel p-6 bg-gradient-to-br from-[var(--surface-2)] to-[var(--surface)]">
              <h3 className="text-[14px] font-bold text-[var(--text)] mb-3">Why sync your profile?</h3>
              <ul className="space-y-3">
                <li className="flex gap-3 text-[13px] font-medium text-[var(--text-2)]">
                  <span className="w-5 h-5 rounded-full bg-blue-500/10 text-blue-500 flex items-center justify-center flex-shrink-0 mt-0.5"><CheckCircle className="w-3 h-3" /></span>
                  Higher ranking in employer search results.
                </li>
                <li className="flex gap-3 text-[13px] font-medium text-[var(--text-2)]">
                  <span className="w-5 h-5 rounded-full bg-blue-500/10 text-blue-500 flex items-center justify-center flex-shrink-0 mt-0.5"><CheckCircle className="w-3 h-3" /></span>
                  Instant tech stack verification.
                </li>
                <li className="flex gap-3 text-[13px] font-medium text-[var(--text-2)]">
                  <span className="w-5 h-5 rounded-full bg-blue-500/10 text-blue-500 flex items-center justify-center flex-shrink-0 mt-0.5"><CheckCircle className="w-3 h-3" /></span>
                  Stand out with actual code instead of resumes.
                </li>
              </ul>
            </MotionDiv>
          </div>
        </div>
      )}
    </div>
  );
}
