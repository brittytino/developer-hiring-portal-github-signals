import {
  BarChart3, Bell, Bookmark, Briefcase, Building2, CalendarDays, ClipboardList, Code2, FileText, Github, HelpCircle, Home, Inbox, LayoutDashboard, LogIn, MessageCircle, Settings, ShieldCheck, Sparkles, User, Users, type LucideIcon,
} from "lucide-react";

export type NavLink = { href: string; label: string; /** Shorter label for the bottom bar. */ short?: string; icon: LucideIcon };

type RoleNav = {
  /** Sidebar, top group. */
  main: NavLink[];
  /** Sidebar, named middle group; in the account sheet on phones. */
  extra?: { title: string; links: NavLink[] };
  /** Sidebar, last group; on phones these are in the account sheet. */
  account: NavLink[];
  /** Bottom bar on phones. */
  tabs: NavLink[];
};

const help: NavLink = { href: "/help", label: "Help", icon: HelpCircle };
const settings: NavLink = { href: "/settings", label: "Settings", icon: Settings };

const messages: NavLink = { href: "/messages", label: "Messages", icon: MessageCircle };
const interviews: NavLink = { href: "/interviews", label: "Interviews", icon: CalendarDays };
const companies: NavLink = { href: "/companies", label: "Companies", icon: Building2 };

const candidate = {
  home: { href: "/dev", label: "Home", icon: Home },
  jobs: { href: "/jobs", label: "Jobs", icon: Briefcase },
  applications: { href: "/applications", label: "Applications", short: "Applied", icon: FileText },
  saved: { href: "/saved-jobs", label: "Saved jobs", short: "Saved", icon: Bookmark },
  insights: { href: "/insights", label: "Insights", icon: Sparkles },
  alerts: { href: "/alerts", label: "Job alerts", icon: Bell },
  profile: { href: "/profile", label: "Profile", icon: User },
  github: { href: "/github-sync", label: "GitHub sync", icon: Github },
  hiring: { href: "/hiring-access", label: "Hire on Crew", icon: ShieldCheck },
} satisfies Record<string, NavLink>;

const hr = {
  overview: { href: "/hr/dashboard", label: "Overview", icon: Home },
  candidates: { href: "/hr/candidates", label: "Candidates", short: "People", icon: Users },
  jobs: { href: "/hr/jobs", label: "Postings", short: "Postings", icon: Briefcase },
  assessments: { href: "/hr/assessments", label: "Assessments", short: "Tasks", icon: ClipboardList },
  analytics: { href: "/hr/analytics", label: "Analytics", icon: BarChart3 },
  board: { href: "/jobs", label: "Job board", icon: Code2 },
} satisfies Record<string, NavLink>;

const admin = {
  platform: { href: "/admin/overview", label: "Platform", icon: LayoutDashboard },
  requests: { href: "/admin/hiring-access", label: "Hiring requests", short: "Requests", icon: Inbox },
  users: { href: "/admin/users", label: "Users", icon: ShieldCheck },
} satisfies Record<string, NavLink>;

export const publicLinks: NavLink[] = [
  { href: "/developers", label: "Developers", icon: Code2 },
  { href: "/hiring-teams", label: "Hiring teams", short: "Teams", icon: Users },
  { href: "/how-it-works", label: "How it works", icon: HelpCircle },
  { href: "/jobs", label: "Open roles", short: "Roles", icon: Briefcase },
  companies,
];

export function navForRole(role?: string | null): RoleNav {
  if (role === "admin") {
    return {
      main: [hr.overview, hr.jobs, hr.candidates, messages, interviews, hr.assessments, hr.analytics],
      extra: { title: "Admin", links: [admin.platform, admin.requests, admin.users] },
      account: [hr.board, settings, help],
      tabs: [hr.overview, hr.jobs, hr.candidates, admin.requests, admin.users],
    };
  }
  if (role === "hr") {
    return {
      main: [hr.overview, hr.jobs, hr.candidates, messages, interviews, hr.assessments, hr.analytics],
      account: [hr.board, settings, help],
      tabs: [hr.overview, hr.jobs, hr.candidates, messages, interviews],
    };
  }
  return {
    main: [candidate.home, candidate.jobs, candidate.applications, messages, interviews],
    extra: { title: "Your search", links: [candidate.saved, candidate.alerts, companies, candidate.insights] },
    account: [candidate.profile, candidate.github, candidate.hiring, settings, help],
    tabs: [candidate.home, candidate.jobs, candidate.applications, messages, candidate.profile],
  };
}

export const publicTabs: NavLink[] = [
  { href: "/", label: "Home", icon: Home },
  { href: "/jobs", label: "Roles", icon: Briefcase },
  { href: "/developers", label: "Developers", icon: Code2 },
  { href: "/hiring-teams", label: "Teams", icon: Users },
  { href: "/login", label: "Sign in", icon: LogIn },
];

/** The one link that owns this path: exact match, or the longest prefix. */
export function activeHref(pathname: string, links: NavLink[]): string | null {
  const hits = links.filter(({ href }) => pathname === href || (href !== "/" && href !== "/dev" && pathname.startsWith(`${href}/`)));
  return hits.sort((a, b) => b.href.length - a.href.length)[0]?.href ?? null;
}

export const roleLabel = (role?: string | null) => (role === "admin" ? "Admin" : role === "hr" ? "Recruiter" : "Developer");
