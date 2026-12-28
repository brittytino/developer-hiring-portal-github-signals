import type { Metadata } from "next";
import Link from "next/link";
import { computeSignalScore } from "@/lib/scoring";
import { SignalBar } from "@/components/signal-bar";

export const metadata: Metadata = {
  title: "How it works | Crew",
  description: "Why Crew starts with code, what happens at each stage for developers and hiring teams, and exactly how the Signal is scored.",
  alternates: { canonical: "https://crew.tinobritty.in/how-it-works" },
};

const STAGES = [
  { name: "Join", dev: "Sign in with GitHub. Your repos, languages and activity fill in the start of your profile.", team: "Sign in with GitHub, then request hiring access. An admin reads each request." },
  { name: "Set up", dev: "Add your role, level, skills, resume and a link. You can apply once your profile is 80% complete.", team: "Write the role: skills, level and pay. An admin checks it before it goes live." },
  { name: "Apply", dev: "Pick a role, see how well you match, and send your profile in one tap.", team: "Applicants arrive ranked by skills, Signal and level." },
  { name: "Review", dev: "You're told when the team starts reading.", team: "Look through their repos, languages and resume." },
  { name: "Assessment", dev: "You get a brief, a deadline and any scoring criteria. Submit a link to your work.", team: "Assign a task, then score it against your rubric." },
  { name: "Interview", dev: "Passing the task moves you here. The team emails you to agree a time.", team: "You only interview people whose task you've already passed." },
  { name: "Offer", dev: "You're notified, and the team sends you the details.", team: "Mark the offer in Crew. The terms are between you and the candidate." },
];

const PARTS: Record<string, { what: string; full: string }> = {
  impact: { what: "Stars on repos you created. Forks don't count.", full: "500 stars" },
  contributions: { what: "Pull requests that were merged, in any repo.", full: "100 merged" },
  activity: { what: "Commits, repos pushed to in the last 90 days, and how recent your last push was.", full: "1,500 commits, 5 active repos and a push in the last two weeks" },
  craft: { what: "Original repos and the number of languages across them.", full: "25 repos and 5 languages" },
  community: { what: "Followers.", full: "300 followers" },
};

export default function HowItWorksPage() {
  const example = computeSignalScore({ stars: 40, mergedPRs: 25, commits: 700, repoCount: 14, activeRepos90d: 4, languageCount: 4, followers: 30, daysSincePush: 5 });

  return (
    <>
      <section className="band pb-14 pt-12 sm:pb-20 sm:pt-20">
        <div className="mx-auto max-w-[44rem]">
          <h1 className="font-serif text-[3.25rem] font-normal leading-[0.98] tracking-tight sm:text-7xl">Start with the code.</h1>
          <div className="mt-8 space-y-5 text-lg text-[var(--text-2)] sm:text-xl sm:leading-relaxed">
            <p>Most hiring starts with a document about the work. For developers, a lot of the work itself is already public. You can read it, run it and see whether other people use it.</p>
            <p>So Crew puts that first. Developers apply with what they&apos;ve built. Teams see that work alongside the resume, and test it with a task before they ask for an interview.</p>
            <p>We also think you should know how you&apos;re being judged. Everything that affects your score is on this page.</p>
          </div>
        </div>
      </section>

      <section className="band border-t border-[var(--border)] py-16 sm:py-24">
        <div className="inner">
          <h2 className="font-serif text-4xl font-normal leading-[1.05] tracking-tight sm:text-5xl">Both sides, stage by stage</h2>
          <div className="mt-8 hidden grid-cols-[9rem_1fr_1fr] gap-x-10 pb-3 font-semibold md:grid" aria-hidden>
            <span /><span>If you&apos;re a developer</span><span>If you&apos;re hiring</span>
          </div>
          <ol className="mt-8 md:mt-0">
            {STAGES.map((s) => (
              <li key={s.name} className="grid gap-x-10 gap-y-3 border-t border-[var(--border)] py-6 md:grid-cols-[9rem_1fr_1fr]">
                <h3 className="font-serif text-2xl font-normal leading-tight">{s.name}</h3>
                <p className="text-[var(--text-2)]"><strong className="block font-semibold text-[var(--text)] md:sr-only">Developer </strong>{s.dev}</p>
                <p className="text-[var(--text-2)]"><strong className="block font-semibold text-[var(--text)] md:sr-only">Hiring team </strong>{s.team}</p>
              </li>
            ))}
          </ol>
          <p className="border-t border-[var(--border)] pt-6 text-[var(--muted)]">A team can close an application at any stage. The candidate is always told.</p>
        </div>
      </section>

      <section className="band bg-[var(--surface-2)] py-16 sm:py-24">
        <div className="mx-auto max-w-[52rem]">
          <h2 className="font-serif text-4xl font-normal leading-[1.05] tracking-tight sm:text-5xl">How the Signal is scored</h2>
          <p className="mt-5 max-w-[60ch] text-[1.0625rem] text-[var(--text-2)]">
            Five parts add up to 100. Each one flattens out as it grows, so a few very large numbers can&apos;t carry a profile and dozens of empty repos won&apos;t lift one. It refreshes about every six hours.
          </p>

          <figure className="mt-10">
            <SignalBar components={example.components} height={16} />
            <figcaption className="mt-3 text-sm text-[var(--muted)]">
              Example, not a real person: a score of {example.score}. Each segment is one part of the score, filled by the points earned.
            </figcaption>
          </figure>

          <dl className="mt-8">
            {example.components.map((c) => (
              <div key={c.key} className="grid grid-cols-[1fr_auto] gap-x-6 gap-y-1 border-t border-[var(--border-2)] py-5">
                <dt className="text-lg font-semibold">{c.label}</dt>
                <dd className="tabular text-lg font-semibold">{c.weight} points</dd>
                <dd className="col-span-2 max-w-[58ch] text-[var(--text-2)]">{PARTS[c.key].what} <span className="text-[var(--muted)]">Full marks at {PARTS[c.key].full}.</span></dd>
              </div>
            ))}
          </dl>
          <p className="border-t border-[var(--border-2)] pt-5 text-[var(--text-2)]">
            Signal is 30% of a match with a role. Skills are 55% and level is 15%. No score rejects anyone. People decide.
          </p>
        </div>
      </section>

      <section className="band py-16 sm:py-24">
        <div className="inner grid gap-x-16 gap-y-12 md:grid-cols-2">
          <div>
            <h2 className="font-serif text-3xl font-normal leading-tight sm:text-4xl">Looking for work?</h2>
            <p className="mt-3 max-w-[40ch] text-[var(--text-2)]">Sign in to see your own Signal and how you match each open role.</p>
            <Link href="/login" className="btn btn-primary mt-6">Sign in with GitHub</Link>
          </div>
          <div>
            <h2 className="font-serif text-3xl font-normal leading-tight sm:text-4xl">Hiring?</h2>
            <p className="mt-3 max-w-[40ch] text-[var(--text-2)]">See how posting, ranking and assessments work for teams.</p>
            <Link href="/hiring-teams" className="btn btn-ghost mt-6">Read about hiring on Crew</Link>
          </div>
        </div>
      </section>
    </>
  );
}
