"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import { signOut } from "next-auth/react";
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
  Search,
  ChevronDown,
  ClipboardList,
} from "lucide-react";
import { NotificationModal } from "@/components/navbar/NotificationModal";
import { ThemeSwitch } from "@/components/navbar/ThemeSwitch";

const devLinks = [
  { href: "/dev", label: "Dashboard", icon: LayoutDashboard },
  { href: "/jobs", label: "Jobs", icon: Briefcase },
  { href: "/applications", label: "Applications", icon: FileText },
  { href: "/hiring-access", label: "Hiring Access", icon: ShieldCheck },
];

const hrLinks = [
  { href: "/hr/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/hr/candidates", label: "Candidates", icon: Users },
  { href: "/hr/jobs", label: "My Postings", icon: Briefcase },
  { href: "/hr/assessments", label: "Assessments", icon: ClipboardList },
];

const adminLinks = [
  { href: "/hr/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/hr/candidates", label: "Candidates", icon: Users },
  { href: "/hr/jobs", label: "My Postings", icon: Briefcase },
  { href: "/hr/assessments", label: "Assessments", icon: ClipboardList },
  { href: "/admin/hiring-access", label: "Requests", icon: FileText },
  { href: "/admin/users", label: "Users", icon: ShieldCheck },
];

const marketingLinks = [
  { href: "/developers", label: "For Developers" },
  { href: "/hiring-teams", label: "For Hiring Teams" },
  { href: "/how-it-works", label: "How It Works" },
  { href: "/jobs", label: "Open Roles" },
];

function LogoutDialog({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm fade-in"
        onClick={onClose}
      />
      <div className="relative panel p-6 w-full max-w-sm shadow-2xl fade-up">
        <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--danger)]/20 bg-[var(--danger)]/10">
          <LogOut className="h-4.5 w-4.5 text-[var(--danger)]" />
        </div>
        <h3 className="text-base font-semibold mb-1" style={{ color: "var(--text)" }}>
          Sign out?
        </h3>
        <p className="text-sm mb-6" style={{ color: "var(--muted)" }}>
          You&apos;ll be redirected to the login page.
        </p>
        <div className="flex gap-3">
          <button className="btn btn-ghost flex-1" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn btn-danger flex-1"
            onClick={() => signOut({ callbackUrl: "/login" })}
          >
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
}

function Avatar({ src, name, size }: { src?: string | null; name?: string | null; size: number }) {
  const dim = size === 40 ? "h-10 w-10 text-sm" : "h-8 w-8 text-xs";
  return src ? (
    <Image
      src={src}
      alt="avatar"
      width={size}
      height={size}
      className={cn(dim, "rounded-full object-cover ring-1 ring-[var(--border-2)]")}
    />
  ) : (
    <div className={cn(dim, "rounded-full bg-gradient-to-br from-[var(--blue)] to-[var(--accent)] flex items-center justify-center text-white font-bold")}>
      {name?.[0]?.toUpperCase()}
    </div>
  );
}

export function Navbar({ session, onMenuClick, isDashboard }: { session: any, onMenuClick?: () => void, isDashboard?: boolean }) {
  const pathname = usePathname();
  // Home page: navbar is always dark (ThemeSwitch locks itself to dark on "/").
  const forceDark = pathname === "/";
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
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
      ? { background: "color-mix(in srgb, var(--yellow) 10%, transparent)", color: "var(--yellow)", border: "1px solid color-mix(in srgb, var(--yellow) 22%, transparent)" }
      : role === "hr"
      ? { background: "color-mix(in srgb, var(--purple) 10%, transparent)", color: "var(--purple)", border: "1px solid color-mix(in srgb, var(--purple) 22%, transparent)" }
      : { background: "var(--blue-dim)", color: "var(--blue)", border: "1px solid var(--blue-glow)" };

  const isActive = (href: string) =>
    href === "/dev" ? pathname === href : pathname === href || pathname.startsWith(href + "/");

  if (isDashboard) {
    return (
      <>
        {logoutOpen && <LogoutDialog onClose={() => setLogoutOpen(false)} />}
        <header className="app-header z-40 h-16 flex items-center justify-between gap-4 px-4 lg:px-8 shrink-0 sticky top-0 w-full">
          {/* Left search bar on desktop, menu button on mobile */}
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              className="lg:hidden p-2.5 -ml-1.5 rounded-lg hover:bg-[var(--surface-2)] relative z-50 cursor-pointer active:scale-95 transition"
              style={{ color: "var(--muted)" }}
              onClick={onMenuClick}
              aria-label="Toggle Menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Desktop Search — submits to the jobs board (?q=) */}
            <form
              action="/jobs"
              method="get"
              role="search"
              className="hidden lg:flex items-center gap-2.5 h-9 w-[22rem] rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 text-[var(--muted)] transition-all focus-within:border-[var(--blue)] focus-within:bg-[var(--surface)] focus-within:shadow-[0_0_0_3px_var(--ring)] hover:border-[var(--border-2)]"
            >
              <Search className="w-4 h-4 shrink-0" />
              <input
                type="search"
                name="q"
                placeholder="Search jobs, companies…"
                aria-label="Search jobs"
                className="bg-transparent border-none outline-none focus-visible:outline-none text-[13px] text-[var(--text)] w-full placeholder:text-[var(--muted-2)]"
              />
              <kbd className="kbd shrink-0">↵</kbd>
            </form>

            {/* Mobile Logo */}
            <Link href="/" className="lg:hidden flex items-center gap-2 text-base font-black tracking-tighter" style={{ color: "var(--text)" }}>
              <Image src="/logo.png" alt="Crew Logo" width={24} height={24} className="w-6 h-6 object-contain" />
              crew
            </Link>
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            {mounted && <ThemeSwitch />}

            <NotificationModal />

            {session?.user && (
              <div className="flex items-center pl-2 sm:pl-3 ml-1 border-l border-[var(--border)]">
                <button
                  onClick={() => setLogoutOpen(true)}
                  className="flex items-center gap-2.5 rounded-full md:rounded-xl p-0.5 md:py-1 md:pl-1 md:pr-2.5 hover:bg-[var(--surface-2)] transition-colors text-left cursor-pointer"
                  aria-label="Account menu"
                >
                  <Avatar src={session.user.image} name={session.user.name} size={32} />
                  <div className="hidden md:block">
                    <div className="text-[13px] font-semibold text-[var(--text)] leading-none max-w-[10rem] truncate">{session.user.name}</div>
                    <div className="text-[11px] text-[var(--muted)] mt-1 capitalize leading-none">{roleLabel}</div>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-[var(--muted)] hidden md:block" />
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

      {/* Floating Uniform Pill Header. On the home page it is always dark (the "dark"
          class scopes dark tokens + dark: variants to this subtree); ThemeSwitch is locked there. */}
      <header className={cn("fixed top-0 left-0 right-0 z-[60] pt-3 sm:pt-5 px-4 sm:px-6 pointer-events-none w-full", forceDark && "dark")}>
        <div className="max-w-5xl mx-auto w-full pointer-events-auto">
          <div className="liquid-glass-nav rounded-full px-4 sm:px-6 py-2 sm:py-2.5 flex items-center justify-between transition-all duration-300">
            {/* Left: Logo & Links */}
            <div className="flex items-center gap-5 sm:gap-8">
              <Link
                href="/"
                className="flex items-center gap-2.5 text-base sm:text-lg font-bold tracking-tight text-[var(--text)] dark:text-white hover:opacity-90 transition-opacity"
              >
                <Image src="/logo.png" alt="Crew Logo" width={26} height={26} className="w-6 h-6 object-contain" />
                <span className="font-semibold text-lg">Crew</span>
              </Link>

              {/* Desktop Nav Links */}
              <nav className="hidden md:flex items-center gap-1">
                {(session?.user ? links : marketingLinks).map(({ href, label }) => {
                  const active = isActive(href);
                  return (
                    <Link
                      key={href}
                      href={href}
                      className={cn(
                        "px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-all",
                        active
                          ? "bg-[var(--surface-3)] dark:bg-white/15 text-[var(--text)] dark:text-white font-semibold shadow-xs"
                          : "text-[var(--text-2)] dark:text-white/70 hover:text-[var(--text)] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5"
                      )}
                    >
                      {label}
                    </Link>
                  );
                })}
              </nav>
            </div>

            {/* Right: ThemeSwitch + Actions */}
            <div className="flex items-center gap-2 sm:gap-4">
              {mounted && (
                <div className="flex items-center">
                  <ThemeSwitch />
                </div>
              )}

              {session?.user ? (
                <div className="flex items-center gap-2.5 pl-2 border-l border-[var(--border)] dark:border-white/10">
                  <span
                    className="text-[10px] font-semibold uppercase tracking-[0.12em] px-2 py-0.5 rounded-full hidden sm:inline-block"
                    style={roleBadgeStyle}
                  >
                    {roleLabel}
                  </span>
                  <Link href="/profile" className="rounded-full hover:opacity-90 transition-opacity" aria-label="Profile">
                    <Avatar src={session.user.image} name={session.user.name} size={30} />
                  </Link>
                  <button
                    onClick={() => setLogoutOpen(true)}
                    className="p-1.5 rounded-full hover:bg-[var(--danger)]/10 text-[var(--muted)] hover:text-[var(--danger)] transition-colors cursor-pointer"
                    title="Sign out"
                    aria-label="Sign out"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="hidden sm:flex items-center gap-2.5 sm:gap-3">
                  <Link
                    href="/login"
                    className="text-xs sm:text-sm font-medium text-[var(--text)] dark:text-white hover:opacity-80 transition-opacity"
                  >
                    Sign Up
                  </Link>
                  <Link
                    href="/login"
                    className="rounded-full px-4 sm:px-5 py-1.5 text-xs sm:text-sm font-semibold transition-all shadow-sm bg-[var(--surface-3)] text-[var(--text)] hover:bg-[var(--surface-4)] dark:bg-white/10 dark:text-white dark:hover:bg-white/15 border border-black/5 dark:border-white/10"
                  >
                    Login
                  </Link>
                </div>
              )}

              {/* Mobile Menu Button */}
              <button
                className="md:hidden p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-[var(--text)] dark:text-white cursor-pointer active:scale-95 transition"
                aria-label="Toggle Menu"
                aria-expanded={mobileOpen}
                onClick={() => setMobileOpen(!mobileOpen)}
              >
                {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>

          {/* Mobile Dropdown */}
          {mobileOpen && (
            <div className="mt-2 p-4 rounded-3xl bg-[var(--surface)]/95 dark:bg-[#0d1016]/95 backdrop-blur-xl border border-[var(--border)] dark:border-white/10 shadow-2xl flex flex-col gap-2 pointer-events-auto">
              {(session?.user ? links : marketingLinks).map(({ href, label }) => {
                const active = isActive(href);
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "px-4 py-2.5 rounded-2xl text-sm font-medium transition-colors",
                      active
                        ? "bg-[var(--blue-dim)] text-[var(--blue)] font-bold"
                        : "text-[var(--text)] hover:bg-[var(--surface-2)]"
                    )}
                  >
                    {label}
                  </Link>
                );
              })}

              <div className="flex items-center justify-between px-4 py-2.5 border-t border-[var(--border)] dark:border-white/10 mt-1">
                <span className="text-xs font-semibold text-[var(--muted)]">Appearance</span>
                {mounted && <ThemeSwitch />}
              </div>

              {!session?.user && (
                <div className="flex gap-2 pt-2 border-t border-[var(--border)] dark:border-white/10">
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 text-center py-2.5 rounded-xl text-sm font-medium border border-[var(--border)] text-[var(--text)] hover:bg-[var(--surface-2)]"
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 text-center py-2.5 rounded-xl text-sm font-bold bg-[var(--blue)] text-white hover:bg-[var(--blue-mid)]"
                  >
                    Sign Up
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>
      </header>
    </>
  );
}
