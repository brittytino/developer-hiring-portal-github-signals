import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { liveJobsWhere } from "@/lib/jobs";
import { computeSignalScore, signalLabel, type SignalInput } from "@/lib/scoring";
import { HowItWorks } from "@/components/how-it-works";
import { JobCard, type JobCardJob } from "@/components/job/job-card";
import { SignalBar } from "@/components/signal-bar";

export const metadata: Metadata = {
  title: "For developers | Crew",
  description: "Apply for developer jobs with your GitHub work instead of a cover letter. See how your Signal is scored and what teams see.",
  alternates: { canonical: "https://crew.tinobritty.in/developers" },
};

const EXAMPLES: { title: string; text: string; input: SignalInput }[] = [
  {
    title: "Two years of side projects",
    text: "12 stars, 8 merged pull requests, 400 commits, 10 repos in 3 languages, 9 followers. Pushed this week.",
    input: { stars: 12, mergedPRs: 8, commits: 400, repoCount: 10, activeRepos90d: 3, languageCount: 3, followers: 9, daysSincePush: 3 },
  },
  {
    title: "A regular contributor with no hit project",
    text: "5 stars, 70 merged pull requests, 1,200 commits, 12 repos in 4 languages, 25 followers. Pushed yesterday.",
    input: { stars: 5, mergedPRs: 70, commits: 1200, repoCount: 12, activeRepos90d: 5, languageCount: 4, followers: 25, daysSincePush: 1 },
  },
];

const points = (input: SignalInput) => computeSignalScore(input).components.reduce((n, c) => n + c.points, 0);
/** What a change is worth, from the same function that scores real profiles. */
const worth = (from: SignalInput, to: SignalInput) => Math.round(points(to) - points(from));

const GAINS: [string, number][] = [
  ["Your first 10 stars", worth({}, { stars: 10 })],
  ["The next 90 stars", worth({ stars: 10 }, { stars: 100 })],
  ["Your first 5 merged pull requests", worth({}, { mergedPRs: 5 })],
  ["Going from 1 to 5 active repos", worth({ activeRepos90d: 1, daysSincePush: 0 }, { activeRepos90d: 5, daysSincePush: 0 })],
  ["Pushing again after six months away", worth({ daysSincePush: 180 }, { daysSincePush: 0 })],
];

const SEEN = [
  "Your name, photo, role, level, location and bio",
  "Your skills, languages and pinned repos",
  "Your Signal, with all five parts shown separately",
  "Your resume and contact email",
  "Any task you submit to them",
];
const UNSEEN = [
  "Jobs you've saved",
  "Your applications to other companies",
  "The names of private repos",
  "Your GitHub token, if you add one",
];

export default async function DevelopersPage() {
  let jobs: JobCardJob[] = [];
  try {
    jobs = await prisma.job.findMany({
      where: liveJobsWhere(),
      orderBy: { createdAt: "desc" },
      take: 3,
      select: {
        id: true, slug: true, title: true, company: true, logoUrl: true, location: true, salary: true,
        difficulty: true, workType: true, isRemote: true, skills: true, createdAt: true,
      },
    });
  } catch (error) {
    console.error("[developers] failed to load roles", error);
  }

  return (
    <>
      <section className="band pb-16 pt-12 sm:pb-24 sm:pt-24">
        <div className="inner">
          <h1 className="max-w-[14ch] font-serif text-[3.25rem] font-normal leading-[0.98] tracking-tight sm:text-7xl lg:text-8xl">Your code is your resume.</h1>
          <p className="mt-6 max-w-[52ch] text-lg text-[var(--text-2)]">
            Sign in with GitHub and Crew builds the first draft of your profile from work you&apos;ve already done. Finish it once, then apply to any role in one tap. No cover letters.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/login" className="btn btn-primary btn-lg">Create your profile</Link>
            <Link href="/jobs" className="btn btn-ghost btn-lg">See open roles</Link>
          </div>
        </div>
      </section>

      <section className="band border-t border-[var(--border)] py-16 sm:py-24">
        <div className="inner grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
          <div>
            <h2 className="font-serif text-4xl font-normal leading-[1.05] tracking-tight sm:text-5xl">You don&apos;t need to be famous on GitHub</h2>
            <p className="mt-5 text-[1.0625rem] text-[var(--text-2)]">
              Your Signal is a score from 0 to 100. Every part of it flattens out as it grows, so early progress counts most and huge numbers can&apos;t drown out steady work.
            </p>
            <HowItWorks topic="signal" label="How it's scored" className="mt-6" />
          </div>
          <div className="space-y-5">
            {EXAMPLES.map((e) => {
              const { score, components } = computeSignalScore(e.input);
              return (
                <figure key={e.title} className="panel p-5 sm:p-6">
                  <figcaption>
                    <p className="text-sm text-[var(--muted)]">Example, not a real person</p>
                    <p className="mt-1 font-semibold">{e.title}</p>
                    <p className="mt-0.5 text-[var(--muted)]">{e.text}</p>
                  </figcaption>
                  <p className="mb-4 mt-5 flex items-baseline gap-2">
                    <span className="figure text-5xl">{score}</span>
                    <span className="text-[var(--muted)]">of 100, {signalLabel(score).toLowerCase()}</span>
                  </p>
                  <SignalBar components={components} height={10} />
                  <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                    {components.map((c) => (
                      <li key={c.key}><span className="text-[var(--muted)]">{c.label}</span> <span className="tabular font-medium">{Math.round(c.points)}/{c.weight}</span></li>
                    ))}
                  </ul>
                </figure>
              );
            })}
          </div>
        </div>
      </section>

      <section className="band bg-[var(--surface-2)] py-16 sm:py-24">
        <div className="inner max-w-[46rem]!">
          <h2 className="font-serif text-4xl font-normal leading-[1.05] tracking-tight sm:text-5xl">What moves the score</h2>
          <p className="mt-4 text-[1.0625rem] text-[var(--text-2)]">Worked out with the same formula that scores your profile.</p>
          <dl className="mt-8">
            {GAINS.map(([label, n]) => (
              <div key={label} className="flex items-baseline justify-between gap-6 border-t border-[var(--border-2)] py-4">
                <dt className="text-lg">{label}</dt>
                <dd className="tabular shrink-0 text-lg font-semibold">{n} {n === 1 ? "point" : "points"}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="band py-16 sm:py-24">
        <div className="inner">
          <h2 className="max-w-[18ch] font-serif text-4xl font-normal leading-[1.05] tracking-tight sm:text-5xl">You decide who sees your profile</h2>
          <p className="mt-5 max-w-[56ch] text-[1.0625rem] text-[var(--text-2)]">
            Hiring teams can&apos;t browse or search candidates on Crew. A team sees you when you apply to one of their roles.
          </p>
          <div className="mt-10 grid gap-x-16 gap-y-10 md:grid-cols-2">
            <SeenList title="A team you apply to sees" items={SEEN} />
            <SeenList title="They never see" items={UNSEEN} />
          </div>
        </div>
      </section>

      {jobs.length > 0 && (
        <section className="band border-t border-[var(--border)] py-16 sm:py-24">
          <div className="inner">
            <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="font-serif text-4xl font-normal leading-[1.05] tracking-tight sm:text-5xl">Newest roles</h2>
              <Link href="/jobs" className="link">All open roles</Link>
            </div>
            <div className="rows">{jobs.map((job) => <JobCard key={job.id} job={job} canSave={false} />)}</div>
          </div>
        </section>
      )}
    </>
  );
}

function SeenList({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h3 className="section-title">{title}</h3>
      <ul className="divide-theme mt-3 border-y border-[var(--border)]">
        {items.map((i) => <li key={i} className="py-3 text-[var(--text-2)]">{i}</li>)}
      </ul>
    </div>
  );
}
