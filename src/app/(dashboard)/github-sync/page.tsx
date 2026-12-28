import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { BookMarked, GitCommitHorizontal, GitMerge, Star } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDateTime, formatNumber } from "@/lib/utils";
import { PrivateRepos, SyncNow } from "@/components/profile/GitHubSyncClient";
import { Contributions, hasLanguages, LanguageShare } from "@/components/profile/profile-parts";
import { parseRepos, RepoList } from "@/components/profile/repo-list";
import { SignalBreakdown } from "@/components/profile/signal-breakdown";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHero } from "@/components/ui/page-hero";
import { StatTile } from "@/components/ui/stat-tile";

export const metadata: Metadata = { title: "GitHub | Crew" };

export default async function GitHubSyncPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role === "admin" || session.user.role === "hr") redirect("/hr/dashboard");

  // githubToken is omitted from profile queries by default; only check whether one exists.
  const [profile, token] = await Promise.all([
    prisma.candidateProfile.findUnique({ where: { userId: session.user.id } }),
    prisma.candidateProfile.count({ where: { userId: session.user.id, githubToken: { not: null } } }),
  ]);
  const activity = (profile?.contributionData ?? {}) as { commits?: number; activeRepos90d?: number; syncedAt?: string };
  const repos = parseRepos(profile?.pinnedRepos);
  const username = profile?.githubUsername;

  return (
    <div className="page">
      <PageHero
        title={username ? <span className="[overflow-wrap:anywhere]">@{username}</span> : "GitHub"} how="github" mood="dusk" pose="code"
        sub={activity.syncedAt ? `Last synced ${formatDateTime(activity.syncedAt)} IST. Refreshes about every six hours.` : "Sync to bring in your activity and get your Signal."}
      >
        <SyncNow />
      </PageHero>

      {activity.syncedAt || username ? (
        <>
          <section aria-label="What your last sync found" className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatTile icon={Star} tone="sun" label="Stars" value={formatNumber(profile?.stars ?? 0)} note="On original repos" />
            <StatTile icon={GitMerge} tone="violet" label="Merged PRs" value={formatNumber(profile?.mergedPRs ?? 0)} note="In any repo" />
            <StatTile icon={GitCommitHorizontal} tone="coral" label="Commits" value={formatNumber(activity.commits ?? 0)} note="Counted at last sync" />
            <StatTile icon={BookMarked} tone="mint" label="Original repos" value={formatNumber(profile?.repoCount ?? 0)} note={`${formatNumber(activity.activeRepos90d ?? 0)} active in 90 days`} />
          </section>
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <div className="min-w-0 space-y-6">
              <section className="panel p-5 sm:p-6">
                <h2 className="section-title">Your code</h2>
                {hasLanguages(profile) ? <div className="mt-4"><LanguageShare profile={profile} /></div> : <p className="mt-2 text-[var(--muted)]">No languages found in your repos yet.</p>}
                {username && <Suspense fallback={<div className="skeleton mt-4 h-24" />}><Contributions username={username} /></Suspense>}
              </section>
              <section className="panel p-5 sm:p-6">
                <h2 className="section-title">Repositories on your profile</h2>
                <p className="mb-4 mt-1 text-[var(--muted)]">Your pinned repos, or your most starred if you haven&apos;t pinned any. Change your pins on GitHub, then sync.</p>
                {repos.length > 0 ? <RepoList repos={repos} /> : <EmptyState bare pose="search" title="Nothing to show yet">Only public repos you own appear here.</EmptyState>}
              </section>
              <PrivateRepos connected={token > 0} />
            </div>
            <div className="min-w-0 space-y-6">
              <SignalBreakdown profile={profile ?? {}} tips />
            </div>
          </div>
        </>
      ) : (
        <PrivateRepos connected={token > 0} />
      )}
    </div>
  );
}
