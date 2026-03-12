"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Briefcase,
  User,
  GitBranch,
  LogOut,
  Menu,
  X,
  Zap,
  ShieldCheck,
} from "lucide-react";
import { useState } from "react";
import { signOut } from "next-auth/react";

const devLinks = [
  { href: "/dev", label: "Dashboard", icon: LayoutDashboard },
  { href: "/jobs", label: "Jobs", icon: Briefcase },
  { href: "/applications", label: "Applications", icon: GitBranch },
  { href: "/profile", label: "Profile", icon: User },
];

const hrLinks = [
  { href: "/hr/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/hr/candidates", label: "Candidates", icon: User },
  { href: "/hr/jobs", label: "Jobs", icon: Briefcase },
];

const adminLinks = [
  { href: "/hr/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/hr/candidates", label: "Candidates", icon: User },
  { href: "/hr/jobs", label: "Jobs", icon: Briefcase },
  { href: "/admin/users", label: "User Roles", icon: ShieldCheck },
];

interface SidebarProps {
  role?: string;
  user?: {
    name?: string | null;
    image?: string | null;
    slug?: string | null;
  };
}

export function Sidebar({ role, user }: SidebarProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const links =
    role === "admin" ? adminLinks :
    role === "hr" ? hrLinks :
    devLinks;

  const navContent = (
    <>
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-4 py-5 border-b border-white/[0.06]">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2563EB] glow-blue">
          <Zap className="h-4 w-4 text-white" />
        </div>
        <span className="text-lg font-bold tracking-tight text-white">
          Crew
        </span>
        {(role === "hr") && (
          <span className="ml-auto text-xs px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-400 border border-purple-500/20 font-medium">
            HR
          </span>
        )}
        {role === "admin" && (
          <span className="ml-auto text-xs px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 border border-amber-500/20 font-medium">
            ADMIN
          </span>
        )}
      </div>

      {/* Nav links */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-1 mt-2">
        {links.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150",
                active
                  ? "bg-[#2563EB]/15 text-[#60A5FA] border border-[#2563EB]/25"
                  : "text-gray-400 hover:text-white hover:bg-white/5 border border-transparent"
              )}
            >
              <Icon
                className={cn(
                  "h-4 w-4 flex-shrink-0",
                  active ? "text-[#60A5FA]" : "text-gray-500"
                )}
              />
              {label}
              {active && (
                <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#60A5FA]" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* User footer */}
      {user && (
        <div className="border-t border-white/[0.06] p-3">
          <div className="flex items-center gap-3 rounded-lg px-3 py-2.5">
            {user.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.image}
                alt={user.name ?? "avatar"}
                className="h-8 w-8 rounded-full ring-2 ring-[#2563EB]/30"
              />
            ) : (
              <div className="h-8 w-8 rounded-full bg-[#2563EB] flex items-center justify-center text-white text-sm font-bold">
                {user.name?.[0]?.toUpperCase() ?? "?"}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">
                {user.name}
              </p>
              <p className="text-xs text-gray-500 truncate">
                @{user.slug ?? "—"}
              </p>
            </div>
            <button
              onClick={() => signOut({ callbackUrl: "/" })}
              className="text-gray-500 hover:text-red-400 transition-colors"
              title="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );

  return (
    <>
      {/* Mobile hamburger */}
      <button
        className="fixed top-4 left-4 z-50 lg:hidden glass rounded-lg p-2 text-gray-400 hover:text-white"
        onClick={() => setMobileOpen(!mobileOpen)}
      >
        {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Mobile sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 w-64 flex flex-col border-r transition-transform duration-300 lg:hidden",
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        )}
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        {navContent}
      </aside>

      {/* Desktop sidebar */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-64 flex-col border-r" style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
        {navContent}
      </aside>
    </>
  );
}
