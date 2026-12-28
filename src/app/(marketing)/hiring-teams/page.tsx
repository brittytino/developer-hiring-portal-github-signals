import type { Metadata } from "next";
import Link from "next/link";
import { computeJobMatch, MATCH_WEIGHTS, matchLabel } from "@/lib/scoring";

export const metadata: Metadata = {
  title: "For hiring teams | Crew",
  description: "Post a role, get applicants ranked on skills, public code and level, and test them with a scored task before you interview.",
  alternates: { canonical: "https://crew.tinobritty.in/hiring-teams" },
};

const STEPS = [
  { title: "Ask for hiring access", text: "Sign in with GitHub and tell us your company, work email and what you're hiring for. An admin reviews every request." },
  { title: "Post the role", text: "List the skills you'd actually test for, the level and the pay. Paid roles need a pay range. An admin checks the posting before it goes live." },
  { title: "Read applicants in order of match", text: "Each person arrives with their repos, languages, resume and a match score you can take apart." },
  { title: "Set a task", text: "Write a brief once, with a weighted rubric and a pass mark. Assign it to one person or many, each with a deadline." },
  { title: "Score it, then interview", text: "Rate each criterion and Crew adds up the total. A pass moves the candidate to interview." },
  { title: "Make the offer", text: "Mark it in Crew and the candidate is told straight away. You agree the details between you." },
];

const JOB = { skills: ["TypeScript", "React", "PostgreSQL", "Docker"], level: "mid" };
const SIGNAL = 48;

const FAIR = [
  { title: "You see people who applied, not a database", text: "Crew doesn't sell access to profiles. That keeps outreach spam away from developers, and it means your role has to earn its applicants." },
  { title: "The score never rejects anyone", text: "It orders your list. Moving someone forward or closing their application is always your decision." },
  { title: "Public code isn't the whole person", text: "Someone who has worked in private repos for years will have a quiet Signal. Read the resume, and let the task settle it." },
  { title: "Candidates always hear back", text: "They're notified when you start reviewing, set a task, move them to interview, make an offer or say no." },
];

export default function HiringTeamsPage() {
  const match = computeJobMatch({
    jobSkills: JOB.skills, jobLevel: JOB.level, candidateSkills: ["TypeScript", "Next.js", "MySQL"], candidateLevel: "mid", signalScore: SIGNAL,
  });
  const parts = [
    { label: "Skills", weight: MATCH_WEIGHTS.skills, value: match.skillFit ?? 0, text: "TypeScript matches. Next.js covers React. MySQL is close to PostgreSQL, so it counts as half. Docker is missing." },
    { label: "Signal", weight: MATCH_WEIGHTS.signal, value: match.signal, text: "Their GitHub score, from stars, merged pull requests, activity, range and followers." },
    { label: "Level", weight: MATCH_WEIGHTS.experience, value: match.experienceFit ?? 0, text: "Mid level, for a mid-level role." },
  ];

  return (
    <>
      <section className="band pb-14 pt-12 sm:pb-20 sm:pt-20">
        <div className="inner grid items-end gap-x-16 gap-y-8 lg:grid-cols-[1.3fr_1fr]">
          <h1 className="font-serif text-[3.25rem] font-normal leading-[0.98] tracking-tight sm:text-7xl lg:text-8xl">See the work before the interview.</h1>
          <div>
            <p className="text-lg text-[var(--text-2)]">
              Applicants on Crew come with the code they&apos;ve written. You get a ranked list, a task round that&apos;s scored the same way for everyone, and one place to move people forward.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/hiring-access" className="btn btn-primary btn-lg">Request hiring access</Link>
            </div>
          </div>
        </div>
      </section>

      <section className="band border-t border-[var(--border)] py-16 sm:py-24">
        <div className="inner">
          <h2 className="font-serif text-4xl font-normal leading-[1.05] tracking-tight sm:text-5xl">From request to offer</h2>
          <ol className="mt-10 grid gap-x-12 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="border-t border-[var(--text)] pt-4">
                <span aria-hidden className="tabular text-[var(--muted)]">{i + 1}</span>
                <h3 className="mt-1 text-lg font-semibold">{s.title}</h3>
                <p className="mt-1.5 text-[var(--text-2)]">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="band bg-[var(--surface-2)] py-16 sm:py-24">
        <div className="inner grid gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.35fr]">
          <div>
            <h2 className="font-serif text-4xl font-normal leading-[1.05] tracking-tight sm:text-5xl">A match score you can argue with</h2>
            <p className="mt-5 text-[1.0625rem] text-[var(--text-2)]">
              Nothing is hidden behind the number. If your role lists no skills, or a candidate hasn&apos;t given a level, that part is left out so nobody is marked down for it.
            </p>
          </div>
          <figure className="panel p-5 sm:p-7">
            <figcaption>
              <p className="text-sm text-[var(--muted)]">Worked example</p>
              <p className="mt-1">
                <strong className="font-semibold">The role</strong> is mid level and asks for {JOB.skills.slice(0, -1).join(", ")} and {JOB.skills.at(-1)}. <strong className="font-semibold">The applicant</strong> lists TypeScript, Next.js and MySQL.
              </p>
            </figcaption>
            <dl className="mt-5 border-t border-[var(--border)]">
              {parts.map((p) => (
                <div key={p.label} className="grid grid-cols-[1fr_auto] gap-x-6 border-b border-[var(--border)] py-4">
                  <dt className="font-semibold">{p.label}, {p.weight}% of the score</dt>
                  <dd className="tabular font-semibold">{p.value}</dd>
                  <dd className="col-start-1 mt-0.5 text-[var(--muted)]">{p.text}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-5 flex items-baseline gap-2.5">
              <span className="figure text-5xl">{match.score}</span>
              <span className="text-[var(--muted)]">of 100, {matchLabel(match.score).toLowerCase()}</span>
            </p>
          </figure>
        </div>
      </section>

      <section className="band py-16 sm:py-24">
        <div className="inner max-w-[52rem]!">
          <h2 className="font-serif text-4xl font-normal leading-[1.05] tracking-tight sm:text-5xl">Worth knowing first</h2>
          <dl className="mt-8">
            {FAIR.map((f) => (
              <div key={f.title} className="grid gap-x-10 gap-y-1.5 border-t border-[var(--border)] py-6 md:grid-cols-[1fr_1.4fr]">
                <dt className="text-lg font-semibold leading-snug">{f.title}</dt>
                <dd className="text-[var(--text-2)]">{f.text}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Link href="/hiring-access" className="btn btn-primary btn-lg">Request hiring access</Link>
            <Link href="/jobs" className="link">See how postings look</Link>
          </div>
        </div>
      </section>
    </>
  );
}
