"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { 
  Github, 
  RefreshCw, 
  Star, 
  GitFork, 
  CheckCircle2, 
  Lock, 
  Activity, 
  Shield,
  Code2,
  Calendar,
  ChevronRight,
  GitPullRequest,
  Users,
  Clock,
  X
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { formatDate } from "@/lib/utils";

export function GitHubSyncClient({
  profile,
  pinnedRepos,
  hasPersonalToken = false,
}: {
  profile: any;
  pinnedRepos: any[];
  /** Whether the candidate has saved a personal token (the token itself never reaches the browser). */
  hasPersonalToken?: boolean;
}) {
  const router = useRouter();
  const [isSyncing, setIsSyncing] = useState(false);
  const [showTokenModal, setShowTokenModal] = useState(false);
  const [tokenInput, setTokenInput] = useState("");
  const [tokenStatus, setTokenStatus] = useState<"idle" | "saving" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");
  
  const [autoSync, setAutoSync] = useState(false);
  const [includePrivate, setIncludePrivate] = useState(hasPersonalToken);
  const [includeContributions, setIncludeContributions] = useState(true);

  // Sync Data
  const handleSync = async () => {
    setIsSyncing(true);
    setErrorMessage("");
    try {
      const res = await fetch("/api/github/sync", { method: "POST" });
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || "Failed to sync");
      }
      
      // Refresh the page to get the latest DB state
      router.refresh();
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message);
    } finally {
      setIsSyncing(false);
    }
  };

  // Save Token
  const handleSaveToken = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenInput.trim()) return;

    setTokenStatus("saving");
    try {
      const res = await fetch("/api/github/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: tokenInput }),
      });
      
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to save token");
      }
      
      setTokenStatus("success");
      setIncludePrivate(true);
      setTimeout(() => {
        setShowTokenModal(false);
        setTokenStatus("idle");
        setTokenInput("");
        // Immediately sync after saving token
        handleSync();
      }, 1500);
    } catch (err: any) {
      console.error(err);
      setTokenStatus("error");
      setErrorMessage(err.message);
    }
  };

  const togglePrivateRepos = async () => {
    if (includePrivate) {
      // Switching off removes the saved token, then re-syncs with public data only.
      setIncludePrivate(false);
      try {
        const res = await fetch("/api/github/token", { method: "DELETE" });
        if (!res.ok) throw new Error("Could not remove the token");
        await handleSync();
      } catch (err: any) {
        setIncludePrivate(true);
        setErrorMessage(err.message);
      }
    } else {
      // Open modal to get token
      setShowTokenModal(true);
    }
  };

  const hasGitHub = !!profile?.githubUsername;

  return (
    <div className="w-full h-full flex flex-col">
      <div className="w-full flex flex-col h-full space-y-6 pb-12">
        
        {/* Header Section */}
        <div className="shrink-0 flex flex-col md:flex-row justify-between items-start md:items-center bg-[var(--surface)] rounded-2xl p-6 lg:p-8 border border-[var(--border)] shadow-sm relative overflow-hidden">
          <div className="max-w-xl relative z-10">
            <h1 className="text-3xl font-bold mb-3 text-[var(--text)]">GitHub Sync</h1>
            <p className="text-[var(--muted-2)] text-[15px] leading-relaxed">
              Connect your GitHub account to automatically import your repositories,
              contributions, and keep your profile up to date.
            </p>
          </div>
          
          <div className="hidden md:flex items-center gap-6 relative z-10 mt-6 md:mt-0 opacity-90">
            <div className="w-16 h-16 bg-[var(--text)] text-[var(--bg)] rounded-full flex items-center justify-center shadow-lg">
              <Github className="w-10 h-10 text-[var(--bg)]" />
            </div>
            <RefreshCw className="w-8 h-8 text-blue-500/50 animate-[spin_4s_linear_infinite]" />
            <div className="w-32 h-24 bg-indigo-50/50 border border-indigo-100 rounded-xl p-3 flex flex-col gap-2 shadow-sm">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-indigo-200"></div>
                <div className="h-3 w-16 bg-indigo-200 rounded"></div>
              </div>
              <div className="h-2 w-full bg-indigo-100 rounded"></div>
              <div className="h-2 w-4/5 bg-indigo-100 rounded"></div>
              <div className="flex gap-1 mt-auto">
                <div className="h-4 w-4 rounded bg-indigo-200"></div>
                <div className="h-4 w-4 rounded bg-indigo-200"></div>
              </div>
            </div>
          </div>
        </div>

        {errorMessage && (
          <div className="shrink-0 bg-red-50 text-red-600 p-4 rounded-xl border border-red-100 text-sm font-semibold">
            {errorMessage}
          </div>
        )}

        {/* Private Token Banner */}
        {!includePrivate && hasGitHub && (
          <div className="shrink-0 bg-indigo-50 border border-indigo-200 rounded-2xl p-5 shadow-sm relative overflow-hidden flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="absolute top-0 right-0 p-10 bg-indigo-500/10 rounded-bl-full rotate-45 transform scale-150 -z-10"></div>
            <div className="flex gap-4 items-center z-10">
              <div className="w-12 h-12 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-md shrink-0">
                <Lock className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-[15px] font-bold text-indigo-900">Unlock Private Contributions</h3>
                <p className="text-[13px] text-indigo-700 font-medium mt-1">
                  Add your GitHub Personal Access Token to include private repositories and commits in your reputation score.
                </p>
              </div>
            </div>
            <button
              onClick={() => setShowTokenModal(true)}
              className="z-10 px-5 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-bold shadow-sm hover:bg-indigo-700 transition-colors shrink-0"
            >
              Add Token
            </button>
          </div>
        )}

        {/* GitHub Connected Status Card */}
        <div className="shrink-0 bg-[var(--surface)] rounded-2xl p-6 border border-[var(--border)] shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-5">
            <div className="w-14 h-14 bg-[var(--text)] text-[var(--bg)] rounded-full flex items-center justify-center">
              <Github className="w-8 h-8 text-[var(--bg)]" />
            </div>
            <div>
              <div className="flex items-center gap-3 mb-1">
                <h2 className="text-lg font-bold text-[var(--text)]">
                  {hasGitHub ? "GitHub Connected" : "GitHub Not Connected"}
                </h2>
                {hasGitHub && (
                  <span className="px-2.5 py-0.5 rounded-full bg-green-50 text-green-600 text-xs font-semibold border border-green-100">
                    Active
                  </span>
                )}
              </div>
              {hasGitHub ? (
                <>
                  <p className="text-sm text-[var(--muted-2)] mb-2">Connected as {profile.githubUsername}</p>
                  <div className="flex items-center gap-4 text-xs font-medium text-[var(--muted-2)]">
                    <div className="flex items-center gap-1.5">
                      <Github className="w-3.5 h-3.5" />
                      <span>{profile.githubUsername}</span>
                    </div>
                    {profile.githubCreatedAt && (
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>Joined on {formatDate(profile.githubCreatedAt)}</span>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <p className="text-sm text-[var(--muted-2)]">Go to your Profile Settings to connect your GitHub account.</p>
              )}
            </div>
          </div>
          {hasGitHub && (
            <button className="px-5 py-2 rounded-lg border border-red-200 text-red-600 font-semibold text-sm hover:bg-red-50 transition-colors">
              Disconnect
            </button>
          )}
        </div>

        {/* Stats & Last Sync Row */}
        {hasGitHub && (
          <div className="shrink-0 grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Sync Overview */}
            <div className="lg:col-span-2 bg-[var(--surface)] rounded-2xl p-6 border border-[var(--border)] shadow-sm">
              <h3 className="text-base font-bold text-[var(--text)] mb-6">Sync Overview</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {/* Stat 1 */}
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                    <Code2 className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-2xl font-bold text-[var(--text)] truncate">{profile.repoCount || 0}</div>
                    <div className="text-xs text-[var(--muted-2)] font-medium truncate">Repositories</div>
                  </div>
                </div>
                {/* Stat 2 */}
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-500 flex items-center justify-center shrink-0">
                    <Star className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-2xl font-bold text-[var(--text)] truncate">{profile.stars || 0}</div>
                    <div className="text-xs text-[var(--muted-2)] font-medium truncate">Stars</div>
                  </div>
                </div>
                {/* Stat 3 */}
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-orange-50 text-orange-500 flex items-center justify-center shrink-0">
                    <Users className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-2xl font-bold text-[var(--text)] truncate">{profile.followers || 0}</div>
                    <div className="text-xs text-[var(--muted-2)] font-medium truncate">Followers</div>
                  </div>
                </div>
                {/* Stat 4 */}
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-500 flex items-center justify-center shrink-0">
                    <Activity className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-2xl font-bold text-[var(--text)] truncate">
                      {profile.contributionData && typeof profile.contributionData === 'object' && 'commits' in profile.contributionData ? (profile.contributionData as any).commits : 0}
                    </div>
                    <div className="text-xs text-[var(--muted-2)] font-medium truncate">Contributions</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Last Sync */}
            <div className="bg-[var(--surface)] rounded-2xl p-6 border border-[var(--border)] shadow-sm flex flex-col justify-between">
              <div>
                <h3 className="text-base font-bold text-[var(--text)] mb-6">Last Sync</h3>
                <div className="flex items-center gap-3 mb-2">
                  <Clock className="w-4 h-4 text-[var(--muted)]" />
                  <span className="text-sm font-semibold text-[var(--text)]">
                    {profile.updatedAt ? formatDistanceToNow(new Date(profile.updatedAt), { addSuffix: true }) : "Never"}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-green-50 text-green-600 text-[11px] font-semibold">
                    Successful
                  </span>
                </div>
                <p className="text-xs text-[var(--muted-2)] font-medium flex items-center gap-2 mb-6">
                  <Clock className="w-3.5 h-3.5 opacity-0" />
                  Ready to pull latest data
                </p>
              </div>
              <button 
                onClick={handleSync}
                disabled={isSyncing}
                className="w-full py-2.5 rounded-xl bg-indigo-50 text-indigo-600 font-semibold text-sm flex items-center justify-center gap-2 hover:bg-indigo-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <RefreshCw className={`w-4 h-4 ${isSyncing ? "animate-spin" : ""}`} />
                {isSyncing ? "Syncing..." : "Sync Now"}
              </button>
            </div>
          </div>
        )}

        {/* Main Content Bottom Row */}
        {hasGitHub && (
          <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-3 gap-6 pb-6">
            
            {/* Synced Repositories */}
            <div className="lg:col-span-2 bg-[var(--surface)] rounded-2xl border border-[var(--border)] shadow-sm overflow-hidden flex flex-col h-full">
              <div className="p-6 border-b border-[var(--border)] flex justify-between items-start sm:items-center">
                <div>
                  <h3 className="text-base font-bold text-[var(--text)]">Synced Repositories</h3>
                  <p className="text-xs text-[var(--muted-2)] mt-1 font-medium">These repositories are imported and visible here.</p>
                </div>
              </div>
              
              <div className="flex-1 overflow-y-auto divide-y divide-gray-50 min-h-0">
                {pinnedRepos && pinnedRepos.length > 0 ? pinnedRepos.map((repo, i) => (
                  <div key={repo.name} className="p-4 px-6 flex items-center justify-between hover:bg-[var(--surface-2)]/50 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${['bg-indigo-100 text-indigo-500', 'bg-orange-100 text-orange-500', 'bg-pink-100 text-pink-500', 'bg-emerald-100 text-emerald-500'][i % 4]}`}>
                        <Code2 className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-[var(--text)]">{repo.name}</h4>
                        <div className="flex items-center gap-3 text-[11px] text-[var(--muted-2)] mt-1 font-medium">
                          {repo.primaryLanguage && (
                            <span className="flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: repo.primaryLanguage.color }} />
                              {repo.primaryLanguage.name}
                            </span>
                          )}
                          <span className="flex items-center gap-1"><Star className="w-3 h-3" /> {repo.stargazerCount || 0}</span>
                          <span className="flex items-center gap-1"><GitFork className="w-3 h-3" /> {repo.forkCount || 0}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 text-[11px] font-medium text-[var(--muted)]">
                      Synced
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    </div>
                  </div>
                )) : (
                  <div className="p-8 text-center text-[var(--muted-2)] text-sm">
                    No repositories pinned yet. Sync your profile to fetch them.
                  </div>
                )}
              </div>

              <div className="shrink-0 p-4 border-t border-[var(--border)] text-center">
                <a href={`https://github.com/${profile.githubUsername}`} target="_blank" rel="noopener noreferrer" className="text-blue-600 text-sm font-semibold hover:underline flex items-center justify-center gap-1 mx-auto">
                  View on GitHub <ChevronRight className="w-4 h-4" />
                </a>
              </div>
            </div>

            {/* Sync Settings */}
            <div className="bg-[var(--surface)] rounded-2xl p-6 border border-[var(--border)] shadow-sm flex flex-col h-full overflow-y-auto">
              <h3 className="text-base font-bold text-[var(--text)] mb-6">Sync Settings</h3>
              
              <div className="space-y-6 flex-1">
                
                {/* Setting 1 */}
                <div className="flex justify-between items-start gap-4">
                  <div className="flex gap-3">
                    <RefreshCw className="w-4 h-4 text-[var(--muted)] mt-0.5" />
                    <div>
                      <div className="text-sm font-bold text-[var(--text)]">Auto Sync</div>
                      <div className="text-xs text-[var(--muted-2)] mt-0.5 font-medium">Automatically sync data on a schedule</div>
                    </div>
                  </div>
                  {/* Custom Toggle */}
                  <div 
                    onClick={() => setAutoSync(!autoSync)}
                    className={`w-9 h-5 rounded-full relative cursor-pointer shadow-inner shrink-0 transition-colors ${autoSync ? 'bg-indigo-500' : 'bg-[var(--border)]'}`}
                  >
                    <div className={`w-4 h-4 bg-[var(--surface)] rounded-full absolute top-0.5 shadow-sm transition-all ${autoSync ? 'right-0.5' : 'left-0.5'}`}></div>
                  </div>
                </div>

                {/* Setting 2 */}
                <div className="flex justify-between items-start gap-4">
                  <div className="flex gap-3">
                    <Lock className="w-4 h-4 text-[var(--muted)] mt-0.5" />
                    <div>
                      <div className="text-sm font-bold text-[var(--text)]">Include Private Repositories</div>
                      <div className="text-xs text-[var(--muted-2)] mt-0.5 font-medium">Import private repositories via Personal Access Token</div>
                    </div>
                  </div>
                  {/* Custom Toggle */}
                  <div 
                    onClick={togglePrivateRepos}
                    className={`w-9 h-5 rounded-full relative cursor-pointer shadow-inner shrink-0 transition-colors ${includePrivate ? 'bg-indigo-500' : 'bg-[var(--border)]'}`}
                  >
                    <div className={`w-4 h-4 bg-[var(--surface)] rounded-full absolute top-0.5 shadow-sm transition-all ${includePrivate ? 'right-0.5' : 'left-0.5'}`}></div>
                  </div>
                </div>

                {/* Setting 3 */}
                <div className="flex justify-between items-start gap-4">
                  <div className="flex gap-3">
                    <Activity className="w-4 h-4 text-[var(--muted)] mt-0.5" />
                    <div>
                      <div className="text-sm font-bold text-[var(--text)]">Include Contribution Data</div>
                      <div className="text-xs text-[var(--muted-2)] mt-0.5 font-medium">Show commits, PRs, and contributions</div>
                    </div>
                  </div>
                  {/* Custom Toggle */}
                  <div 
                    onClick={() => setIncludeContributions(!includeContributions)}
                    className={`w-9 h-5 rounded-full relative cursor-pointer shadow-inner shrink-0 transition-colors ${includeContributions ? 'bg-indigo-500' : 'bg-[var(--border)]'}`}
                  >
                    <div className={`w-4 h-4 bg-[var(--surface)] rounded-full absolute top-0.5 shadow-sm transition-all ${includeContributions ? 'right-0.5' : 'left-0.5'}`}></div>
                  </div>
                </div>

                {/* Setting 4 */}
                <div className="flex justify-between items-center gap-4 pt-2">
                  <div className="flex gap-3 items-center">
                    <Clock className="w-4 h-4 text-[var(--muted)]" />
                    <div>
                      <div className="text-sm font-bold text-[var(--text)]">Sync Frequency</div>
                      <div className="text-xs text-[var(--muted-2)] mt-0.5 font-medium">How often we fetch data</div>
                    </div>
                  </div>
                  <select 
                    disabled={!autoSync}
                    className="text-xs font-semibold text-[var(--text-2)] bg-[var(--surface)] border border-[var(--border)] rounded-lg px-3 py-1.5 focus:outline-none focus:border-indigo-500 shadow-sm cursor-pointer appearance-none bg-[url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%2364748B%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.5-12.8z%22%2F%3E%3C%2Fsvg%3E')] bg-no-repeat bg-[length:10px_10px] bg-[right_10px_center] pr-8 disabled:opacity-50"
                  >
                    <option>Every 1 hour</option>
                    <option>Every 6 hours</option>
                    <option>Daily</option>
                  </select>
                </div>
              </div>

              {/* Privacy Notice Banner */}
              <div className="mt-8 bg-indigo-50/60 border border-indigo-100 rounded-xl p-4 flex gap-3 items-center">
                <Shield className="w-5 h-5 text-indigo-500 shrink-0" />
                <p className="text-xs font-semibold text-indigo-700 leading-relaxed">
                  We only read public data. Your code is never stored.
                </p>
              </div>
              
            </div>
          </div>
        )}

      </div>

      {/* GitHub Token Modal */}
      {showTokenModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm fade-in">
          <div className="bg-[var(--surface)] rounded-2xl shadow-xl w-full max-w-md overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="p-6 border-b border-[var(--border)] flex justify-between items-center bg-[var(--surface-2)]/50">
              <h2 className="text-lg font-bold text-[var(--text)] flex items-center gap-2">
                <Lock className="w-5 h-5 text-indigo-500" />
                Connect Private Repositories
              </h2>
              <button 
                onClick={() => setShowTokenModal(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--muted)] hover:text-[var(--text-2)] hover:bg-[var(--border)] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleSaveToken} className="p-6">
              <div className="text-sm text-[var(--text-2)] mb-6 leading-relaxed space-y-3">
                <p>
                  Add a <strong>read-only</strong> fine-grained token so your private repositories
                  count toward your stats. Your daily sync will use it automatically.
                </p>
                <ol className="list-decimal pl-5 space-y-1 text-[13px]">
                  <li>
                    Open{" "}
                    <a
                      href="https://github.com/settings/personal-access-tokens/new"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-indigo-500 hover:underline"
                    >
                      GitHub → New fine-grained token
                    </a>
                  </li>
                  <li>Repository access: <strong>All repositories</strong></li>
                  <li>Permissions: <strong>Metadata — Read-only</strong> (the default; nothing else needed)</li>
                  <li>Generate the token and paste it below</li>
                </ol>
                <p className="text-[12px] text-[var(--muted)]">
                  It&apos;s only used to read repository metadata (names, languages, stars) — never
                  your code — and private repo names are never shown on your profile. You can remove
                  it anytime by switching off “Include Private Repositories”.
                </p>
              </div>
              
              <div className="space-y-2 mb-6">
                <label className="block text-sm font-bold text-[var(--text)]">
                  GitHub Personal Access Token
                </label>
                <input
                  type="password"
                  value={tokenInput}
                  onChange={e => setTokenInput(e.target.value)}
                  placeholder="github_pat_…"
                  autoComplete="off"
                  className="field font-mono"
                  required
                />
                {tokenStatus === "error" && errorMessage && (
                  <p className="text-[12px] font-medium text-[var(--danger)]">{errorMessage}</p>
                )}
              </div>
              
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowTokenModal(false)}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-[var(--border)] text-[var(--text-2)] font-bold text-sm hover:bg-[var(--surface-2)] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={tokenStatus === "saving" || !tokenInput.trim()}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-indigo-600 text-white font-bold text-sm hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {tokenStatus === "saving" ? (
                    <><RefreshCw className="w-4 h-4 animate-spin" /> Saving...</>
                  ) : tokenStatus === "success" ? (
                    <><CheckCircle2 className="w-4 h-4" /> Saved!</>
                  ) : (
                    "Save Token"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
