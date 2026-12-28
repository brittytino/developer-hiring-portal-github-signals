import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { STAGE_LABEL } from "@/lib/pipeline";
import { APPLY_MIN_COMPLETION, calculateProfileCompletion, PROFILE_STEPS } from "@/lib/profile";
import { localPath } from "@/lib/profile-links";
import { skillNames } from "@/lib/scoring";
import { cn, statusColor, timeAgo } from "@/lib/utils";
import { EditProfileButton, FullProfileEditModal } from "@/components/profile/FullProfileEditModal";
import { profileFacts, ProfileIdentity, SkillTags } from "@/components/profile/profile-parts";
import { ResumeUploadCard } from "@/components/profile/ResumeUploadCard";
import { SignalBreakdown } from "@/components/profile/signal-breakdown";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "Profile | Crew" };

/** Which field the edit dialog should open on for each missing item. */
const STEP_FIELD: Record<string, string> = {
  name: "name", primaryRole: "primaryRole", experienceLevel: "experienceLevel", location: "location", bio: "bio", skills: "skills", socialLinks: "portfolioUrl",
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
      select: { id: true, status: true, updatedAt: true, job: { select: { title: true, company: true } } },
    }),
  ]);

  const completion = calculateProfileCompletion({ ...profile, name: user.name, email: user.email });
  const canApply = completion.score >= APPLY_MIN_COMPLETION;

  // Sent here from a job that needs a fuller profile: go back as soon as it's full enough.
  const next = localPath((await searchParams).next);
  if (next && canApply) redirect(next);

  const count = (...stages: string[]) => applications.filter((a) => stages.includes(a.status)).length;
  const needed = Math.ceil((APPLY_MIN_COMPLETION - completion.score) / 10);
  const skills = skillNames(profile?.skills);
  const facts = profileFacts(profile);

  return (
    <div className="page">
      <PageHeader title="Profile" how="profile">
        {user.slug && profile && <Link href={`/dev/${user.slug}`} className="btn btn-ghost">Preview</Link>}
        <EditProfileButton className="btn btn-primary">Edit</EditProfileButton>
      </PageHeader>

      {completion.missing.length > 0 && (
        <section className="panel mb-6 p-5 sm:p-6">
          <h2 className="section-title">Your profile is {completion.score}% complete</h2>
          <div className="progress-bar mt-3"><div className="progress-fill" style={{ width: `${completion.score}%` }} /></div>
          <p className="mt-3 text-[var(--muted)]">
            {canApply
              ? "You can apply. The rest helps teams decide faster."
              : `You need ${APPLY_MIN_COMPLETION}% to apply, so add any ${needed} of these.${next ? " You'll go back to the job as soon as you do." : ""}`}
          </p>
          <ul className="mt-2 grid sm:grid-cols-2 sm:gap-x-8">
            {completion.missing.map((key) => {
              const row = "flex w-full items-center justify-between gap-3 py-3 text-left font-medium hover:text-[var(--blue)]";
              const body = <>{PROFILE_STEPS[key].label}<ChevronRight className="h-4 w-4 shrink-0 text-[var(--muted-2)]" /></>;
              const href = PROFILE_STEPS[key].href;
              return (
                <li key={key} className="border-t border-[var(--border)]">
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
            <ProfileIdentity name={user.name} image={user.image} profile={profile} email={user.email} />
            {profile?.bio && <p className="mt-5 whitespace-pre-line break-words text-[var(--text-2)]">{profile.bio}</p>}
          </section>

          <section className="panel p-5 sm:p-6">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="section-title">Skills</h2>
              <EditProfileButton field="skills" className="link">{skills.length ? "Edit" : "Add"}</EditProfileButton>
            </div>
            <div className="mt-3">
              {skills.length > 0 ? <SkillTags profile={profile} /> : <p className="text-[var(--muted)]">None yet. Roles are matched to you mostly on skills.</p>}
            </div>
          </section>

          <SignalBreakdown profile={profile ?? {}} tips />
        </div>

        <div className="min-w-0 space-y-6">
          <ResumeUploadCard resumeUrl={profile?.resumeUrl} />

          <section className="panel p-5 sm:p-6">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="section-title">Details</h2>
              <EditProfileButton field="availability" className="link">Edit</EditProfileButton>
            </div>
            {facts.length > 0
              ? <dl className="facts mt-1.5">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
              : <p className="mt-2 text-[var(--muted)]">Say whether you&apos;re open to work, and where.</p>}
          </section>

          <section className="panel p-5 sm:p-6">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="section-title">Applications</h2>
              {applications.length > 0 && <Link href="/applications" className="link">See all {applications.length}</Link>}
            </div>
            {applications.length === 0 ? (
              <p className="mt-2 text-[var(--muted)]">You haven&apos;t applied anywhere yet. <Link href="/jobs" className="link">Browse roles</Link></p>
            ) : (
              <>
                <dl className="facts mt-1.5">
                  <div><dt>In review or assessment</dt><dd className="tabular">{count("reviewing", "assessment")}</dd></div>
                  <div><dt>Interview or offer</dt><dd className="tabular">{count("interview", "offer")}</dd></div>
                  <div><dt>Not selected</dt><dd className="tabular">{count("rejected")}</dd></div>
                </dl>
                <h3 className="mt-4 border-t border-[var(--border)] pt-4 font-medium">Latest updates</h3>
                <ul className="divide-theme mt-1">
                  {applications.slice(0, 3).map((a) => (
                    <li key={a.id} className="flex items-baseline justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{a.job.title}</p>
                        <p className="truncate text-sm text-[var(--muted)]">{a.job.company}</p>
                      </div>
                      <div className="shrink-0 text-right text-sm">
                        <p className={cn("font-medium", statusColor(a.status))}>{STAGE_LABEL[a.status]}</p>
                        <p className="text-[var(--muted)]">{timeAgo(a.updatedAt)}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        </div>
      </div>

      <FullProfileEditModal name={user.name ?? ""} profile={profile} />
    </div>
  );
}
