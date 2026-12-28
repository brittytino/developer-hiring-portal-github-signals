import type { Metadata } from "next";
import Link from "next/link";
import { CalendarCheck, ClipboardList, FileText, Github, PartyPopper, Send, UserRoundPen, type LucideIcon } from "lucide-react";
import { computeSignalScore, MATCH_WEIGHTS } from "@/lib/scoring";
import { SIGNAL_COLORS, SignalBar } from "@/components/signal-bar";
import { Pip } from "@/components/art/pip";
import { SceneHero } from "@/components/marketing/scene-hero";
import { ShareBar } from "@/components/ui/charts";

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
  { name: "Interview", dev: "Passing the task moves you here. The team proposes a time, and you confirm it or suggest another.", team: "You only interview people whose task you've already passed. Propose a time and message them in Crew." },
  { name: "Offer", dev: "You're notified, and the team sends you the details.", team: "Mark the offer in Crew. The terms are between you and the candidate." },
];

const STAGE_LOOK: { icon: LucideIcon; tone: string }[] = [
  { icon: Github, tone: "tone-blue" }, { icon: UserRoundPen, tone: "tone-violet" }, { icon: Send, tone: "tone-sun" }, { icon: FileText, tone: "tone-coral" },
  { icon: ClipboardList, tone: "tone-violet" }, { icon: CalendarCheck, tone: "tone-mint" }, { icon: PartyPopper, tone: "tone-sun" },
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
      <SceneHero mood="dusk" pose="read" title="Start with the code." sub="Most hiring starts with a document about the work. For developers, a lot of the work itself is already public. You can read it, run it and see whether other people use it." />

      <section className="band py-16 sm:py-28">
        <div className="inner grid gap-x-16 gap-y-6 lg:grid-cols-2">
          <p className="display text-[1.75rem] leading-[1.15] tracking-[-0.025em] sm:text-4xl sm:leading-[1.12]">So Crew puts that first. Developers apply with what they&apos;ve built. Teams see that work alongside the resume, and test it with a task before they ask for an interview.</p>
          <p className="text-lg text-[var(--text-2)] sm:text-xl sm:leading-relaxed lg:self-end">We also think you should know how you&apos;re being judged. Everything that affects your score is on this page.</p>
        </div>
      </section>

      <section className="band pb-16 sm:pb-28">
        <div className="inner">
          <h2 className="display text-[2.5rem] leading-[1] sm:text-6xl">Both sides, stage by stage</h2>
          <ol className="mt-10 space-y-3">
            {STAGES.map((s, i) => {
              const { icon: Icon, tone } = STAGE_LOOK[i]!;
              return (
                <li key={s.name} className="panel grid overflow-hidden rounded-[26px] md:grid-cols-[15rem_1fr_1fr]">
                  <div className={`${tone} flex items-center gap-4 p-5 md:p-6`}>
                    <Icon aria-hidden className="h-8 w-8 shrink-0" strokeWidth={2} />
                    <h3 className="display text-2xl text-[var(--text)]">{s.name}</h3>
                  </div>
                  <p className="px-5 pt-5 text-[1.0625rem] text-[var(--text-2)] md:p-6"><strong className="block font-bold text-[var(--text)]">If you&apos;re a developer</strong>{s.dev}</p>
                  <p className="p-5 text-[1.0625rem] text-[var(--text-2)] md:border-l md:border-[var(--border)] md:p-6"><strong className="block font-bold text-[var(--text)]">If you&apos;re hiring</strong>{s.team}</p>
                </li>
              );
            })}
          </ol>
          <p className="mt-5 text-[1.0625rem] text-[var(--muted)]">A team can close an application at any stage. The candidate is always told.</p>
        </div>
      </section>

      <section className="band bg-[#1D2050] py-16 text-white sm:py-28">
        <div className="inner">
          <div className="flex items-end justify-between gap-8">
            <div>
              <h2 className="display text-[2.5rem] leading-[1] text-white sm:text-6xl">How the Signal is scored</h2>
              <p className="mt-5 max-w-[54ch] pb-10 text-lg text-white/85">
                Five parts add up to 100. Each one flattens out as it grows, so a few very large numbers can&apos;t carry a profile and dozens of empty repos won&apos;t lift one. It refreshes about every six hours.
              </p>
            </div>
            <Pip pose="trophy" shadow={false} className="hidden w-[230px] md:block" />
          </div>
          <figure className="rounded-[28px] bg-[var(--surface)] p-6 text-[var(--text)] sm:p-9">
            <SignalBar components={example.components} height={26} />
            <figcaption className="mt-3 text-[var(--muted)]">
              Example, not a real person: a score of {example.score}. Each segment is one part of the score, filled by the points earned.
            </figcaption>
          </figure>
          <dl className="mt-3.5 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-6">
            {example.components.map((c, i) => (
              <div key={c.key} className={`flex flex-col rounded-[26px] bg-[var(--surface)] p-6 text-[var(--text)] ${i < 2 ? "lg:col-span-3" : "lg:col-span-2"}`}>
                <dt className="flex items-center justify-between gap-3">
                  <span className="display text-2xl">{c.label}</span>
                  <span className="figure rounded-xl px-3 py-1.5 text-2xl" style={{ background: SIGNAL_COLORS[c.key], color: c.key === "contributions" || c.key === "impact" ? "#fff" : "#14163A" }}><span className="sr-only">worth </span>{c.weight}<span className="sr-only"> points</span></span>
                </dt>
                <dd className="mt-4 text-[1.0625rem] text-[var(--text-2)]">{PARTS[c.key].what}</dd>
                <dd className="mt-auto pt-3 font-semibold">Full marks at {PARTS[c.key].full}.</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="band py-16 sm:py-28">
        <div className="inner grid items-center gap-x-16 gap-y-8 lg:grid-cols-2">
          <div>
            <h2 className="display text-[2.5rem] leading-[1] sm:text-6xl">And how it counts in a match</h2>
            <p className="mt-4 max-w-[44ch] text-lg text-[var(--text-2)]">No score rejects anyone. People decide.</p>
          </div>
          <div className="panel rounded-[28px] p-6 sm:p-9">
            <ShareBar height={34} data={[
              { label: "Skills", value: MATCH_WEIGHTS.skills, color: "var(--mint)" }, { label: "Signal", value: MATCH_WEIGHTS.signal, color: "#3A55FF" }, { label: "Level", value: MATCH_WEIGHTS.experience, color: "var(--violet)" },
            ]} />
          </div>
        </div>
      </section>

      <section className="grid text-[#14163A] md:grid-cols-2">
        <Side color="#FFC94A" pose="code" title="Looking for work?" text="Sign in to see your own Signal and how you match each open role." href="/login" label="Sign in with GitHub" />
        <Side color="#8FE3C6" pose="search" title="Hiring?" text="See how posting, ranking and assessments work for teams." href="/hiring-teams" label="Read about hiring on Crew" />
      </section>
    </>
  );
}

function Side({ color, pose, title, text, href, label }: { color: string; pose: "code" | "search"; title: string; text: string; href: string; label: string }) {
  return (
    <div className="flex flex-col items-start px-5 pt-14 sm:px-10 lg:px-16" style={{ background: color }}>
      <h2 className="display text-[2.5rem] text-[#14163A] sm:text-5xl">{title}</h2>
      <p className="mt-3 max-w-[36ch] text-lg">{text}</p>
      <Link href={href} className="btn btn-lg mt-6 bg-[#14163A] text-white hover:bg-[#2A2D5C]">{label}</Link>
      <Pip pose={pose} shadow={false} className="ml-auto mt-4 w-[210px] sm:w-[260px]" />
    </div>
  );
}
