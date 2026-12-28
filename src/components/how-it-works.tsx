"use client";

import { Pip, type PipPose } from "@/components/art/pip";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

type Guide = { title: string; intro: string; steps: { title: string; text: string }[]; note?: string };

/** One guide per screen. Keep the wording in step with what the code does. */
const GUIDES = {
  messages: {
    title: "How messages work",
    intro: "One conversation per application, between the candidate and the hiring team.",
    steps: [
      { title: "The team writes first", text: "Candidates can reply from then on. Applying never opens anyone to unsolicited messages." },
      { title: "Everyone on the role sees it", text: "The person who posted the role and its managers share the same conversation." },
      { title: "You're told once", text: "A new message sends one notification, not one for every line." },
    ],
  },
  interviews: {
    title: "How interviews work",
    intro: "The team suggests a time, the candidate answers.",
    steps: [
      { title: "Propose", text: "Available once the candidate has passed the assessment. All times are shown in IST." },
      { title: "Confirm or decline", text: "Declining can carry a note, such as a better time. The team can then propose another." },
      { title: "Add it to your calendar", text: "Download the calendar file. It opens in Google Calendar, Outlook and Apple Calendar." },
    ],
  },
  insights: {
    title: "How insights work",
    intro: "Worked out from your profile and the roles open right now.",
    steps: [
      { title: "Skills worth learning", text: "Skills you don't list, ordered by how many open roles ask for them." },
      { title: "What teams want", text: "The most requested skills across the job board, with yours marked." },
      { title: "Milestones", text: "Earned from real GitHub and Crew activity. They are for you and don't affect your Signal." },
    ],
  },
  alerts: {
    title: "How job alerts work",
    intro: "Describe the role you want once, and hear about it when it opens.",
    steps: [
      { title: "Set the rules", text: "A role must meet every rule you set. If you list several skills, one of them is enough." },
      { title: "Get told", text: "When a matching role goes live you get one notification, even if several alerts match." },
      { title: "Pause any time", text: "Paused alerts are kept but stay quiet." },
    ],
  },
  companies: {
    title: "How company pages work",
    intro: "Built from the roles each company has on Crew.",
    steps: [
      { title: "See what's open", text: "Every live role from that company, in one place." },
      { title: "See the stack", text: "The skills their roles ask for most." },
    ],
  },
  analytics: {
    title: "How hiring analytics work",
    intro: "Counted from your own roles and applicants.",
    steps: [
      { title: "Funnel", text: "How many applicants reached each stage. Someone who moved on is counted in every stage they passed." },
      { title: "Where time goes", text: "The typical number of days between applying and first review, and from applying to an offer." },
      { title: "Role by role", text: "Views, applicants and the share of viewers who applied." },
    ],
    note: "Stage times are recorded from 28 December 2026, so older applications may be missing from them.",
  },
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
      { title: "Interview", text: "You passed the task. The team suggests a time and you confirm it under Interviews." },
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
    title: "How reviewing applicants works",
    intro: "Everyone is ranked by match with this role, out of 100.",
    steps: [
      { title: "Skills, 55%", text: "How many of the role's skills they have. Something close, such as MySQL for PostgreSQL, counts as half." },
      { title: "Signal, 30%", text: "Their GitHub score." },
      { title: "Level, 15%", text: "Where their experience sits against the level you asked for." },
      { title: "List or board", text: "On the board, drag someone to their next stage or use Move. They get an email each time." },
      { title: "Compare", text: "In the list, select two to four people to see them side by side." },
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
  platform: {
    title: "How the platform page works",
    intro: "What's happening across Crew, and what is waiting for an admin.",
    steps: [
      { title: "Decide", text: "Publish or return roles sent for review, and answer hiring requests." },
      { title: "Watch growth", text: "Sign-ups and applications for each of the last 12 weeks." },
      { title: "Check what changed", text: "Every change to a role is recorded with who made it." },
    ],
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

const POSE: Partial<Record<HowItWorksTopic, PipPose>> = {
  dashboard: "wave", jobs: "search", job: "mail", applications: "mail", saved: "read", profile: "point", signal: "trophy", github: "code", hiringAccess: "shield",
  settings: "shield", hrDashboard: "wave", candidates: "search", candidate: "read", hrJobs: "read", jobForm: "code", applicants: "search", assessments: "code", platform: "point", adminRequests: "shield", adminUsers: "shield",
  messages: "chat", interviews: "calendar", insights: "trophy", alerts: "bell", companies: "search", analytics: "point",
};
const TONES = ["tone-blue", "tone-violet", "tone-mint", "tone-sun", "tone-coral"];

export function HowItWorks({ topic, label = "How it works", className }: { topic: HowItWorksTopic; label?: string; className?: string }) {
  const guide: Guide = GUIDES[topic];
  return (
    <Dialog>
      <DialogTrigger className={cn("btn btn-ghost btn-sm", className)}>{label}</DialogTrigger>
      <DialogContent className="gap-5 sm:max-w-[34rem]">
        <div className="tone-blue -mx-5 -mt-6 flex items-end gap-2 rounded-t-[24px] pl-5 pr-12 pt-6 sm:-mx-7 sm:-mt-7 sm:rounded-t-[20px] sm:pl-7">
          <DialogHeader className="min-w-0 flex-1 self-center pb-5 pr-0">
            <DialogTitle className="display text-[1.625rem] text-[var(--text)]">{guide.title}</DialogTitle>
            <DialogDescription className="text-[var(--text-2)]">{guide.intro}</DialogDescription>
          </DialogHeader>
          <Pip pose={POSE[topic] ?? "point"} size={118} shadow={false} className="-mb-1" />
        </div>
        <ol className="space-y-4">
          {guide.steps.map((s, i) => (
            <li key={s.title} className="flex gap-3.5">
              <span aria-hidden className={cn("figure grid h-9 w-9 shrink-0 place-items-center rounded-xl text-base", TONES[i % TONES.length])}>{i + 1}</span>
              <div className="min-w-0"><h3 className="font-bold">{s.title}</h3><p className="mt-0.5 text-[var(--muted)]">{s.text}</p></div>
            </li>
          ))}
        </ol>
        {guide.note && <p className="rounded-2xl bg-[var(--surface-2)] p-4 text-[0.9375rem] text-[var(--text-2)]">{guide.note}</p>}
      </DialogContent>
    </Dialog>
  );
}
