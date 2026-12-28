import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, Building2, ChevronDown, ClipboardList, FileText, MessagesSquare, PartyPopper, Send, type LucideIcon } from "lucide-react";
import { Pip } from "@/components/art/pip";
import { JobCard, type JobCardJob } from "@/components/job/job-card";
import { SceneCta } from "@/components/marketing/scene-hero";
import { MATCH_WEIGHTS } from "@/lib/scoring";
import { cn } from "@/lib/utils";
import { SignalPreview } from "./signal-preview";

const STAGES: { name: string; icon: LucideIcon; you: string; team: string }[] = [
  { name: "Apply", icon: Send, you: "One tap. Your profile, resume and Signal are the application.", team: "You appear in their list, ranked by how well you fit the role." },
  { name: "Review", icon: FileText, you: "You get an email when they start reading.", team: "They look at your repos, languages, resume and each part of your Signal." },
  { name: "Assessment", icon: ClipboardList, you: "You get a brief, any scoring guide and a deadline. Send a link to your work.", team: "They score it against the same guide you were given." },
  { name: "Interview", icon: MessagesSquare, you: "Passing the task gets you here. You don't need to ask.", team: "They propose a time, and you confirm it in Crew." },
  { name: "Offer", icon: PartyPopper, you: "Or a clear no. Either way you hear about it.", team: "Closing an application always tells the candidate." },
];

const FAQ = [
  ["Most of my work is in private repos. Does that count against me?", "Your Signal will read lower than your ability, because it only sees public work. You can add a read-only GitHub token so private repos you own are counted; their names never appear on your profile. Your skills and resume carry more weight in a match than the Signal does."],
  ["Will a low Signal get me rejected?", "No. Nothing on Crew rejects anyone automatically. The Signal is 30% of how applicants are ordered, and a person makes every decision."],
  ["What can Crew do with my GitHub account?", "Read your public profile and your email address. It can't push code, open issues or change anything."],
  ["Who can see my resume?", "Only teams whose roles you've applied to, and Crew's admins."],
  ["Who is posting these roles?", "People whose hiring request was approved by an admin. Each role is also reviewed before it goes on the board."],
];

const H2 = "display text-[2.75rem] leading-[0.98] sm:text-6xl lg:text-7xl";

/** Everything under the hero. */
export function LandingSections({ jobs, totalJobs }: { jobs: JobCardJob[]; totalJobs: number }) {
  return (
    <div className="bg-[var(--bg)]">
      <section className="band py-16 sm:py-28">
        <div className="inner">
          <h2 className={cn(H2, "max-w-[11ch]")}>What does your GitHub say?</h2>
          <p className="mb-28 mt-5 max-w-[46ch] text-lg text-[var(--text-2)] sm:mb-14 sm:text-xl">
            Your Signal is a score out of 100, worked out from what you&apos;ve shipped. The formula is the same for everyone. Try it before you sign up.
          </p>
          <SignalPreview />
        </div>
      </section>

      {/* Stages: the promise of the product, on full cobalt. */}
      <section className="band overflow-hidden bg-[#2A40E0] py-16 text-white sm:py-28">
        <div className="inner">
          <h2 className={cn(H2, "max-w-[13ch] text-white")}>You always know where you stand</h2>
          <p className="mt-5 max-w-[46ch] text-lg text-white/90 sm:text-xl">Every application moves through the same five stages. This is what happens on both sides.</p>
          <ol className="scroller -mx-5 mt-10 snap-x snap-mandatory scroll-px-5 px-5 pb-2 md:-mx-10 md:scroll-px-10 md:px-10 xl:mx-0 xl:grid xl:grid-cols-5 xl:px-0" tabIndex={0} aria-label="The five stages">
            {STAGES.map(({ name, icon: Icon, you, team }, i) => (
              <li key={name} className="flex w-[272px] snap-start flex-col rounded-[26px] bg-white p-5 text-[#14163A] xl:w-auto">
                <span className="flex items-center justify-between">
                  <span aria-hidden className="grid h-14 w-14 place-items-center rounded-2xl text-[#14163A]" style={{ background: ["#C3CCFF", "#D9CEFF", "#FFC94A", "#8FE3C6", "#FF9C8D"][i] }}><Icon className="h-7 w-7" strokeWidth={2} /></span>
                  <span aria-hidden className="figure text-5xl text-[#D9DDEE]">{i + 1}</span>
                </span>
                <h3 className="display mt-5 text-2xl text-[#14163A]">{name}</h3>
                <p className="mt-3 text-[#3B3F66]"><strong className="block font-bold text-[#14163A]">You</strong>{you}</p>
                <p className="mt-3 text-[#3B3F66]"><strong className="block font-bold text-[#14163A]">The team</strong>{team}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {jobs.length > 0 && (
        <section className="band py-16 sm:py-28">
          <div className="inner">
            <div className="mb-9 flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
              <div>
                <h2 className={H2}>Open now</h2>
                <p className="mt-4 max-w-[44ch] text-lg text-[var(--text-2)]">Sign in and each role shows how well it fits you, and which skills are missing.</p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <Link href="/jobs" className="btn btn-primary btn-lg">{totalJobs > jobs.length ? `See all ${totalJobs.toLocaleString("en-IN")} roles` : "Go to the job board"}</Link>
                <Link href="/companies" className="btn btn-ghost btn-lg">Browse companies</Link>
              </div>
            </div>
            <div className="job-grid">{jobs.map((job) => <JobCard key={job.id} job={job} />)}</div>
          </div>
        </section>
      )}

      <section className="band pb-16 sm:pb-28">
        <div className="inner">
          <h2 className={cn(H2, "max-w-[14ch]")}>The whole search, in one place</h2>
          <div className="mt-10 grid gap-3.5 md:grid-cols-6">
            <Tile tone="tone-violet" className="md:col-span-4" title="Talk to the team" text="Each application has its own conversation. The team writes first, so applying never fills your inbox.">
              <div aria-hidden className="flex items-end gap-3">
                <div className="min-w-0 flex-1 space-y-2.5 pb-6 text-[0.9375rem] font-medium">
                  <p className="w-fit max-w-full rounded-[20px] rounded-bl-md bg-[var(--surface)] px-4 py-3 text-[var(--text)]">Liked your parser. Free to talk this week?</p>
                  <p className="ml-auto w-fit max-w-full rounded-[20px] rounded-br-md bg-[#5334C4] px-4 py-3 text-white">Yes, Thursday works.</p>
                </div>
                <Pip pose="chat" shadow={false} className="w-[128px] sm:w-[190px]" />
              </div>
            </Tile>
            <Tile tone="tone-sun" className="md:col-span-2" title="Hear about it first" text="Set a job alert once. You're told when a matching role goes live.">
              <Pip pose="bell" shadow={false} className="mx-auto w-[180px]" />
            </Tile>
            <Tile tone="tone-mint" className="md:col-span-2" title="Interviews with a time" text="Confirm the slot, then add it to your own calendar.">
              <Pip pose="calendar" shadow={false} className="mx-auto w-[180px]" />
            </Tile>
            <Tile tone="tone-blue" className="md:col-span-2" title="What to learn next" text="Insights show which skills open the most roles at your level.">
              <Pip pose="read" shadow={false} className="mx-auto w-[180px]" />
            </Tile>
            <Tile tone="tone-coral" className="md:col-span-2" title="Know who's hiring" text="Each company has a page with its open roles, places and stack.">
              <div aria-hidden className="grid grid-cols-3 gap-2.5 pb-6">
                {["#3148F2", "#0B7A5A", "#6A4BE8", "#B93A2A", "#0A6C8C", "#A33A78"].map((c) => <span key={c} className="grid aspect-square place-items-center rounded-[26%] text-white" style={{ background: c }}><Building2 className="h-8 w-8" strokeWidth={1.8} /></span>)}
              </div>
            </Tile>
          </div>
        </div>
      </section>

      {/* Yellow is the one place the page speaks to the other side of the table. */}
      <section className="band bg-[#FFC94A] py-16 text-[#14163A] sm:py-28">
        <div className="inner grid items-center gap-12 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
          <div>
            <h2 className={cn(H2, "text-[#14163A]")}>Hiring? Start with people who can do it</h2>
            <p className="mt-5 max-w-[44ch] text-lg sm:text-xl">
              Applicants arrive in order of fit, with the reasons shown. Set a task, score it against your own guide, and interview the people who passed.
            </p>
            <div className="mt-8 flex flex-wrap gap-2.5">
              <Link href="/hiring-access" className="btn btn-lg bg-[#14163A] text-white hover:bg-[#2A2D5C]">Request hiring access</Link>
              <Link href="/hiring-teams" className="btn btn-lg border-[#14163A] hover:bg-[#14163A]/10">How hiring works <ArrowRight className="h-5 w-5" /></Link>
            </div>
          </div>
          <div className="relative mt-24 rounded-[28px] bg-white p-6 sm:p-8 lg:mt-20">
            <Pip pose="point" shadow={false} className="absolute -top-[122px] right-4 w-[140px] sm:right-8" />
            <h3 className="display text-2xl text-[#14163A]">How applicants are ordered</h3>
            <dl className="mt-6 space-y-5">
              {[
                { name: "Skills", weight: MATCH_WEIGHTS.skills, color: "#3148F2", text: "How many of the role's skills they have. A close one, like MySQL for PostgreSQL, counts as half." },
                { name: "GitHub Signal", weight: MATCH_WEIGHTS.signal, color: "#8A6BFF", text: "Evidence from public work." },
                { name: "Level", weight: MATCH_WEIGHTS.experience, color: "#2CC592", text: "Their experience against the level you asked for." },
              ].map((p) => (
                <div key={p.name}>
                  <dt className="flex items-baseline justify-between gap-3 text-lg font-bold">{p.name}<span className="figure text-2xl">{p.weight}%</span></dt>
                  <dd>
                    <span aria-hidden className="mt-1.5 block h-4 overflow-hidden rounded-full bg-[#E6E9F5]"><span className="block h-full rounded-full" style={{ width: `${p.weight}%`, background: p.color }} /></span>
                    <span className="mt-2 block text-[#3B3F66]">{p.text}</span>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <section className="band py-16 sm:py-28">
        <div className="inner grid gap-10 lg:grid-cols-[1fr_1.5fr] lg:gap-16">
          <div>
            <h2 className={H2}>Fair questions</h2>
            <p className="mt-4 text-lg text-[var(--text-2)]">Something else? <Link href="/help" className="link">Visit help</Link></p>
            <Pip pose="shield" className="mt-8 hidden w-[260px] lg:block" />
          </div>
          <div className="space-y-3">
            {FAQ.map(([question, answer]) => (
              <details key={question} className="panel group">
                <summary className="flex list-none items-center justify-between gap-4 p-5 text-lg font-bold leading-snug tracking-tight [&::-webkit-details-marker]:hidden">
                  {question}
                  <span aria-hidden className="tone-blue grid h-9 w-9 shrink-0 place-items-center rounded-xl"><ChevronDown className="h-5 w-5 transition-transform group-open:rotate-180" /></span>
                </summary>
                <p className="max-w-[62ch] px-5 pb-5 text-[1.0625rem] text-[var(--text-2)]">{answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <SceneCta mood="dusk" pose="celebrate" title="Your work already speaks" sub="Sign in with GitHub and the first draft of your profile is written from what you've built.">
        <Link href="/login" className="btn btn-scene btn-lg">Create your profile</Link>
        <Link href="/jobs" className="btn btn-scene-line btn-lg">See open roles</Link>
      </SceneCta>
    </div>
  );
}

/** Words on top, picture standing on the bottom edge. */
function Tile({ tone, title, text, className, children }: { tone: string; title: string; text: string; className?: string; children: ReactNode }) {
  return (
    <div className={cn("flex flex-col justify-between gap-6 overflow-hidden rounded-[28px] px-6 pt-6 sm:px-7 sm:pt-7", tone, className)}>
      <div>
        <h3 className="display text-[1.75rem] text-[var(--text)]">{title}</h3>
        <p className="mt-2 max-w-[42ch] text-[1.0625rem] text-[var(--text-2)]">{text}</p>
      </div>
      {children}
    </div>
  );
}
