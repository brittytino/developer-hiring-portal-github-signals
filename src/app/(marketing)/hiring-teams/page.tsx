import type { Metadata } from "next";
import Link from "next/link";
import { BarChart3, CalendarCheck, ClipboardList, MessageCircle, NotebookPen, Users } from "lucide-react";
import { computeJobMatch, MATCH_WEIGHTS, matchLabel } from "@/lib/scoring";
import { Pip } from "@/components/art/pip";
import { SceneCta, SceneHero } from "@/components/marketing/scene-hero";
import { Ring } from "@/components/ui/charts";
import { IconTile, type Tone } from "@/components/ui/stat-tile";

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
  { title: "Score it, then interview", text: "Rate each criterion and Crew adds up the total. A pass moves the candidate to interview, and you propose a time in Crew." },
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

const TOOLS: { icon: typeof Users; tone: Tone; title: string; text: string }[] = [
  { icon: MessageCircle, tone: "blue", title: "Messages", text: "Write to any applicant. Everyone managing the role shares the conversation." },
  { icon: CalendarCheck, tone: "violet", title: "Interview times", text: "Propose a slot. The candidate confirms it or tells you what suits them." },
  { icon: NotebookPen, tone: "sun", title: "Private notes", text: "Keep notes on an applicant that only your team can read." },
  { icon: ClipboardList, tone: "coral", title: "Reusable tasks", text: "Write an assessment once and assign it again on the next applicant." },
  { icon: BarChart3, tone: "mint", title: "Analytics", text: "See how many applicants reach each stage, and how long the first review takes." },
  { icon: Users, tone: "blue", title: "Job managers", text: "Add colleagues to a role so they can review, score and message too." },
];
const STEP_COLORS = ["#C3CCFF", "#FFC94A", "#8FE3C6", "#D9CEFF", "#FF9C8D", "#FFE08A"];

export default function HiringTeamsPage() {
  const match = computeJobMatch({
    jobSkills: JOB.skills, jobLevel: JOB.level, candidateSkills: ["TypeScript", "Next.js", "MySQL"], candidateLevel: "mid", signalScore: SIGNAL,
  });
  const parts = [
    { label: "Skills", color: "var(--mint)", weight: MATCH_WEIGHTS.skills, value: match.skillFit ?? 0, text: "TypeScript matches. Next.js covers React. MySQL is close to PostgreSQL, so it counts as half. Docker is missing." },
    { label: "Signal", color: "var(--blue)", weight: MATCH_WEIGHTS.signal, value: match.signal, text: "Their GitHub score, from stars, merged pull requests, activity, range and followers." },
    { label: "Level", color: "var(--violet)", weight: MATCH_WEIGHTS.experience, value: match.experienceFit ?? 0, text: "Mid level, for a mid-level role." },
  ];

  return (
    <>
      <SceneHero
        mood="aurora" pose="point" title="See the work before the interview."
        sub="Applicants on Crew come with the code they've written. You get a ranked list, a task round that's scored the same way for everyone, and one place to move people forward."
      >
        <Link href="/hiring-access" className="btn btn-scene btn-lg">Request hiring access</Link>
        <Link href="/jobs" className="btn btn-scene-line btn-lg">See how postings look</Link>
      </SceneHero>

      <section className="band py-16 sm:py-28">
        <div className="inner">
          <h2 className="display text-[2.5rem] leading-[1] sm:text-6xl">From request to offer</h2>
          <ol className="mt-10 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex flex-col justify-between gap-8 rounded-[28px] p-6 text-[#14163A] sm:p-7 lg:min-h-[270px]" style={{ background: STEP_COLORS[i] }}>
                <span aria-hidden className="figure text-[4.5rem]">{i + 1}</span>
                <div><h3 className="display text-2xl text-[#14163A]">{s.title}</h3><p className="mt-2 text-[1.0625rem]">{s.text}</p></div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="band bg-[#1D2050] py-16 text-white sm:py-28">
        <div className="inner grid items-center gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.25fr]">
          <div>
            <h2 className="display text-[2.5rem] leading-[1] text-white sm:text-6xl">A match score you can argue with</h2>
            <p className="mt-5 max-w-[42ch] text-lg text-white/85">
              Nothing is hidden behind the number. If your role lists no skills, or a candidate hasn&apos;t given a level, that part is left out so nobody is marked down for it.
            </p>
            <Pip pose="search" shadow={false} className="mt-8 hidden w-[240px] lg:block" />
          </div>
          <figure className="rounded-[28px] bg-[var(--surface)] p-6 text-[var(--text)] sm:p-9">
            <figcaption className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <Ring value={match.score} size={124} stroke={14} color="var(--mint)" label={`Match ${match.score} of 100`}><span className="figure text-[2.5rem]">{match.score}</span></Ring>
              <div className="min-w-0">
                <p className="text-sm text-[var(--muted)]">Worked example</p>
                <p className="display text-2xl">{matchLabel(match.score)}</p>
                <p className="mt-1.5 text-[var(--text-2)]">The role is mid level and asks for {JOB.skills.slice(0, -1).join(", ")} and {JOB.skills.at(-1)}. The applicant lists TypeScript, Next.js and MySQL.</p>
              </div>
            </figcaption>
            <dl className="mt-7 space-y-5">
              {parts.map((p) => (
                <div key={p.label}>
                  <dt className="flex items-baseline justify-between gap-4 text-lg font-bold"><span>{p.label} <span className="text-base font-medium text-[var(--muted)]">{p.weight}% of the score</span></span><span className="figure text-2xl">{p.value}</span></dt>
                  <dd>
                    <span aria-hidden className="mt-1.5 block h-3.5 overflow-hidden rounded-full bg-[var(--surface-3)]"><span className="block h-full rounded-full" style={{ width: `${p.value}%`, background: p.color }} /></span>
                    <span className="mt-2 block text-[var(--text-2)]">{p.text}</span>
                  </dd>
                </div>
              ))}
            </dl>
          </figure>
        </div>
      </section>

      <section className="band py-16 sm:py-28">
        <div className="inner">
          <h2 className="display max-w-[16ch] text-[2.5rem] leading-[1] sm:text-6xl">What your team works with</h2>
          <ul className="mt-10 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {TOOLS.map((t) => (
              <li key={t.title} className="panel rounded-[28px] p-6">
                <IconTile icon={t.icon} tone={t.tone} className="h-14 w-14 rounded-[18px] [&>svg]:h-7 [&>svg]:w-7" />
                <h3 className="mt-5 text-xl font-bold tracking-tight">{t.title}</h3>
                <p className="mt-1.5 text-[1.0625rem] text-[var(--text-2)]">{t.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="band tone-violet py-16 text-[var(--text)] sm:py-28">
        <div className="inner grid gap-x-16 gap-y-8 lg:grid-cols-[1fr_1.6fr]">
          <div>
            <h2 className="display text-[2.5rem] leading-[1] sm:text-6xl">Worth knowing first</h2>
            <Pip pose="read" shadow={false} className="mt-8 hidden w-[230px] lg:block" />
          </div>
          <dl className="grid gap-3.5 sm:grid-cols-2">
            {FAIR.map((f) => (
              <div key={f.title} className="rounded-[26px] bg-[var(--surface)] p-6">
                <dt className="text-xl font-bold leading-snug tracking-tight">{f.title}</dt>
                <dd className="mt-2.5 text-[1.0625rem] text-[var(--text-2)]">{f.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <SceneCta mood="day" pose="mail" title="Tell us who you need" sub="Sign in with GitHub and send a short request. An admin reads every one.">
        <Link href="/hiring-access" className="btn btn-scene btn-lg">Request hiring access</Link>
      </SceneCta>
    </>
  );
}
