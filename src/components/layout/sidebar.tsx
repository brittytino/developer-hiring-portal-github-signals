"use client";

import Link from "next/link";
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
  Sun,
  Moon
} from "lucide-react";
import { useEffect, useState } from "react";
import { signOut } from "next-auth/react";
import { useTheme } from "next-themes";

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
  
  useEffect(() => setMounted(true), []);

  const role = session?.user?.role;
  const links =
    role === "admin" ? adminLinks :
    role === "hr" ? hrLinks :
    devLinks;

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[var(--surface)] border-r border-[var(--border)] w-[260px] shadow-sm">
      <div className="h-16 flex items-center px-6 border-b border-[var(--border)]">
        <Link href="/" className="flex items-center gap-2 text-xl font-black tracking-tighter" style={{ color: "var(--text)" }}>
          <img src="/logo.png" alt="Crew Logo" className="w-7 h-7 object-contain" />
          crew
        </Link>
      </div>

      <div className="flex-1 overflow-y-auto py-6 px-4 space-y-1">
        <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted-2)] px-3 mb-2">Menu</div>
        {links.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              onClick={() => setMobileOpen?.(false)}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] transition-colors",
                active 
                  ? "bg-[var(--surface-2)] text-[var(--text)] font-bold" 
                  : "text-[var(--muted)] hover:bg-[var(--surface-2)]/50 hover:text-[var(--text)] font-medium"
              )}
            >
              <Icon className={cn("w-4 h-4", active ? "text-[var(--text)]" : "text-[var(--muted)]")} />
              {label}
            </Link>
          );
        })}
      </div>
      
      {/* Bottom Profile Widget */}
      <div className="mt-auto border-t border-[var(--border)] p-4">
        {role === "candidate" && (
          <div className="mb-4 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
            <div className="text-[11px] font-bold text-[var(--text)] mb-1">Profile Strength</div>
            <div className="text-[10px] font-medium text-[var(--muted-2)] mb-2">Complete your profile to stand out</div>
            <div className="flex items-center justify-between gap-2">
               <Link href="/profile" className="inline-flex px-2 py-1 rounded bg-blue-500/10 text-blue-500 text-[10px] font-bold hover:bg-blue-500/20 transition-colors border border-blue-500/20">
                 Update Profile
               </Link>
               <div className="w-6 h-6 rounded-full border-2 border-blue-500 flex items-center justify-center text-[9px] font-bold text-[var(--text)]">
                 65%
               </div>
            </div>
          </div>
        )}
        
        <div className="flex items-center gap-3">
          {session?.user?.image ? (
            <img src={session.user.image} alt="Avatar" className="w-9 h-9 rounded-full object-cover border border-[var(--border)]" />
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
