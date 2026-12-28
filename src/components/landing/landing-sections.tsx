import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { JobCard, type JobCardJob } from "@/components/job/job-card";
import { MATCH_WEIGHTS } from "@/lib/scoring";
import { SignalPreview } from "./signal-preview";

const STAGES = [
  { name: "Apply", you: "One tap. Your profile, resume and Signal are the application.", team: "Your application appears in their list, ranked by how well you fit the role." },
  { name: "Review", you: "You get an email when they start reading.", team: "They look at your repos, languages, resume and what each part of your Signal is made of." },
  { name: "Assessment", you: "You get a written brief, a scoring guide and a deadline. Send a link to your work.", team: "They score it against the same guide you were given." },
  { name: "Interview", you: "Passing the task gets you here. You don't need to ask.", team: "They already know how you work, so the conversation starts further along." },
  { name: "Offer", you: "Or a clear no. Either way you hear about it.", team: "Closing an application always tells the candidate." },
];

const FAQ = [
  ["Most of my work is in private repos. Does that count against me?", "Your Signal will read lower than your ability, because it only sees public work. You can add a read-only GitHub token so private repos you own are counted; their names never appear on your profile. Your skills and resume carry more weight in a match than the Signal does."],
  ["Will a low Signal get me rejected?", "No. Nothing on Crew rejects anyone automatically. The Signal is 30% of how applicants are ordered, and a person makes every decision."],
  ["What can Crew do with my GitHub account?", "Read your public profile and your email address. It can't push code, open issues or change anything."],
  ["Who can see my resume?", "Only teams whose roles you've applied to, and Crew's admins."],
  ["Who is posting these roles?", "People whose hiring request was approved by an admin. Each role is also reviewed before it goes on the board."],
];

/** Everything under the hero. */
export function LandingSections({ jobs, totalJobs }: { jobs: JobCardJob[]; totalJobs: number }) {
  return (
    <div className="bg-[var(--bg)]">
      <section className="band py-16 sm:py-24">
        <div className="inner">
          <h2 className="font-serif text-[2.5rem] font-normal leading-[1.05] sm:text-6xl">What does your GitHub say?</h2>
          <p className="mb-10 mt-4 max-w-[56ch] text-lg text-[var(--muted)]">
            Your Signal is a score out of 100, worked out from what you&apos;ve shipped. The formula is the same for everyone and there&apos;s nothing hidden in it. Try it before you sign up.
          </p>
          <SignalPreview />
        </div>
      </section>

      {jobs.length > 0 && (
        <section className="band border-t border-[var(--border)] py-16 sm:py-24">
          <div className="inner grid gap-8 lg:grid-cols-[1fr_1.7fr] lg:gap-16">
            <div className="lg:sticky lg:top-28 lg:self-start">
              <h2 className="font-serif text-[2.5rem] font-normal leading-[1.05] sm:text-6xl">Open now</h2>
              <p className="mt-4 max-w-[40ch] text-lg text-[var(--muted)]">The newest roles on the board. Sign in and each one shows how well it fits you, and which skills are missing.</p>
              <Link href="/jobs" className="btn btn-primary mt-6">{totalJobs > jobs.length ? `See all ${totalJobs.toLocaleString("en-IN")} roles` : "Go to the job board"}</Link>
            </div>
            <div className="rows">{jobs.map((job) => <JobCard key={job.id} job={job} />)}</div>
          </div>
        </section>
      )}

      <section className="band border-t border-[var(--border)] py-16 sm:py-24">
        <div className="inner">
          <h2 className="max-w-[18ch] font-serif text-[2.5rem] font-normal leading-[1.05] sm:text-6xl">You always know where you stand</h2>
          <p className="mt-4 max-w-[56ch] text-lg text-[var(--muted)]">Every application moves through the same five stages. This is what happens on both sides.</p>
          <div className="mt-10">
            <div className="hidden grid-cols-[1fr_2fr_2fr] gap-8 pb-3 text-[var(--muted)] md:grid" aria-hidden>
              <span>Stage</span><span>You</span><span>The hiring team</span>
            </div>
            <ol className="divide-theme border-y border-[var(--border)]">
              {STAGES.map((s) => (
                <li key={s.name} className="grid gap-x-8 gap-y-2 py-6 md:grid-cols-[1fr_2fr_2fr]">
                  <h3 className="text-xl">{s.name}</h3>
                  <p className="text-[var(--text-2)]"><span className="font-semibold text-[var(--text)] md:sr-only">You: </span>{s.you}</p>
                  <p className="text-[var(--muted)]"><span className="font-semibold text-[var(--text)] md:sr-only">The team: </span>{s.team}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* The inverted band is the one place the page speaks to the other side of the table. */}
      <section className="band bg-[var(--text)] py-16 text-[var(--bg)] sm:py-24">
        <div className="inner grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <h2 className="font-serif text-[2.5rem] font-normal leading-[1.05] text-[var(--bg)] sm:text-6xl">Hiring? Start with the people who can do it</h2>
            <p className="mt-4 max-w-[48ch] text-lg opacity-75">
              Applicants arrive in order of fit, with the reasons shown. Set a task, score it against your own guide, and only interview the people who passed.
            </p>
            <div className="mt-7 flex flex-wrap gap-2">
              <Link href="/hiring-access" className="btn bg-[var(--bg)] text-[var(--text)] hover:opacity-90">Request hiring access</Link>
              <Link href="/hiring-teams" className="btn border-current hover:opacity-75">How hiring works</Link>
            </div>
          </div>
          <div className="self-end">
            <p className="mb-4 opacity-75">How applicants are ordered for a role</p>
            <div className="flex gap-1" aria-hidden>
              {Object.entries(MATCH_WEIGHTS).map(([k, w], i) => (
                <span key={k} className="h-4 rounded-[3px] bg-current" style={{ flexGrow: w, flexBasis: 0, opacity: 1 - i * 0.32 }} />
              ))}
            </div>
            <dl className="mt-5 space-y-4">
              <div><dt className="font-semibold">Skills, {MATCH_WEIGHTS.skills}%</dt><dd className="opacity-75">How many of the role&apos;s skills they have. A close relative, like MySQL for PostgreSQL, counts as half.</dd></div>
              <div><dt className="font-semibold">GitHub Signal, {MATCH_WEIGHTS.signal}%</dt><dd className="opacity-75">Evidence from public work.</dd></div>
              <div><dt className="font-semibold">Level, {MATCH_WEIGHTS.experience}%</dt><dd className="opacity-75">Their experience against the level you asked for.</dd></div>
            </dl>
          </div>
        </div>
      </section>

      <section className="band py-16 sm:py-24">
        <div className="inner grid gap-8 lg:grid-cols-[1fr_1.7fr] lg:gap-16">
          <div>
            <h2 className="font-serif text-[2.5rem] font-normal leading-[1.05] sm:text-6xl">Fair questions</h2>
            <p className="mt-4 text-lg text-[var(--muted)]">Something else? <Link href="/help" className="link">Visit help</Link></p>
          </div>
          <div className="divide-theme border-y border-[var(--border)]">
            {FAQ.map(([question, answer]) => (
              <details key={question} className="group">
                <summary className="flex list-none items-center justify-between gap-4 py-5 text-lg font-medium [&::-webkit-details-marker]:hidden">
                  {question}
                  <ChevronDown className="h-5 w-5 shrink-0 text-[var(--muted)] transition-transform group-open:rotate-180" />
                </summary>
                <p className="max-w-[62ch] pb-6 text-[var(--text-2)]">{answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
