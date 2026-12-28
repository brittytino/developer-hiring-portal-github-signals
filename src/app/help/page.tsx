import type { Metadata } from "next";
import { Pip } from "@/components/art/pip";
import { HelpTopics, type HelpTopic } from "@/components/marketing/help-topics";

export const metadata: Metadata = {
  title: "Help | Crew",
  description: "Answers about signing in, your profile, your Signal, applying, hiring and your data on Crew.",
  alternates: { canonical: "https://crew.tinobritty.in/help" },
};

const SUPPORT = "https://tinobritty.in/contact";

/** Every answer describes what the code does today. Update them together. */
const TOPICS: HelpTopic[] = [
  {
    id: "signing-in",
    title: "Signing in",
    items: [
      { q: "How do I create an account?", a: "Sign in with GitHub. There is no separate sign-up form: the first time you sign in, your profile is created.", link: { href: "/login", label: "Go to sign in" } },
      { q: "GitHub sends me back with an error", a: "Try once more first, since a sign-in that sat open too long will fail. If you pressed Cancel on GitHub, start again and choose Authorize. If it keeps failing, email us the message shown on the sign-in page." },
      { q: "I signed in and my applications are missing", a: "You are probably on a different GitHub account from the one you applied with. Sign out, switch accounts on github.com, then sign in to Crew again." },
      { q: "What does Crew get from GitHub?", a: "Read access to your GitHub profile and email address, plus activity that is already public. It can't open your private repos, and it can't post, push or change anything." },
      { q: "How do I remove Crew's access to GitHub?", a: "On github.com, open Settings, then Applications, then Authorized OAuth Apps, and revoke Crew. If you also saved a personal token, remove it on the GitHub sync page. Your Crew account stays until you delete it." },
    ],
  },
  {
    id: "profile",
    title: "Your profile and Signal",
    items: [
      { q: "How is my Signal worked out?", a: "It is a score from 0 to 100 with five parts: stars on your own repos (30), merged pull requests (25), recent activity and commits (20), original repos and languages (15), and followers (10). Each part flattens out as it grows.", link: { href: "/how-it-works", label: "See the full breakdown" } },
      { q: "When does my GitHub data update?", a: "About every six hours. To update it straight away, use the sync button on the GitHub sync page.", link: { href: "/github-sync", label: "Open GitHub sync" } },
      { q: "Can private repos count?", a: "Yes, if you save a read-only GitHub token on the GitHub sync page. Private repos you own then count towards your Signal. Their names are never shown." },
      { q: "Which profile items count towards completion?", a: "Ten items, 10% each: name, email, role, experience level, location, bio, at least three skills, resume, one link (portfolio, website or LinkedIn) and GitHub." },
      { q: "How do I add a resume?", a: "Upload a PDF of up to 5 MB from your profile page. Uploading a new one replaces the old one.", link: { href: "/profile", label: "Open your profile" } },
      { q: "Will a sync overwrite what I've written?", a: "No. Your bio, company and social links are only filled in from GitHub when they are empty." },
    ],
  },
  {
    id: "applying",
    title: "Finding and applying to jobs",
    items: [
      { q: "Why can't I apply?", a: "Your profile has to be at least 80% complete, and you need a contact email. Hiring accounts can't apply to roles." },
      { q: "What does the match percentage mean?", a: "How well you fit one role: 55% skills, 30% Signal and 15% experience level. Close skills count as half, such as MySQL for PostgreSQL. If the role lists no skills or you haven't set a level, that part is left out." },
      { q: "What does the hiring team receive?", a: "Your profile, resume, Signal and contact email. There is no cover letter to write." },
      { q: "How long until I hear back?", a: "That is up to each team, and we can't promise a time. You are notified in Crew and by email whenever your application moves, including if it is closed.", link: { href: "/applications", label: "Check your applications" } },
      { q: "How do assessment tasks work?", a: "The team sends you a brief with a deadline. Submit a link to your work on the Applications page. You can change your submission until the deadline passes or it is reviewed. Passing moves you to interview." },
      { q: "I missed a task deadline", a: "The form closes at the deadline. Contact the hiring team and ask for more time. They can move the date if you haven't submitted yet." },
      { q: "Can Crew tell me about new roles?", a: "Yes. Create a job alert with your skills, level or job type. When a role that meets every rule goes live, you get one notification.", link: { href: "/alerts", label: "Set a job alert" } },
      { q: "How do I write to a hiring team?", a: "The team starts the conversation. Once they have written to you, you can reply from Messages.", link: { href: "/messages", label: "Open messages" } },
      { q: "How do interviews work?", a: "After you pass the task, the team proposes a time. Confirm it, or decline with a note about what would suit you. You can add a confirmed interview to your calendar.", link: { href: "/interviews", label: "Open interviews" } },
      { q: "How do I save a role for later?", a: "Tap the bookmark on it. Saved roles are private to you, but saving doesn't keep a role open.", link: { href: "/jobs", label: "Browse roles" } },
    ],
  },
  {
    id: "hiring",
    title: "Hiring on Crew",
    items: [
      { q: "How do I get hiring access?", a: "Sign in, open Hire on Crew and tell us about your company and what you need. An admin reviews each request and you'll see the decision on the same page.", link: { href: "/hiring-access", label: "Request hiring access" } },
      { q: "Why isn't my job live?", a: "Every posting is checked by an admin first. Submit it for review from your postings page. Drafts are visible only to your team and admins." },
      { q: "Can I edit a job after it's posted?", a: "Yes, at any time, if you posted it. Changes to a job are recorded in its history. Job managers can work with applicants but can't edit the job." },
      { q: "Which candidates can I see?", a: "People who applied to a job you own or help manage. You can't browse everyone on Crew." },
      { q: "Why can't I move someone to interview?", a: "They need to pass an assessment task first. An offer is only possible from the interview stage." },
      { q: "How do I arrange an interview?", a: "Once someone has passed the assessment, propose a time from their application. They confirm it, or decline with a note so you can suggest another. Times are shown in IST.", link: { href: "/interviews", label: "Open interviews" } },
      { q: "Can I message applicants?", a: "Yes. Open Messages and write to anyone who applied to a role you own or manage. Everyone managing the role sees the same conversation.", link: { href: "/messages", label: "Open messages" } },
      { q: "How do I add a company logo?", a: "Upload it in the job form, up to 2 MB. Without one, the company's initials are shown." },
    ],
  },
  {
    id: "your-data",
    title: "Your data",
    items: [
      { q: "Who can see my profile?", a: "Teams whose roles you apply to, and Crew admins. Other signed-in developers can open your profile page if they have its link, but it doesn't show your email address.", link: { href: "/privacy", label: "Read the privacy policy" } },
      { q: "Is my GitHub token safe?", a: "It is optional. If you add one, it is kept in our database, used only to sync your stats, and never shown on a page or to a hiring team. Give it read-only access and an expiry date. You can remove it at any time on the GitHub sync page." },
      { q: "How do I delete my account?", a: "From Settings. This permanently removes your profile, applications, saved jobs and notifications. If you have posted jobs, ask an admin to transfer or remove them first.", link: { href: "/settings", label: "Open settings" } },
      { q: "Is my resume deleted too?", a: "The copy in our database goes with your account. The uploaded file can remain with our file host, so email us if you want that removed as well." },
    ],
  },
];

export default function HelpPage() {
  return (
    <div className="page max-w-[72rem]">
      <HelpTopics topics={TOPICS} />
      <section className="tone-sun mt-12 flex items-end gap-4 overflow-hidden rounded-[26px] pl-6 sm:pl-10">
        <div className="min-w-0 flex-1 py-7 sm:py-10">
          <h2 className="display text-[1.75rem] text-[var(--text)] sm:text-4xl">Still stuck?</h2>
          <p className="mt-2 max-w-[40ch] text-[1.0625rem] text-[var(--text-2)]">Send us a message with your GitHub username and what you were trying to do.</p>
          <a href={SUPPORT} className="link mt-3 inline-block text-[1.0625rem] font-bold">Open the contact form</a>
        </div>
        <Pip pose="mail" shadow={false} className="w-[116px] sm:mr-10 sm:w-[190px]" />
      </section>
    </div>
  );
}
