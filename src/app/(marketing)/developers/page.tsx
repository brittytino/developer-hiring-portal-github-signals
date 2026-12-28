import type { Metadata } from "next";
import Link from "next/link";
import { Bell, Building2, CalendarCheck, Check, EyeOff, MessageCircle, Sparkles } from "lucide-react";
import { prisma } from "@/lib/db";
import { liveJobsWhere } from "@/lib/jobs";
import { computeSignalScore, signalLabel, type SignalInput } from "@/lib/scoring";
import { HowItWorks } from "@/components/how-it-works";
import { JobCard, type JobCardJob } from "@/components/job/job-card";
import { SignalParts } from "@/components/signal-bar";
import { Pip } from "@/components/art/pip";
import { SceneCta, SceneHero } from "@/components/marketing/scene-hero";
import { Ring } from "@/components/ui/charts";
import { IconTile, type Tone } from "@/components/ui/stat-tile";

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

const TOOLS: { icon: typeof Bell; tone: Tone; title: string; text: string }[] = [
  { icon: Bell, tone: "sun", title: "Job alerts", text: "Describe the role you want. When a match goes live, you get one notification." },
  { icon: Sparkles, tone: "violet", title: "Insights", text: "The skills you don't list yet, ordered by how many open roles ask for them." },
  { icon: MessageCircle, tone: "blue", title: "Messages", text: "One conversation per application. The hiring team writes first, and you reply in Crew." },
  { icon: CalendarCheck, tone: "mint", title: "Interviews", text: "Confirm a proposed time, or decline and suggest a better one. Then add it to your calendar." },
  { icon: Building2, tone: "coral", title: "Company pages", text: "Every open role at a company, with the skills they ask for most." },
];

const GAIN_TONES = ["tone-sun", "tone-violet", "tone-blue", "tone-mint", "tone-coral"];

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
      <SceneHero
        mood="dawn" pose="code" title="Your code is your resume."
        sub="Sign in with GitHub and Crew builds the first draft of your profile from work you've already done. Finish it once, then apply to any role in one tap. No cover letters."
      >
        <Link href="/login" className="btn btn-scene btn-lg">Create your profile</Link>
        <Link href="/jobs" className="btn btn-scene-line btn-lg">See open roles</Link>
      </SceneHero>

      <section className="band py-16 sm:py-28">
        <div className="inner">
          <div className="grid items-end gap-x-16 gap-y-5 lg:grid-cols-2">
            <h2 className="display text-[2.5rem] leading-[1] sm:text-6xl">You don&apos;t need to be famous on GitHub</h2>
            <div>
              <p className="text-lg text-[var(--text-2)]">
                Your Signal is a score from 0 to 100. Every part of it flattens out as it grows, so early progress counts most and huge numbers can&apos;t drown out steady work.
              </p>
              <HowItWorks topic="signal" label="How it's scored" className="mt-4" />
            </div>
          </div>
          <div className="mt-10 grid gap-4 lg:grid-cols-2">
            {EXAMPLES.map((e, i) => {
              const { score, components } = computeSignalScore(e.input);
              return (
                <figure key={e.title} className="panel flex flex-col justify-between rounded-[28px] p-6 sm:p-8">
                  <figcaption className="flex items-start gap-5">
                    <Ring value={score} size={112} stroke={13} color={i ? "var(--violet)" : "var(--blue)"} label={`Signal ${score} of 100`}><span className="figure text-[2.5rem]">{score}</span></Ring>
                    <div className="min-w-0">
                      <p className="text-sm text-[var(--muted)]">Example, not a real person</p>
                      <h3 className="mt-1 text-xl font-bold leading-snug tracking-tight">{e.title}</h3>
                      <p className="mt-1 font-semibold text-[var(--text-2)]">{signalLabel(score)}</p>
                    </div>
                  </figcaption>
                  <p className="my-6 text-[var(--text-2)]">{e.text}</p>
                  <SignalParts components={components} />
                </figure>
              );
            })}
          </div>
        </div>
      </section>

      <section className="band bg-[#1D2050] py-16 text-white sm:py-28">
        <div className="inner">
          <h2 className="display max-w-[14ch] text-[2.5rem] leading-[1] text-white sm:text-6xl">What moves the score</h2>
          <p className="mt-4 text-lg text-white/80">Worked out with the same formula that scores your profile.</p>
          <dl className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {GAINS.map(([label, n], i) => (
              <div key={label} className={`${GAIN_TONES[i]} flex min-h-[150px] flex-col-reverse justify-between rounded-[26px] p-5 lg:min-h-[230px]`}>
                <dt className="text-lg font-bold leading-snug text-[var(--text)]">{label}</dt>
                <dd><span className="figure text-[3.5rem]">+{n}</span> <span className="font-semibold">{n === 1 ? "point" : "points"}</span></dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="band py-16 sm:py-28">
        <div className="inner grid gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.3fr]">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <h2 className="display text-[2.5rem] leading-[1] sm:text-6xl">After you apply, and before</h2>
            <p className="mt-4 max-w-[40ch] text-lg text-[var(--text-2)]">Your whole search stays in the same place.</p>
            <Pip pose="mail" className="mt-8 hidden w-[250px] lg:block" />
          </div>
          <ul className="space-y-3">
            {TOOLS.map((t) => (
              <li key={t.title} className="panel flex gap-5 p-5 sm:p-6">
                <IconTile icon={t.icon} tone={t.tone} className="h-14 w-14 rounded-[18px] [&>svg]:h-7 [&>svg]:w-7" />
                <div className="min-w-0"><h3 className="text-xl font-bold tracking-tight">{t.title}</h3><p className="mt-1 text-[1.0625rem] text-[var(--text-2)]">{t.text}</p></div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="band tone-mint py-16 text-[var(--text)] sm:py-28">
        <div className="inner">
          <div className="flex items-end justify-between gap-6">
            <div className="md:pb-10">
              <h2 className="display max-w-[14ch] text-[2.5rem] leading-[1] sm:text-6xl">You decide who sees your profile</h2>
              <p className="mt-4 max-w-[50ch] text-lg text-[var(--text-2)]">
                Hiring teams can&apos;t browse or search candidates on Crew. A team sees you when you apply to one of their roles.
              </p>
            </div>
            <Pip pose="shield" shadow={false} className="hidden w-[210px] md:block" />
          </div>
          <div className="mt-8 grid gap-4 md:mt-0 md:grid-cols-2">
            <SeenList title="A team you apply to sees" items={SEEN} />
            <SeenList title="They never see" items={UNSEEN} hidden />
          </div>
        </div>
      </section>

      {jobs.length > 0 && (
        <section className="band py-16 sm:py-28">
          <div className="inner">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <h2 className="display text-[2.5rem] leading-[1] sm:text-6xl">Newest roles</h2>
              <Link href="/jobs" className="btn btn-ghost">All open roles</Link>
            </div>
            <div className="job-grid">{jobs.map((job) => <JobCard key={job.id} job={job} canSave={false} />)}</div>
          </div>
        </section>
      )}

      <SceneCta mood="day" pose="wave" title="See your own Signal" sub="Crew reads your public work and your email address. It can't change anything on GitHub.">
        <Link href="/login" className="btn btn-scene btn-lg">Sign in with GitHub</Link>
      </SceneCta>
    </>
  );
}

function SeenList({ title, items, hidden }: { title: string; items: string[]; hidden?: boolean }) {
  const Icon = hidden ? EyeOff : Check;
  return (
    <div className="panel relative rounded-[28px] p-6 sm:p-8">
      <h3 className="display text-2xl">{title}</h3>
      <ul className="mt-5 space-y-3.5">
        {items.map((i) => (
          <li key={i} className="flex gap-3 text-[1.0625rem] text-[var(--text-2)]">
            <span aria-hidden className={`${hidden ? "tone-coral" : "tone-mint"} mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg`}><Icon className="h-4 w-4" strokeWidth={2.6} /></span>{i}
          </li>
        ))}
      </ul>
    </div>
  );
}
