"use client";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

type Guide = { title: string; intro: string; steps: { title: string; text: string }[]; note?: string };

/** One guide per screen. Keep the wording in step with what the code does. */
const GUIDES = {
  dashboard: {
    title: "How your home page works",
    intro: "Everything that needs you, in the order it matters.",
    steps: [
      { title: "Act on what's due", text: "Tasks from hiring teams sit at the top with their deadline. You can't submit after it passes." },
      { title: "Raise your Signal", text: "It is worked out from your GitHub activity. The page names the part with the most points left to earn." },
      { title: "Apply to roles that fit", text: "Roles are ranked by how well your skills, Signal and level match, not by who posted last." },
    ],
  },
  jobs: {
    title: "How the job board works",
    intro: "Every role here was reviewed by an admin before it went live.",
    steps: [
      { title: "Search and filter", text: "Search covers title, company, description and skills. The skill filters come from roles that are open right now." },
      { title: "Check your match", text: "When you're signed in, each role shows how your skills, Signal and level compare with what it asks for." },
      { title: "Save or apply", text: "Applying takes one tap once your profile is at least 80% complete. Your profile is the application." },
    ],
  },
  job: {
    title: "What happens when you apply",
    intro: "There is no cover letter. The hiring team sees your Crew profile.",
    steps: [
      { title: "Apply", text: "Your profile, resume and GitHub Signal go to the team that posted the role. You get an email receipt." },
      { title: "Review", text: "The team reads your profile. You're notified when they start." },
      { title: "Assessment", text: "If they want to go further they set a task with a deadline. You submit a link to your work." },
      { title: "Interview and offer", text: "Passing the task moves you to the interview. An offer comes only after that." },
    ],
    note: "Every change of stage is shown in Applications and sent by email, including a no.",
  },
  applications: {
    title: "How applications move",
    intro: "Each application is always at one of these stages.",
    steps: [
      { title: "Applied", text: "The hiring team has your profile." },
      { title: "Reviewing", text: "Someone is reading it." },
      { title: "Assessment", text: "You've been set a task. Submit a link before the deadline. You can resubmit until it is reviewed or the time is up." },
      { title: "Interview", text: "You passed the task. The team contacts you by email to agree a time." },
      { title: "Offer", text: "The team wants to hire you." },
    ],
    note: "A team can close an application at any stage. You're told when that happens.",
  },
  saved: {
    title: "How saved jobs work",
    intro: "A private shortlist. Hiring teams can't see what you save.",
    steps: [
      { title: "Save from anywhere", text: "Tap the bookmark on any role." },
      { title: "Come back to apply", text: "Saving doesn't hold the role open. It can close or expire, and is marked here if it does." },
    ],
  },
  profile: {
    title: "How your profile is used",
    intro: "Your profile is what hiring teams read instead of a cover letter.",
    steps: [
      { title: "Complete it", text: "Ten items count for 10% each: name, email, role, level, location, bio, three skills, resume, one link and GitHub." },
      { title: "Reach 80% to apply", text: "Below that, the apply button brings you back here." },
      { title: "List skills honestly", text: "They are 55% of your match with a role. Languages from your GitHub repos are added for you." },
      { title: "Upload a resume", text: "Only teams you've applied to, and admins, can open it." },
    ],
  },
  signal: {
    title: "How the Signal score works",
    intro: "A number from 0 to 100, worked out the same way for everyone from public GitHub activity.",
    steps: [
      { title: "Impact, 30 points", text: "Stars on repos you created. Forks don't count." },
      { title: "Contributions, 25 points", text: "Pull requests of yours that were merged, in any repo." },
      { title: "Activity, 20 points", text: "Your commits, how many repos you've pushed to in 90 days, and how recent the last push was." },
      { title: "Craft, 15 points", text: "Original repos and the range of languages you use." },
      { title: "Community, 10 points", text: "Followers." },
    ],
    note: "Each part flattens out as it grows, so the first ten stars matter far more than the next hundred. The score is one input to a match. It never rejects anyone by itself.",
  },
  github: {
    title: "How GitHub sync works",
    intro: "Crew reads your GitHub activity. It never writes to your account.",
    steps: [
      { title: "It runs by itself", text: "Your stats refresh about every six hours. Use Sync now after a burst of work." },
      { title: "Public work by default", text: "Signing in with GitHub is enough. Stars, merged pull requests, commits, languages and followers are counted." },
      { title: "Private repos are optional", text: "Add a read-only token and private repos you own count too. Their names are never shown on your profile." },
    ],
    note: "If GitHub is unavailable during a sync, your last good numbers are kept.",
  },
  hiringAccess: {
    title: "How hiring access works",
    intro: "Accounts that can post jobs are approved by a person.",
    steps: [
      { title: "Tell us who you're hiring for", text: "Company, work email and what you need. A website or LinkedIn page helps." },
      { title: "An admin reviews it", text: "If they decline, the reason appears here and you can send the request again." },
      { title: "Your account becomes a hiring account", text: "You can post roles and review applicants. A hiring account can't apply to jobs." },
    ],
  },
  settings: {
    title: "What you can change here",
    intro: "Account details, separate from the profile hiring teams read.",
    steps: [
      { title: "Contact email", text: "Used for application updates. Hiring teams you apply to can see it." },
      { title: "Your data", text: "Download your account, profile, applications and saved jobs at any time." },
      { title: "Delete account", text: "Removes your profile, resume and applications for good." },
    ],
  },
  hrDashboard: {
    title: "How the overview works",
    intro: "Counts cover jobs you posted and jobs you help manage.",
    steps: [
      { title: "Clear what's waiting", text: "New applicants and submitted tasks come first, because candidates are waiting on you." },
      { title: "Watch the pipeline", text: "Applied, reviewing, assessment, interview, offer. Open any stage to see who is in it." },
      { title: "Keep roles current", text: "Close a role when it's filled so people stop applying." },
    ],
  },
  candidates: {
    title: "How the candidate list works",
    intro: "People who applied to your roles, strongest Signal first.",
    steps: [
      { title: "Filter to what you need", text: "Search by name, role or skill, then narrow by level or recent activity." },
      { title: "Read the Signal bar", text: "Five segments: impact, contributions, activity, craft and community. A person can score low overall and still be strong where you need it." },
      { title: "Open a profile", text: "Repos, languages, resume and every application they've made to your roles." },
    ],
    note: "Signal rewards public work. Someone who has spent years in private repos will look quieter than they are, so read the resume too.",
  },
  candidate: {
    title: "How to move a candidate",
    intro: "One step at a time, and the candidate is told at each one.",
    steps: [
      { title: "Start review", text: "Tells the candidate you're reading their profile." },
      { title: "Assign a task", text: "Choose a saved assessment or write one, and set a deadline. This moves them to Assessment." },
      { title: "Review the submission", text: "A pass moves them to Interview. A fail closes the application." },
      { title: "Make an offer", text: "Available once they've reached Interview." },
    ],
  },
  hrJobs: {
    title: "How postings work",
    intro: "A role goes from draft to review to live.",
    steps: [
      { title: "Write a draft", text: "Only you, your job managers and admins can see it." },
      { title: "Submit for review", text: "An admin checks it and publishes. Nothing goes on the job board without this." },
      { title: "Add job managers", text: "They can work with applicants. They can't edit or delete the role." },
      { title: "Close it", text: "It leaves the job board. Applicants stay so you can finish with them." },
    ],
  },
  jobForm: {
    title: "Writing a role people apply to",
    intro: "What you enter decides who sees it as a match.",
    steps: [
      { title: "List real skills", text: "Skills are 55% of each candidate's match. Five or six you'd actually test for beat a long wish list." },
      { title: "Set the right level", text: "Level is 15% of the match. Candidates below it rank lower." },
      { title: "Give a salary range", text: "Required for paid roles." },
      { title: "Set an end date", text: "Optional. The role comes off the board by itself that day." },
    ],
  },
  applicants: {
    title: "How applicants are ranked",
    intro: "Match compares each person with this role, out of 100.",
    steps: [
      { title: "Skills, 55%", text: "How many of the role's skills they have. Something close, such as MySQL for PostgreSQL, counts as half." },
      { title: "Signal, 30%", text: "Their GitHub score." },
      { title: "Level, 15%", text: "Where their experience sits against the level you asked for." },
    ],
    note: "If the role lists no skills, or a candidate hasn't given a level, that part is left out instead of counting against them.",
  },
  assessments: {
    title: "How assessments work",
    intro: "Write a task once and assign it to anyone who applies.",
    steps: [
      { title: "Write the brief", text: "The problem, what to build, and roughly how long it should take." },
      { title: "Set a rubric", text: "Criteria with weights that add up to 100, and the score needed to pass." },
      { title: "Assign it", text: "From an applicant's page or in bulk from a role. Each person gets their own deadline." },
      { title: "Score the work", text: "Rate each criterion. The total is worked out from your weights." },
    ],
    note: "Candidates see the brief and the rubric. They don't see your private notes on what the task reveals.",
  },
  adminRequests: {
    title: "Reviewing hiring requests",
    intro: "Approving someone lets them post jobs and see applicants' contact details.",
    steps: [
      { title: "Check the company", text: "Does the work email match the company's site? Is the need specific?" },
      { title: "Leave a note", text: "It's shown to the person, so say what would change your mind if you decline." },
      { title: "Decide", text: "Approval switches the account to a hiring account straight away." },
    ],
  },
  adminUsers: {
    title: "How roles work",
    intro: "A change takes effect the next time the person loads a page.",
    steps: [
      { title: "Candidate", text: "Has a profile and applies to jobs." },
      { title: "Recruiter", text: "Posts jobs and sees applicants for jobs they own or manage." },
      { title: "Admin", text: "Publishes jobs, reviews hiring requests and sees everything. You can't remove your own admin role." },
    ],
  },
} satisfies Record<string, Guide>;

export type HowItWorksTopic = keyof typeof GUIDES;

export function HowItWorks({ topic, label = "How it works", className }: { topic: HowItWorksTopic; label?: string; className?: string }) {
  const guide: Guide = GUIDES[topic];
  return (
    <Dialog>
      <DialogTrigger className={cn("btn btn-ghost btn-sm", className)}>{label}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="font-serif text-[1.75rem] font-normal leading-tight">{guide.title}</DialogTitle>
          <DialogDescription>{guide.intro}</DialogDescription>
        </DialogHeader>
        <ol className="divide-theme border-y border-[var(--border)]">
          {guide.steps.map((s) => (
            <li key={s.title} className="py-3.5">
              <h3 className="text-[0.9375rem] font-semibold">{s.title}</h3>
              <p className="mt-0.5 text-[var(--muted)]">{s.text}</p>
            </li>
          ))}
        </ol>
        {guide.note && <p className="text-sm text-[var(--text-2)]">{guide.note}</p>}
      </DialogContent>
    </Dialog>
  );
}
