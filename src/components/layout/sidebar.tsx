"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Briefcase,
  User,
  ShieldCheck,
  Users,
  FileText,
  Github,
  Settings,
  Bookmark,
  LogOut,
  HelpCircle,
  ChevronRight,
  ClipboardList,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useState } from "react";
import { signOut } from "next-auth/react";
import { HelpTip } from "@/components/ui/help-tip";

const devLinks = [
  { href: "/dev", label: "Dashboard", icon: LayoutDashboard },
  { href: "/jobs", label: "Jobs", icon: Briefcase },
  { href: "/applications", label: "Applications", icon: FileText },
  { href: "/hiring-access", label: "Hiring Access", icon: ShieldCheck },
  { href: "/profile", label: "Profile", icon: User },
  { href: "/github-sync", label: "GitHub Sync", icon: Github },
  { href: "/saved-jobs", label: "Saved Jobs", icon: Bookmark },
  { href: "/settings", label: "Settings", icon: Settings },
];

const hrLinks = [
  { href: "/hr/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/hr/candidates", label: "Candidates", icon: Users },
  { href: "/hr/jobs", label: "My Postings", icon: Briefcase },
  { href: "/hr/assessments", label: "Assessments", icon: ClipboardList },
  { href: "/settings", label: "Settings", icon: Settings },
];

const adminLinks = [
  { href: "/hr/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/hr/candidates", label: "Candidates", icon: Users },
  { href: "/hr/jobs", label: "My Postings", icon: Briefcase },
  { href: "/hr/assessments", label: "Assessments", icon: ClipboardList },
  { href: "/admin/hiring-access", label: "Requests", icon: FileText },
  { href: "/admin/users", label: "Users", icon: ShieldCheck },
  { href: "/settings", label: "Settings", icon: Settings },
];

type NavLink = { href: string; label: string; icon: LucideIcon };

function NavSection({
  title,
  links,
  pathname,
  onNavigate,
}: {
  title: string;
  links: NavLink[];
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <div>
      <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--muted-2)] px-3 mb-2">
        {title}
      </div>
      <div className="space-y-0.5">
        {links.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              onClick={onNavigate}
              data-active={active}
              aria-current={active ? "page" : undefined}
              className="nav-item"
            >
              <Icon className="w-4 h-4 shrink-0" strokeWidth={active ? 2.25 : 2} />
              {label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function Sidebar({ session, mobileOpen, setMobileOpen }: { session: any, mobileOpen?: boolean, setMobileOpen?: (open: boolean) => void }) {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const [profileScore, setProfileScore] = useState(0);

  useEffect(() => {
    setMounted(true);
    // Fetch profile score
    if (session?.user?.role === "candidate") {
      fetch("/api/profile/score")
        .then(res => res.json())
        .then(data => {
          if (data && typeof data.score === 'number') {
            setProfileScore(data.score);
          }
        })
        .catch(console.error);
    }
  }, [session]);

  const role = session?.user?.role;
  const isCandidate = role !== "admin" && role !== "hr";

  const menuLinks = isCandidate
    ? devLinks.slice(0, 4)
    : (role === "admin" ? adminLinks.filter(l => l.href !== "/settings") : hrLinks.filter(l => l.href !== "/settings"));

  const accountLinks = isCandidate
    ? devLinks.slice(4)
    : [{ href: "/settings", label: "Settings", icon: Settings }];

  const closeMobile = () => setMobileOpen?.(false);

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[var(--surface)] border-r border-[var(--border)] w-[260px]">
      {/* Logo Header */}
      <div className="h-16 flex items-center px-5 border-b border-[var(--border)]">
        <Link href="/" className="flex items-center gap-2.5 text-[19px] font-black tracking-tighter" style={{ color: "var(--text)" }}>
          <Image src="/logo.png" alt="Crew Logo" width={28} height={28} className="w-7 h-7 object-contain" />
          crew
        </Link>
      </div>

      {/* Navigation Sections */}
      <nav className="flex-1 overflow-y-auto py-5 px-4 space-y-6">
        <NavSection title="Menu" links={menuLinks} pathname={pathname} onNavigate={closeMobile} />
        <NavSection title="Account" links={accountLinks} pathname={pathname} onNavigate={closeMobile} />
      </nav>

      {/* Bottom Profile Widget */}
      <div className="mt-auto border-t border-[var(--border)] p-4">
        {isCandidate && pathname.startsWith("/hiring-access") && (
          <div className="mb-4 rounded-xl border border-[var(--border)] bg-gradient-to-b from-[var(--blue-dim)] to-transparent p-4">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-lg bg-[var(--surface)] flex items-center justify-center border border-[var(--border)] shadow-sm">
                <ShieldCheck className="w-3.5 h-3.5 text-[var(--blue)]" />
              </div>
              <h4 className="text-[13px] font-semibold text-[var(--text)]">Why Hiring Access?</h4>
            </div>
            <ul className="space-y-2">
              {[
                "Secure GitHub-based access",
                "Review every request manually",
                "Protect candidate trust",
                "Prevent fake job postings"
              ].map((text, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="mt-[5px] h-1 w-1 rounded-full bg-[var(--blue)] shrink-0" />
                  <span className="text-[11.5px] font-medium text-[var(--muted)] leading-snug">{text}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        {isCandidate && !pathname.startsWith("/hiring-access") && (
          <div className="mb-4 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-4">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[12px] font-semibold text-[var(--text)] inline-flex items-center gap-1">
                Profile strength
                <HelpTip title="Profile strength" size={12}>
                  <p>How complete your profile is: role, experience, location, bio, skills, resume and links.</p>
                  <p>You need <b>80%</b> to apply to jobs. A complete profile also ranks better with hiring teams.</p>
                </HelpTip>
              </span>
              <span className="text-[11px] font-semibold tabular-nums text-[var(--text-2)]">{profileScore}%</span>
            </div>
            <div className="text-[11px] text-[var(--muted)] mb-3 leading-relaxed">Complete your profile to get better job matches.</div>
            <div className="h-1.5 rounded-full bg-[var(--surface-3)] overflow-hidden mb-3">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[var(--blue)] to-[var(--accent)] transition-all duration-1000 ease-out"
                style={{ width: `${profileScore}%` }}
              />
            </div>
            <Link href="/profile" onClick={closeMobile} className="group text-[11.5px] font-semibold text-[var(--blue)] hover:text-[var(--blue-mid)] transition-colors inline-flex items-center gap-0.5">
              Improve profile
              <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        )}

        {/* Need Help Center */}
        <Link
          href="/help"
          onClick={closeMobile}
          className="mb-3 flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-[var(--surface-2)] transition-colors"
        >
          <HelpCircle className="w-4 h-4 text-[var(--muted)]" />
          <div>
            <div className="text-[12px] font-semibold text-[var(--text)] leading-none">Need help?</div>
            <div className="text-[10.5px] text-[var(--muted)] mt-1">Visit Help Center</div>
          </div>
        </Link>

        <div className="flex items-center gap-3 rounded-xl p-2 -mx-1 border border-transparent hover:border-[var(--border)] hover:bg-[var(--surface-2)] transition-colors">
          {session?.user?.image ? (
            <Image src={session.user.image} alt="Avatar" width={36} height={36} className="w-9 h-9 rounded-full object-cover ring-1 ring-[var(--border-2)] ring-offset-2 ring-offset-[var(--surface)]" unoptimized={false} />
          ) : (
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[var(--blue)] to-[var(--accent)] flex items-center justify-center text-[12px] font-bold text-white">
              {session?.user?.name?.[0] || "U"}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-semibold text-[var(--text)] truncate leading-tight">{session?.user?.name}</p>
            <p className="text-[11px] text-[var(--muted)] truncate capitalize mt-0.5">{role === "admin" ? "Admin" : role === "hr" ? "Recruiter" : "Developer"}</p>
          </div>

          <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="p-2 text-[var(--muted)] hover:text-[var(--danger)] hover:bg-[var(--danger)]/10 rounded-lg transition-colors shrink-0 cursor-pointer"
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  if (!mounted) return <div className="hidden lg:block w-[260px] h-full bg-[var(--surface)] border-r border-[var(--border)]" />;

  return (
    <>
      {/* Desktop Sidebar */}
      <div className="hidden lg:block h-full z-20 relative">
        {SidebarContent}
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm fade-in" onClick={closeMobile} />
          <div className="relative w-[280px] max-w-[80vw] h-full bg-[var(--surface)] flex flex-col shadow-2xl slide-in-left">
            {SidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
