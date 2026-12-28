import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { signalFromProfile, signalLabel } from "@/lib/scoring";
import { formatDateTime, formatNumber } from "@/lib/utils";
import { PrivateRepos, SyncNow } from "@/components/profile/GitHubSyncClient";
import { Contributions } from "@/components/profile/profile-parts";
import { parseRepos, RepoList } from "@/components/profile/repo-list";
import { SignalBar } from "@/components/signal-bar";
import { PageHeader } from "@/components/ui/page-header";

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
  const { score, components } = signalFromProfile(profile ?? {});
  const username = profile?.githubUsername;

  return (
    <div className="page">
      <PageHeader title="GitHub" how="github" />

      <section className="panel mb-6 p-5 sm:flex sm:items-center sm:justify-between sm:gap-6 sm:p-6">
        <div className="min-w-0">
          {username ? (
            <a href={`https://github.com/${username}`} target="_blank" rel="noopener noreferrer" className="break-all text-lg font-semibold hover:text-[var(--blue)]">@{username}</a>
          ) : (
            <p className="text-lg font-semibold">Not synced yet</p>
          )}
          <p className="text-[var(--muted)]">
            {activity.syncedAt ? `Last synced ${formatDateTime(activity.syncedAt)} IST. Refreshes about every six hours.` : "Sync now to bring in your GitHub activity and get your Signal."}
          </p>
        </div>
        <SyncNow />
      </section>

      {activity.syncedAt || username ? (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <div className="min-w-0 space-y-6">
            <section className="panel p-5 sm:p-6">
              <h2 className="section-title">What your last sync found</h2>
              {username && <Suspense fallback={<div className="skeleton mt-4 h-24" />}><Contributions username={username} /></Suspense>}
              <dl className="facts mt-3">
                <div><dt>Stars on your repos</dt><dd className="tabular">{formatNumber(profile?.stars ?? 0)}</dd></div>
                <div><dt>Merged pull requests</dt><dd className="tabular">{formatNumber(profile?.mergedPRs ?? 0)}</dd></div>
                <div><dt>Commits</dt><dd className="tabular">{formatNumber(activity.commits ?? 0)}</dd></div>
                <div><dt>Original repos</dt><dd className="tabular">{formatNumber(profile?.repoCount ?? 0)}</dd></div>
                <div><dt>Active in the last 90 days</dt><dd className="tabular">{formatNumber(activity.activeRepos90d ?? 0)}</dd></div>
                <div><dt>Followers</dt><dd className="tabular">{formatNumber(profile?.followers ?? 0)}</dd></div>
                {!!profile?.topLanguages.length && <div><dt>Languages</dt><dd>{profile.topLanguages.join(", ")}</dd></div>}
              </dl>
            </section>
            {repos.length > 0 && (
              <section className="panel p-5 sm:p-6">
                <h2 className="section-title">Repositories on your profile</h2>
                <p className="mt-1 text-[var(--muted)]">Your pinned repos, or your most starred if you haven&apos;t pinned any. Change your pins on GitHub, then sync.</p>
                <div className="mt-2"><RepoList repos={repos} /></div>
              </section>
            )}
          </div>
          <div className="min-w-0 space-y-6">
            <section className="panel p-5 sm:p-6">
              <h2 className="section-title">Your Signal</h2>
              <p className="mt-2 flex items-baseline gap-2">
                <span className="figure text-5xl">{score}</span>
                <span className="text-[var(--muted)]">of 100, {signalLabel(score).toLowerCase()}</span>
              </p>
              <SignalBar components={components} height={10} className="mt-5" />
            </section>
            <PrivateRepos connected={token > 0} />
          </div>
        </div>
      ) : (
        <PrivateRepos connected={token > 0} />
      )}
    </div>
  );
}
