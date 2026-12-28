import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AtSign, Briefcase, ChevronRight, FileText, GitBranch, Link2, ListChecks, MapPin, PenLine, Plus, TrendingUp, UserRound, type LucideIcon } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { STAGE_LABEL } from "@/lib/pipeline";
import { APPLY_MIN_COMPLETION, calculateProfileCompletion, PROFILE_STEPS } from "@/lib/profile";
import { localPath } from "@/lib/profile-links";
import { skillNames } from "@/lib/scoring";
import { cn, statusColor, timeAgo } from "@/lib/utils";
import { EditProfileButton, FullProfileEditModal } from "@/components/profile/FullProfileEditModal";
import { HowItWorks } from "@/components/how-it-works";
import { hasLanguages, LanguageShare, profileFacts, ProfileHeader, SkillTags } from "@/components/profile/profile-parts";
import { parseRepos, RepoList } from "@/components/profile/repo-list";
import { ResumeUploadCard } from "@/components/profile/ResumeUploadCard";
import { SignalBreakdown } from "@/components/profile/signal-breakdown";
import { Avatar } from "@/components/ui/avatar";
import { Ring } from "@/components/ui/charts";
import { EmptyState } from "@/components/ui/empty-state";
import { IconTile, type Tone } from "@/components/ui/stat-tile";

export const metadata: Metadata = { title: "Profile | Crew" };

/** Which field the edit dialog should open on for each missing item. */
const STEP_FIELD: Record<string, string> = {
  name: "name", primaryRole: "primaryRole", experienceLevel: "experienceLevel", location: "location", bio: "bio", skills: "skills", socialLinks: "portfolioUrl",
};

const STEP_LOOK: Record<string, { icon: LucideIcon; tone: Tone }> = {
  name: { icon: UserRound, tone: "blue" }, email: { icon: AtSign, tone: "coral" }, primaryRole: { icon: Briefcase, tone: "violet" }, experienceLevel: { icon: TrendingUp, tone: "mint" },
  location: { icon: MapPin, tone: "coral" }, bio: { icon: PenLine, tone: "sun" }, skills: { icon: ListChecks, tone: "blue" }, resumeUrl: { icon: FileText, tone: "violet" },
  socialLinks: { icon: Link2, tone: "mint" }, githubUsername: { icon: GitBranch, tone: "sun" },
};

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  if (session.user.role === "admin" || session.user.role === "hr") redirect("/hr/dashboard");
  const user = session.user;

  const [profile, applications] = await Promise.all([
    prisma.candidateProfile.findUnique({ where: { userId: user.id } }),
    prisma.application.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: "desc" },
      select: { id: true, status: true, updatedAt: true, job: { select: { title: true, company: true, logoUrl: true } } },
    }),
  ]);

  const completion = calculateProfileCompletion({ ...profile, name: user.name, email: user.email });
  const canApply = completion.score >= APPLY_MIN_COMPLETION;

  // Sent here from a job that needs a fuller profile: go back as soon as it's full enough.
  const next = localPath((await searchParams).next);
  if (next && canApply) redirect(next);

  const needed = Math.ceil((APPLY_MIN_COMPLETION - completion.score) / 10);
  const skills = skillNames(profile?.skills);
  const facts = profileFacts(profile);
  const repos = parseRepos(profile?.pinnedRepos);

  return (
    <div className="page">
      <ProfileHeader
        name={user.name} image={user.image} profile={profile} email={user.email}
        actions={
          <>
            <HowItWorks topic="profile" className="h-11! text-[0.9375rem]!" />
            {user.slug && profile && <Link href={`/dev/${user.slug}`} className="btn btn-ghost">Preview</Link>}
            <EditProfileButton className="btn btn-primary">Edit</EditProfileButton>
          </>
        }
      />

      {completion.missing.length > 0 && (
        <section className="panel mb-6 p-5 sm:p-7">
          <div className="flex items-center gap-4 sm:gap-6">
            <Ring value={completion.score} size={92} stroke={11} color="var(--mint)" label={`Profile ${completion.score}% complete`}><span className="tabular text-xl font-extrabold tracking-tight">{completion.score}%</span></Ring>
            <div className="min-w-0">
              <h2 className="text-xl font-bold tracking-tight">{canApply ? "Nearly there" : "Finish your profile to apply"}</h2>
              <p className="mt-1 text-[var(--muted)]">
                {canApply
                  ? "You can apply. The rest helps teams decide faster."
                  : `You need ${APPLY_MIN_COMPLETION}% to apply, so add any ${needed} of these.${next ? " You'll go back to the job as soon as you do." : ""}`}
              </p>
            </div>
          </div>
          <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
            {completion.missing.map((key) => {
              const { icon, tone } = STEP_LOOK[key] ?? { icon: Plus, tone: "blue" as const };
              const row = "flex w-full items-center gap-3.5 rounded-[18px] border border-[var(--border)] p-3 text-left font-semibold card-link";
              const body = <><IconTile icon={icon} tone={tone} /><span className="min-w-0 flex-1 leading-snug">{PROFILE_STEPS[key].label}</span><ChevronRight className="h-5 w-5 shrink-0 text-[var(--muted-2)]" /></>;
              const href = PROFILE_STEPS[key].href;
              return (
                <li key={key}>
                  {STEP_FIELD[key]
                    ? <EditProfileButton field={STEP_FIELD[key]} className={row}>{body}</EditProfileButton>
                    : href.includes("#")
                      ? <a href={href.slice(href.indexOf("#"))} className={row}>{body}</a>
                      : <Link href={next ? `${href}?next=${encodeURIComponent(`/profile?next=${encodeURIComponent(next)}`)}` : href} className={row}>{body}</Link>}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-6">
          <section className="panel p-5 sm:p-6">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="section-title">Skills</h2>
              <EditProfileButton field="skills" className="link">{skills.length ? "Edit" : "Add"}</EditProfileButton>
            </div>
            <div className="mt-4">
              {skills.length > 0 ? <SkillTags profile={profile} /> : <p className="text-[var(--muted)]">None yet. Roles are matched to you mostly on skills.</p>}
            </div>
            {hasLanguages(profile) && (
              <div className="mt-6 border-t border-[var(--border)] pt-5">
                <h3 className="mb-3 font-bold">Languages in your repos</h3>
                <LanguageShare profile={profile} />
              </div>
            )}
          </section>

          <section className="panel p-5 sm:p-6">
            <div className="mb-4 flex items-baseline justify-between gap-3">
              <h2 className="section-title">Repositories</h2>
              <Link href="/github-sync" className="link">Sync GitHub</Link>
            </div>
            {repos.length > 0 ? <RepoList repos={repos} /> : <EmptyState bare pose="code" title="No repositories yet">Pin your best work on GitHub, then sync. It shows here for every team you apply to.</EmptyState>}
          </section>

          <ResumeUploadCard resumeUrl={profile?.resumeUrl} />

          <section className="panel p-5 sm:p-6">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="section-title">Applications</h2>
              {applications.length > 0 && <Link href="/applications" className="link">See all {applications.length}</Link>}
            </div>
            {applications.length === 0 ? (
              <p className="mt-2 text-[var(--muted)]">You haven&apos;t applied anywhere yet. <Link href="/jobs" className="link">Browse roles</Link></p>
            ) : (
              <ul className="mt-3 space-y-1">
                {applications.slice(0, 4).map((a) => (
                  <li key={a.id}>
                    <Link href={`/applications#app-${a.id}`} className="row-link -mx-2 flex items-center gap-3 rounded-2xl p-2">
                      <Avatar square src={a.job.logoUrl} name={a.job.company} size={42} />
                      <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{a.job.title}</span><span className="block truncate text-sm text-[var(--muted)]">{a.job.company}, {timeAgo(a.updatedAt).replace(/^(Today|Yesterday)$/, (d) => d.toLowerCase())}</span></span>
                      <span className={cn("shrink-0 text-sm font-bold", statusColor(a.status))}>{a.status === "rejected" ? "Closed" : STAGE_LABEL[a.status]}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="min-w-0 space-y-6">
          <SignalBreakdown profile={profile ?? {}} tips />

          <section className="panel p-5 sm:p-6">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="section-title">Details</h2>
              <EditProfileButton field="availability" className="link">Edit</EditProfileButton>
            </div>
            {facts.length > 0
              ? <dl className="facts mt-1.5">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
              : <p className="mt-2 text-[var(--muted)]">Say whether you&apos;re open to work, and where.</p>}
          </section>
        </div>
      </div>

      <FullProfileEditModal name={user.name ?? ""} profile={profile} />
    </div>
  );
}
