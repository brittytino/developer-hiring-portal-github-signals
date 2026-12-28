import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Check, Minus, X } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getJobAccess } from "@/lib/job-access";
import { STAGE_LABEL } from "@/lib/pipeline";
import { matchLabel, matchProfileToJob, matchSelect, signalFromProfile, signalLabel } from "@/lib/scoring";
import { cn, difficultyLabel, experienceLevelLabel, statusColor } from "@/lib/utils";
import { averageRating } from "@/components/hr/applicants";
import { RatingValue } from "@/components/hr/rating";
import { SIGNAL_COLORS } from "@/components/signal-bar";
import { Avatar } from "@/components/ui/avatar";
import { Ring } from "@/components/ui/charts";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHero } from "@/components/ui/page-hero";

// Generic title: metadata runs before the access check.
export const metadata: Metadata = { title: "Compare applicants", robots: { index: false, follow: false } };

const MAX = 4;
const COLS: Record<number, string> = { 2: "md:grid-cols-2", 3: "md:grid-cols-3", 4: "md:grid-cols-4" };

export default async function ComparePage({ searchParams }: { searchParams: Promise<{ job?: string | string[]; ids?: string | string[] }> }) {
  const [session, query] = await Promise.all([auth(), searchParams]);
  if (!session?.user || (session.user.role !== "hr" && session.user.role !== "admin")) redirect("/");
  const jobId = String(query.job ?? "");
  const access = await getJobAccess(jobId, session.user);
  if (!access.canManageApplicants) notFound();

  const ids = [...new Set(String(query.ids ?? "").split(",").filter(Boolean))].slice(0, MAX);
  const [job, rows] = await Promise.all([
    prisma.job.findUniqueOrThrow({ where: { id: jobId }, select: { id: true, title: true, skills: true, difficulty: true } }),
    // Scoped to this job, so an id from another role is ignored.
    prisma.application.findMany({
      where: { jobId, id: { in: ids } },
      select: {
        id: true, status: true,
        user: { select: { name: true, image: true, slug: true, profile: { select: { ...matchSelect, primaryRole: true, location: true } } } },
        task: { select: { totalScore: true, reviewStatus: true, submittedAt: true } },
        teamNotes: { where: { rating: { not: null } }, select: { rating: true } },
      },
    }),
  ]);
  const people = ids.flatMap((id) => rows.find((r) => r.id === id) ?? []).map((r) => {
    const profile = r.user.profile, signal = signalFromProfile(profile);
    return { ...r, profile, signal, name: r.user.name ?? "Unnamed", first: (r.user.name ?? "Unnamed").split(/\s+/)[0]!, match: matchProfileToJob(profile, job, signal.score), rating: averageRating(r.teamNotes) };
  });
  type Person = (typeof people)[number];
  const back = `/hr/jobs/${job.id}`;
  const n = people.length;

  if (n < 2) {
    return (
      <div className="page max-w-[64rem]">
        <EmptyState pose="trophy" title="Choose people to compare" action={<Link href={back} className="btn btn-primary">Back to applicants</Link>}>Select 2 to {MAX} applicants for {job.title}, then press Compare.</EmptyState>
      </div>
    );
  }

  /** The one clear leader, or null when it's a tie or no one has a value. */
  const leader = (value: (p: Person) => number | null) => {
    const known = people.map((p) => [p.id, value(p)] as const).filter((v): v is readonly [string, number] => v[1] !== null).sort((a, b) => b[1] - a[1]);
    return known.length > 1 && known[0]![1] > known[1]![1] ? known[0]![0] : null;
  };
  const task = (p: Person) => {
    if (!p.task) return "No task set";
    if (p.task.totalScore !== null) return `${p.task.totalScore} of 100`;
    return p.task.reviewStatus === "passed" ? "Passed" : p.task.reviewStatus === "failed" ? "Not passed" : p.task.submittedAt ? "Waiting for review" : "Not submitted";
  };
  const facts: { label: string; show: (p: Person) => ReactNode; best?: string | null }[] = [
    { label: "Task", show: task, best: leader((p) => p.task?.totalScore ?? null) },
    { label: "Team rating", show: (p) => (p.rating === null ? "Not rated" : <RatingValue value={p.rating} />), best: leader((p) => p.rating) },
    { label: "Level", show: (p) => (p.profile?.experienceLevel ? experienceLevelLabel(p.profile.experienceLevel) : "Not given") },
    { label: "Experience", show: (p) => (typeof p.profile?.yearsExperience === "number" ? `${p.profile.yearsExperience} ${p.profile.yearsExperience === 1 ? "year" : "years"}` : "Not given"), best: leader((p) => p.profile?.yearsExperience ?? null) },
    { label: "Languages", show: (p) => p.profile?.topLanguages.slice(0, 4).join(", ") || "None found" },
    { label: "Location", show: (p) => p.profile?.location ?? "Not given" },
  ];
  const parts = people[0]!.signal.components;

  return (
    <div className="page">
      <Link href={back} className="mb-4 inline-flex items-center gap-1.5 text-[var(--muted)] hover:text-[var(--text)]"><ArrowLeft className="h-4 w-4" /> Applicants</Link>
      <PageHero title="Side by side" sub={`${n} people for ${job.title}, ${difficultyLabel(job.difficulty).toLowerCase()}.`} how="applicants" pose="trophy" mood="dawn" />

      <ul className={cn("mb-6 grid grid-cols-2 gap-3", COLS[n])}>
        {people.map((p) => (
          <li key={p.id} className="panel relative flex min-w-0 flex-col items-center p-4 text-center sm:p-6">
            {n > 2 && (
              <Link href={`/hr/compare?job=${job.id}&ids=${people.filter((x) => x.id !== p.id).map((x) => x.id).join(",")}`} className="icon-btn absolute right-1.5 top-1.5" aria-label={`Take ${p.name} out`}><X className="h-[18px] w-[18px]" /></Link>
            )}
            <Avatar src={p.user.image} name={p.name} size={56} />
            <h2 className="mt-3 max-w-full text-[1.0625rem] font-bold leading-snug [overflow-wrap:anywhere]">{p.user.slug ? <Link href={`/hr/candidates/${p.user.slug}#application-${p.id}`} className="hover:underline">{p.name}</Link> : p.name}</h2>
            <p className="text-sm text-[var(--muted)]">{p.profile?.primaryRole ?? "Developer"}</p>
            <p className={cn("text-sm font-bold", statusColor(p.status))}>{STAGE_LABEL[p.status]}</p>
            <div className="mt-4"><Ring value={p.match.score} size={112} stroke={13} label={`${matchLabel(p.match.score)}, ${p.match.score}%`}><span className="figure text-[2.125rem]">{p.match.score}</span></Ring></div>
            <p className="mt-2 font-semibold">{matchLabel(p.match.score)}</p>
          </li>
        ))}
      </ul>

      <div className="space-y-6">
        <section className="panel p-5 sm:p-6">
          <h2 className="section-title">Skills for this role</h2>
          {job.skills.length === 0 ? <p className="mt-2 text-[var(--muted)]">This role lists no skills.</p> : (
            <table className="mt-3 w-full table-fixed text-left">
              <thead><tr><th className="w-[38%] font-normal"><span className="sr-only">Skill</span></th>{people.map((p) => <th key={p.id} className="truncate px-1 pb-2 text-center text-sm font-semibold" title={p.name}>{p.first}</th>)}</tr></thead>
              <tbody>
                {job.skills.map((skill) => (
                  <tr key={skill} className="border-t border-[var(--border)]">
                    <th className="py-2 pr-2 font-medium [overflow-wrap:anywhere]">{skill}</th>
                    {people.map((p) => {
                      const state = p.match.matchedSkills.includes(skill) ? "Has" : p.match.relatedSkills.includes(skill) ? "Close" : "Missing";
                      return (
                        <td key={p.id} className="px-1 py-2 text-center">
                          <span className={cn("inline-flex h-9 min-w-9 items-center justify-center rounded-xl px-2 text-sm font-semibold", state === "Has" ? "tone-mint" : state === "Close" ? "tone-sun" : "bg-[var(--surface-2)] text-[var(--muted)]")}>
                            {state === "Has" ? <Check aria-label="Has" className="h-5 w-5" strokeWidth={2.6} /> : state === "Close" ? "Close" : <Minus aria-label="Missing" className="h-5 w-5" />}
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p className="mt-3 text-sm text-[var(--muted)]">Close means they know something similar, which counts as half.</p>
        </section>

        <section className="panel p-5 sm:p-6">
          <h2 className="section-title">GitHub Signal</h2>
          <ul className={cn("mt-3 grid grid-cols-2 gap-3", COLS[n])}>
            {people.map((p) => <li key={p.id} className="min-w-0 rounded-2xl bg-[var(--surface-2)] p-3"><span className="block truncate text-sm font-semibold">{p.first}</span><span className="figure mt-1 block text-[1.75rem]">{p.signal.score}</span><span className="block text-sm text-[var(--muted)]">{signalLabel(p.signal.score)}</span></li>)}
          </ul>
          <div className="mt-5 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
            {parts.map((part, i) => (
              <div key={part.key}>
                <h3 className="text-[0.9375rem] font-bold">{part.label} <span className="font-normal text-[var(--muted)]">of {part.weight}</span></h3>
                <ul className="mt-1.5 space-y-1">
                  {people.map((p) => {
                    const c = p.signal.components[i]!;
                    return (
                      <li key={p.id} className="grid grid-cols-[4.75rem_minmax(0,1fr)_1.75rem] items-center gap-2.5 text-sm">
                        <span className="truncate text-[var(--text-2)]">{p.first}</span>
                        <span aria-hidden className="h-2.5 overflow-hidden rounded-full bg-[var(--surface-3)]"><span className="block h-full rounded-full" style={{ width: `${(c.points / c.weight) * 100}%`, background: SIGNAL_COLORS[c.key] }} /></span>
                        <span className="tabular text-right font-semibold">{Math.round(c.points)}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="panel mt-6 p-5 sm:p-6">
        <h2 className="section-title">Everything else</h2>
        <div className="divide-theme mt-2">
          {facts.map((f) => (
            <div key={f.label} className="py-4 md:grid md:grid-cols-[8rem_minmax(0,1fr)] md:gap-4">
              <h3 className="mb-2 text-sm font-semibold text-[var(--muted)] md:mb-0 md:pt-0.5">{f.label}</h3>
              <ul className={cn("grid grid-cols-2 gap-x-4 gap-y-3", COLS[n])}>
                {people.map((p) => (
                  <li key={p.id} className="min-w-0"><span className="block truncate text-sm text-[var(--muted)]">{p.first}</span><span className="font-semibold [overflow-wrap:anywhere]">{f.show(p)}</span>{f.best === p.id && <span className="tone-mint ml-2 inline-block rounded-lg px-2 py-0.5 text-xs font-bold">Highest</span>}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
