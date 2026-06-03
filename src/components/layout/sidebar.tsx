"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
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
} from "lucide-react";
import { useEffect, useState } from "react";
import { signOut } from "next-auth/react";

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
  { href: "/settings", label: "Settings", icon: Settings },
];

const adminLinks = [
  { href: "/hr/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/hr/candidates", label: "Candidates", icon: Users },
  { href: "/hr/jobs", label: "My Postings", icon: Briefcase },
  { href: "/admin/hiring-access", label: "Requests", icon: FileText },
  { href: "/admin/users", label: "Users", icon: ShieldCheck },
  { href: "/settings", label: "Settings", icon: Settings },
];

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

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[var(--surface)] border-r border-[var(--border)] w-[260px] shadow-sm">
      {/* Logo Header */}
      <div className="h-16 flex items-center px-6 border-b border-[var(--border)]">
        <Link href="/" className="flex items-center gap-2 text-xl font-black tracking-tighter" style={{ color: "var(--text)" }}>
          <Image src="/logo.png" alt="Crew Logo" width={28} height={28} className="w-7 h-7 object-contain" />
          crew
        </Link>
      </div>

      {/* Navigation Sections */}
      <div className="flex-1 overflow-y-auto py-6 px-4 space-y-6">
        {/* Menu Section */}
        <div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted-2)] px-3 mb-2">Menu</div>
          <div className="space-y-1">
            {menuLinks.map(({ href, label, icon: Icon }) => {
              const active = pathname === href || pathname.startsWith(href + "/");
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMobileOpen?.(false)}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] transition-colors",
                    active 
                      ? "bg-[var(--surface-2)] text-[var(--text)] font-bold shadow-sm border border-[var(--border)]" 
                      : "text-[var(--muted)] hover:bg-[var(--surface-2)]/50 hover:text-[var(--text)] font-medium border border-transparent"
                  )}
                >
                  <Icon className={cn("w-4 h-4", active ? "text-[var(--text)]" : "text-[var(--muted)]")} />
                  {label}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Account Section */}
        <div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted-2)] px-3 mb-2">Account</div>
          <div className="space-y-1">
            {accountLinks.map(({ href, label, icon: Icon }) => {
              const active = pathname === href || pathname.startsWith(href + "/");
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMobileOpen?.(false)}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] transition-colors",
                    active 
                      ? "bg-[var(--surface-2)] text-[var(--text)] font-bold shadow-sm border border-[var(--border)]" 
                      : "text-[var(--muted)] hover:bg-[var(--surface-2)]/50 hover:text-[var(--text)] font-medium border border-transparent"
                  )}
                >
                  <Icon className={cn("w-4 h-4", active ? "text-[var(--text)]" : "text-[var(--muted)]")} />
                  {label}
                </Link>
              );
            })}
          </div>
        </div>
      </div>
      
      {/* Bottom Profile Widget */}
      <div className="mt-auto border-t border-[var(--border)] p-4">
        {isCandidate && pathname.startsWith("/hiring-access") && (
          <div className="mb-4 rounded-2xl bg-blue-50/50 dark:bg-blue-500/5 p-4 border-none shadow-sm">
            <h4 className="text-[13px] font-bold text-[var(--text)] mb-3">Why Hiring Access?</h4>
            <ul className="space-y-2 mb-4">
              {[
                "Secure GitHub-based access",
                "Review every request manually",
                "Protect candidate trust",
                "Prevent fake job postings"
              ].map((text, i) => (
                <li key={i} className="flex items-start gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
                  <span className="text-[11px] font-medium text-[var(--muted-2)] leading-tight">{text}</span>
                </li>
              ))}
            </ul>
            <div className="w-12 h-12 bg-white dark:bg-zinc-800 rounded-xl flex items-center justify-center border border-[var(--border)] shadow-sm mx-auto">
              <ShieldCheck className="w-6 h-6 text-blue-500" />
            </div>
          </div>
        )}
        {isCandidate && !pathname.startsWith("/hiring-access") && (
          <div className="mb-4 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-4 shadow-sm">
            <div className="text-[12px] font-bold text-[var(--text)] flex items-center justify-between mb-1">
              Profile Strength <ShieldCheck className="w-3.5 h-3.5 text-purple-500" />
            </div>
            <div className="text-[11px] font-medium text-[var(--muted-2)] mb-3 leading-relaxed">Complete your profile to get better job matches.</div>
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="h-1.5 flex-1 rounded-full bg-[var(--surface-3)] overflow-hidden">
                 <div className="h-full bg-indigo-500 rounded-full transition-all duration-1000 ease-out" style={{ width: `${profileScore}%` }} />
              </div>
              <span className="text-[10px] font-black text-[var(--muted-2)]">{profileScore}%</span>
            </div>
            <Link href="/profile" className="text-[11px] font-bold text-indigo-500 hover:text-indigo-600 transition-colors flex items-center gap-1">
              Improve Profile <span className="text-[12px]">→</span>
            </Link>
          </div>
        )}

        {/* Need Help Center */}
        <div className="mb-4 pt-3 border-t border-[var(--border)]">
          <Link href="/help" className="flex items-center gap-3 px-3 py-2 text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface-2)]/50 rounded-lg transition-colors">
            <HelpCircle className="w-4 h-4 text-[var(--muted-2)]" />
            <div>
              <div className="text-[11px] font-bold text-[var(--text)] leading-none">Need help?</div>
              <div className="text-[10px] font-medium text-[var(--muted-2)] mt-0.5">Visit Help Center</div>
            </div>
          </Link>
        </div>
        
        <div className="flex items-center gap-3">
          {session?.user?.image ? (
            <Image src={session.user.image} alt="Avatar" width={36} height={36} className="w-9 h-9 rounded-full object-cover border border-[var(--border)]" unoptimized={false} />
          ) : (
            <div className="w-9 h-9 rounded-full bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-center text-[12px] font-bold text-[var(--text)]">
              {session?.user?.name?.[0] || "U"}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-bold text-[var(--text)] truncate">{session?.user?.name}</p>
            <p className="text-[11px] font-medium text-[var(--muted-2)] truncate capitalize">{role === "candidate" ? "Developer" : role}</p>
          </div>
          
          <button 
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="p-2 text-[var(--muted)] hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-colors shrink-0" 
            title="Sign out"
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
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setMobileOpen?.(false)} />
          <div className="relative w-[280px] max-w-[80vw] h-full bg-[var(--surface)] flex flex-col animate-in slide-in-from-left-full">
            {SidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
