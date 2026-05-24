"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import { signOut } from "next-auth/react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Briefcase,
  User,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  Users,
  FileText,
  Sun,
  Moon,
  Search,
  Bell,
  ChevronDown,
} from "lucide-react";

const devLinks = [
  { href: "/dev", label: "Dashboard", icon: LayoutDashboard },
  { href: "/jobs", label: "Jobs", icon: Briefcase },
  { href: "/applications", label: "Applications", icon: FileText },
  { href: "/hiring/apply", label: "Hiring Access", icon: ShieldCheck },
];

const hrLinks = [
  { href: "/hr/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/hr/candidates", label: "Candidates", icon: Users },
  { href: "/hr/jobs", label: "My Postings", icon: Briefcase },
];

const adminLinks = [
  { href: "/hr/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/hr/candidates", label: "Candidates", icon: Users },
  { href: "/hr/jobs", label: "My Postings", icon: Briefcase },
  { href: "/admin/hiring-access", label: "Requests", icon: FileText },
  { href: "/admin/users", label: "Users", icon: ShieldCheck },
];

function LogoutDialog({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <div
        className="relative panel p-6 w-full max-w-sm shadow-2xl"
        style={{ borderColor: "var(--border-2)" }}
      >
        <h3 className="text-base font-semibold mb-1" style={{ color: "var(--text)" }}>
          Sign out?
        </h3>
        <p className="text-sm mb-5" style={{ color: "var(--muted-2)" }}>
          You'll be redirected to the login page.
        </p>
        <div className="flex gap-3">
          <button
            className="btn btn-danger flex-1"
            onClick={() => signOut({ callbackUrl: "/login" })}
          >
            Sign out
          </button>
          <button className="btn btn-ghost flex-1" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

export function Navbar({ session, onMenuClick, isDashboard }: { session: any, onMenuClick?: () => void, isDashboard?: boolean }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const role = session?.user?.role;
  const links =
    role === "admin" ? adminLinks :
    role === "hr" ? hrLinks :
    devLinks;

  const roleLabel =
    role === "admin" ? "Admin" :
    role === "hr" ? "Recruiter" :
    "Developer";

  const roleBadgeStyle =
    role === "admin"
      ? { background: "color-mix(in srgb, var(--yellow) 10%, transparent)", color: "var(--yellow)", border: "1px solid color-mix(in srgb, var(--yellow) 20%, transparent)" }
      : role === "hr"
      ? { background: "color-mix(in srgb, var(--purple) 10%, transparent)", color: "var(--purple)", border: "1px solid color-mix(in srgb, var(--purple) 20%, transparent)" }
      : { background: "var(--blue-dim)", color: "var(--blue)", border: "1px solid var(--blue-glow)" };

  if (isDashboard) {
    return (
      <>
        {logoutOpen && <LogoutDialog onClose={() => setLogoutOpen(false)} />}
        <header className="z-40 h-16 bg-[var(--surface)] border-b border-[var(--border)] flex items-center justify-between px-4 lg:px-8 shrink-0 sticky top-0 w-full">
          {/* Left search bar on desktop, menu button on mobile */}
          <div className="flex items-center gap-4 flex-1">
            <button
              className="lg:hidden p-2 rounded-md hover:bg-[var(--surface-2)]"
              style={{ color: "var(--muted-2)" }}
              onClick={onMenuClick}
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Desktop Mock Search Bar */}
            <div className="hidden lg:flex items-center gap-2 bg-[var(--surface-2)] border border-[var(--border)] rounded-xl px-3 py-1.5 w-80 text-[var(--muted-2)] focus-within:border-blue-500/50 transition-all cursor-text group">
              <Search className="w-4 h-4 text-[var(--muted)]" />
              <input 
                type="text" 
                placeholder="Search for jobs, companies..." 
                className="bg-transparent border-none outline-none text-[13px] text-[var(--text)] w-full placeholder-[var(--muted)] font-medium"
              />
              <span className="text-[10px] font-bold bg-[var(--surface-3)] px-1.5 py-0.5 rounded border border-[var(--border)] select-none">⌘K</span>
            </div>

            {/* Mobile Logo */}
            <Link href="/" className="lg:hidden flex items-center gap-2 text-base font-black tracking-tighter" style={{ color: "var(--text)" }}>
              <img src="/logo.png" alt="Crew Logo" className="w-6 h-6 object-contain" />
              crew
            </Link>
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-4">
            {/* Theme Toggle */}
            {mounted && (
              <button
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                className="p-2 rounded-xl transition-colors hover:bg-[var(--surface-2)] text-[var(--muted-2)] hover:text-[var(--text)]"
              >
                {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            )}

            {/* Notifications */}
            <button className="relative p-2 rounded-xl transition-colors hover:bg-[var(--surface-2)] text-[var(--muted-2)] hover:text-[var(--text)]">
              <Bell className="w-4.5 h-4.5" />
              <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-red-500 text-white text-[9px] font-black flex items-center justify-center border border-[var(--surface)]">3</span>
            </button>

            {/* User Profile Info Dropdown */}
            {session?.user && (
              <div className="flex items-center gap-3 pl-3 border-l border-[var(--border)]">
                <button 
                  onClick={() => setLogoutOpen(true)}
                  className="flex items-center gap-2.5 hover:opacity-80 transition-opacity text-left cursor-pointer"
                >
                  {session.user.image ? (
                    <img src={session.user.image} alt="avatar" className="h-8 w-8 rounded-full object-cover border border-[var(--border)]" />
                  ) : (
                    <div className="h-8 w-8 rounded-full bg-[var(--blue)] flex items-center justify-center text-white font-bold text-xs border border-[var(--border)]">
                      {session.user.name?.[0]?.toUpperCase()}
                    </div>
                  )}
                  <div className="hidden md:block">
                    <div className="text-[13px] font-bold text-[var(--text)] leading-none">{session.user.name}</div>
                    <div className="text-[10px] font-semibold text-[var(--muted-2)] mt-0.5 capitalize">{role === "candidate" ? "Developer" : role}</div>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-[var(--muted-2)] hidden md:block" />
                </button>
              </div>
            )}
          </div>
        </header>
      </>
    );
  }

  return (
    <>
      {logoutOpen && <LogoutDialog onClose={() => setLogoutOpen(false)} />}

      <header className={cn(
        "z-40 h-16 bg-[var(--bg)] border-b border-[var(--border)] flex items-center justify-between px-4 lg:px-8 shrink-0",
        "fixed top-0 left-0 right-0 w-full"
      )}>
        <div className="flex items-center gap-6">
          {/* Logo */}
          <Link href="/" className={cn("flex items-center gap-2 text-xl font-black tracking-tighter", isDashboard && "lg:hidden")} style={{ color: "var(--text)" }}>
            <img src="/logo.png" alt="Crew Logo" className="w-7 h-7 object-contain" />
            crew
          </Link>

          {/* Desktop Nav Links (Hidden if Dashboard Layout) */}
          {!isDashboard && (
            <div className="hidden lg:flex items-center gap-1">
              {session?.user ? (
                links.map(({ href, label }) => {
                  const active =
                    href === "/dev"
                      ? pathname === href
                      : pathname === href || pathname.startsWith(href + "/");
                  return (
                    <Link
                      key={href}
                      href={href}
                      className={cn(
                        "px-3 py-2 rounded-md text-sm font-medium transition-colors hover:bg-[var(--surface-2)]",
                        active ? "bg-[var(--surface-2)] text-[var(--text)]" : "text-[var(--text)] hover:bg-[var(--surface-2)]"
                      )}
                    >
                      {label}
                    </Link>
                  );
                })
              ) : (
                <div className="flex items-center gap-2">
                  <Link href="/developers" className="px-3 py-2 rounded-md text-sm font-medium text-[var(--text)] hover:bg-[var(--surface-2)] transition-colors">For Developers</Link>
                  <Link href="/hiring-teams" className="px-3 py-2 rounded-md text-sm font-medium text-[var(--text)] hover:bg-[var(--surface-2)] transition-colors">For Hiring Teams</Link>
                  <Link href="/how-it-works" className="px-3 py-2 rounded-md text-sm font-medium text-[var(--text)] hover:bg-[var(--surface-2)] transition-colors">How It Works</Link>
                  <Link href="/jobs" className="px-3 py-2 rounded-md text-sm font-medium text-[var(--text)] hover:bg-[var(--surface-2)] transition-colors">Open Roles</Link>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-3">
          {mounted && (
            <button
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="hidden lg:flex p-2 rounded-md transition-colors hover:bg-[var(--surface-2)]"
              style={{ color: "var(--muted-2)" }}
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          )}

          {session?.user ? (
            <div className="hidden lg:flex items-center gap-3 ml-2 pl-3 border-l border-[var(--border)]">
              <span
                className="text-[10px] font-semibold uppercase tracking-widest px-1.5 py-0.5 rounded"
                style={roleBadgeStyle}
              >
                {roleLabel}
              </span>
              <Link href="/profile" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
                {session.user.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={session.user.image} alt="avatar" className="h-8 w-8 rounded-full ring-1 ring-[var(--border-2)]" />
                ) : (
                  <div className="h-8 w-8 rounded-full bg-[var(--blue)] flex items-center justify-center text-white font-bold text-xs">
                    {session.user.name?.[0]?.toUpperCase()}
                  </div>
                )}
              </Link>
              <button
                onClick={() => setLogoutOpen(true)}
                className="p-2 rounded-md transition-colors hover:bg-[var(--danger)] hover:text-white"
                style={{ color: "var(--muted)" }}
                title="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="hidden lg:flex items-center gap-3">
              <Link href="/login" className="text-sm font-semibold text-[var(--text)] hover:text-[var(--blue)] transition-colors">
                Sign In
              </Link>
              <Link href="/login" className="btn btn-primary rounded-full px-4 h-9 font-semibold text-sm">
                Get Started
              </Link>
            </div>
          )}

          {/* Mobile Toggle */}
          <button
            className="lg:hidden p-2 rounded-md hover:bg-[var(--surface-2)]"
            style={{ color: "var(--muted-2)" }}
            onClick={() => {
              if (onMenuClick) {
                onMenuClick();
              } else {
                setMobileOpen(!mobileOpen);
              }
            }}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Menu (Only used when NOT in Dashboard mode) */}
      {mobileOpen && !isDashboard && (
        <div className="fixed inset-0 top-16 z-40 bg-[var(--bg)] p-4 flex flex-col gap-4 border-t border-[var(--border)] overflow-y-auto lg:hidden">
          {session?.user ? (
            <>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-3">
                  {session.user.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={session.user.image} alt="avatar" className="h-10 w-10 rounded-full ring-1 ring-[var(--border-2)]" />
                  ) : (
                    <div className="h-10 w-10 rounded-full bg-[var(--blue)] flex items-center justify-center text-white font-bold text-sm">
                      {session.user.name?.[0]?.toUpperCase()}
                    </div>
                  )}
                  <div>
                    <p className="font-semibold text-[var(--text)] text-sm">{session.user.name}</p>
                    <span className="text-[10px] font-semibold uppercase tracking-widest px-1.5 py-0.5 rounded mt-1 inline-block" style={roleBadgeStyle}>
                      {roleLabel}
                    </span>
                  </div>
                </div>
                {mounted && (
                  <button
                    onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                    className="p-2 rounded-md bg-[var(--surface-2)]"
                    style={{ color: "var(--text)" }}
                  >
                    {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                  </button>
                )}
              </div>
              <div className="flex flex-col gap-1 border-t border-[var(--border)] pt-4">
                {links.map(({ href, label, icon: Icon }) => (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium hover:bg-[var(--surface-2)] text-[var(--text)]"
                  >
                    <Icon className="h-4 w-4 text-[var(--blue)]" />
                    {label}
                  </Link>
                ))}
                <Link
                  href="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium hover:bg-[var(--surface-2)] text-[var(--text)]"
                >
                  <User className="h-4 w-4 text-[var(--blue)]" />
                  Profile
                </Link>
                <button
                  onClick={() => {
                    setMobileOpen(false);
                    setLogoutOpen(true);
                  }}
                  className="flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium hover:bg-[var(--danger)]/10 text-[var(--danger)]"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </button>
              </div>
            </>
          ) : (
            <div className="flex flex-col gap-2">
              <Link href="/developers" onClick={() => setMobileOpen(false)} className="px-4 py-3 rounded-lg text-sm font-medium hover:bg-[var(--surface-2)] text-[var(--text)]">For Developers</Link>
              <Link href="/hiring-teams" onClick={() => setMobileOpen(false)} className="px-4 py-3 rounded-lg text-sm font-medium hover:bg-[var(--surface-2)] text-[var(--text)]">For Hiring Teams</Link>
              <Link href="/how-it-works" onClick={() => setMobileOpen(false)} className="px-4 py-3 rounded-lg text-sm font-medium hover:bg-[var(--surface-2)] text-[var(--text)]">How It Works</Link>
              <Link href="/jobs" onClick={() => setMobileOpen(false)} className="px-4 py-3 rounded-lg text-sm font-medium hover:bg-[var(--surface-2)] text-[var(--text)]">Open Roles</Link>
              <hr className="border-[var(--border)] my-2" />
              <div className="flex flex-col gap-3 px-4">
                <Link href="/login" onClick={() => setMobileOpen(false)} className="btn btn-ghost w-full justify-center">Sign In</Link>
                <Link href="/login" onClick={() => setMobileOpen(false)} className="btn btn-primary w-full justify-center">Get Started</Link>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
