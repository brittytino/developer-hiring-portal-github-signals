import { cache, Suspense } from "react";
import type { Metadata, ResolvingMetadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookMarked, GitMerge, Star, Users } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { skillNames } from "@/lib/scoring";
import { Contributions, hasLanguages, LanguageShare, profileFacts, ProfileHeader, SkillTags } from "@/components/profile/profile-parts";
import { parseRepos, RepoList } from "@/components/profile/repo-list";
import { SignalBreakdown } from "@/components/profile/signal-breakdown";
import { StatTile } from "@/components/ui/stat-tile";
import { formatNumber } from "@/lib/utils";

type Props = { params: Promise<{ slug: string }> };

const getDeveloper = cache((slug: string) =>
  prisma.user.findUnique({ where: { slug }, select: { id: true, name: true, image: true, profile: true } })
);

export async function generateMetadata({ params }: Props, parent: ResolvingMetadata): Promise<Metadata> {
  const { slug } = await params;
  const user = await getDeveloper(slug);
  if (!user?.profile) return { title: "Profile not found | Crew" };

  const role = user.profile.primaryRole || "Developer";
  const langs = user.profile.topLanguages.slice(0, 3).join(", ");
  const title = `${user.name ?? "Developer"}, ${role} | Crew`;
  const description = `${user.name ?? "This developer"} is on Crew as ${role}.${langs ? ` Top languages: ${langs}.` : ""}`;
  const url = `https://crew.tinobritty.in/dev/${slug}`;
  const inherited = (await parent).openGraph?.images || [];
  const images = user.image ? [{ url: user.image, width: 400, height: 400, alt: user.name ?? "Developer" }, ...inherited] : inherited;

  return {
    title,
    description,
    openGraph: { title, description, url, images, type: "profile" },
    twitter: { card: "summary", title, description, images: user.image ? [user.image] : undefined },
    alternates: { canonical: url },
  };
}

export default async function DeveloperPage({ params }: Props) {
  const { slug } = await params;
  const [session, user] = await Promise.all([auth(), getDeveloper(slug)]);
  if (!user?.profile) notFound();

  const { profile } = user;
  const isOwner = session?.user?.id === user.id;
  const facts = profileFacts(profile);
  const repos = parseRepos(profile.pinnedRepos);

  return (
    <div className="page">
      {isOwner && (
        <div className="tone-sun mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-[22px] p-4 sm:px-6">
          <p className="font-medium text-[var(--text)]">This is what other developers see. Your resume and email are left out.</p>
          <Link href="/profile" className="btn btn-ghost btn-sm">Back to your profile</Link>
        </div>
      )}
      <ProfileHeader name={user.name || "Developer"} image={user.image} profile={profile} mood="aurora" pose="code" />
      <section aria-label="On GitHub" className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile icon={Star} tone="sun" label="Stars" value={formatNumber(profile.stars ?? 0)} note="On original repos" />
        <StatTile icon={GitMerge} tone="violet" label="Merged PRs" value={formatNumber(profile.mergedPRs ?? 0)} note="Across GitHub" />
        <StatTile icon={BookMarked} tone="mint" label="Repos" value={formatNumber(profile.repoCount ?? 0)} note="Forks not counted" />
        <StatTile icon={Users} tone="coral" label="Followers" value={formatNumber(profile.followers ?? 0)} note="On GitHub" />
      </section>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-6">
          {repos.length > 0 && (
            <section className="panel p-5 sm:p-6">
              <h2 className="section-title mb-4">Repositories</h2>
              <RepoList repos={repos} />
            </section>
          )}
          {(hasLanguages(profile) || skillNames(profile.skills).length > 0) && (
            <section className="panel p-5 sm:p-6">
              {skillNames(profile.skills).length > 0 && <><h2 className="section-title mb-4">Skills</h2><SkillTags profile={profile} /></>}
              {hasLanguages(profile) && <div className={skillNames(profile.skills).length > 0 ? "mt-6 border-t border-[var(--border)] pt-5" : undefined}><h2 className="section-title mb-4">Languages</h2><LanguageShare profile={profile} /></div>}
            </section>
          )}
          {profile.githubUsername && (
            <section className="panel p-5 sm:p-6">
              <h2 className="section-title">Contributions</h2>
              <Suspense fallback={<div className="skeleton mt-4 h-24" />}><Contributions username={profile.githubUsername} emptyText="The chart isn't available from GitHub right now." /></Suspense>
            </section>
          )}
        </div>
        <div className="min-w-0 space-y-6">
          <SignalBreakdown profile={profile} />
          {facts.length > 0 && (
            <section className="panel p-5 sm:p-6">
              <h2 className="section-title">Details</h2>
              <dl className="facts mt-1.5">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
