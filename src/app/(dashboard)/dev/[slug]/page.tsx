import { cache, Suspense } from "react";
import type { Metadata, ResolvingMetadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { skillNames } from "@/lib/scoring";
import { Contributions, profileFacts, ProfileIdentity, SkillTags } from "@/components/profile/profile-parts";
import { parseRepos, RepoList } from "@/components/profile/repo-list";
import { SignalBreakdown } from "@/components/profile/signal-breakdown";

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
        <div className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <p className="text-[var(--muted)]">This is what other developers see. Your resume and email are left out.</p>
          <Link href="/profile" className="btn btn-ghost">Back to your profile</Link>
        </div>
      )}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-6">
          <section className="panel p-5 sm:p-6">
            <ProfileIdentity name={user.name} image={user.image} profile={profile} heading />
            {profile.bio && <p className="mt-5 whitespace-pre-line break-words text-[var(--text-2)]">{profile.bio}</p>}
          </section>

          {repos.length > 0 && (
            <section className="panel p-5 sm:p-6">
              <h2 className="section-title">Repositories</h2>
              <div className="mt-1"><RepoList repos={repos} /></div>
            </section>
          )}

          {profile.githubUsername && (
            <section className="panel p-5 sm:p-6">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="section-title">Contributions</h2>
                <a href={`https://github.com/${profile.githubUsername}`} target="_blank" rel="noopener noreferrer" className="link">GitHub</a>
              </div>
              <Suspense fallback={<div className="skeleton mt-4 h-24" />}><Contributions username={profile.githubUsername} emptyText="The chart isn't available from GitHub right now." /></Suspense>
            </section>
          )}
        </div>

        <div className="min-w-0 space-y-6">
          <SignalBreakdown profile={profile} />
          {skillNames(profile.skills).length > 0 && (
            <section className="panel p-5 sm:p-6">
              <h2 className="section-title mb-3">Skills</h2>
              <SkillTags profile={profile} />
            </section>
          )}
          {profile.topLanguages.length > 0 && (
            <section className="panel p-5 sm:p-6">
              <h2 className="section-title">Languages on GitHub</h2>
              <p className="mt-1.5 text-[var(--text-2)]">{profile.topLanguages.join(", ")}</p>
            </section>
          )}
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
