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
];

const adminLinks = [
  { href: "/hr/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/hr/candidates", label: "Candidates", icon: Users },
  { href: "/hr/jobs", label: "My Postings", icon: Briefcase },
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
                    <div className="text-[11px] text-[var(--muted)] mt-1 capitalize leading-none">{role === "candidate" ? "Developer" : role}</div>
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

      <header className="app-header z-[60] h-16 flex items-center justify-between px-4 lg:px-8 shrink-0 fixed top-0 left-0 right-0 w-full">
        <div className="flex items-center gap-8">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 text-xl font-black tracking-tighter" style={{ color: "var(--text)" }}>
            <Image src="/logo.png" alt="Crew Logo" width={28} height={28} className="w-7 h-7 object-contain" />
            crew
          </Link>

          {/* Desktop Nav Links */}
          <nav className="hidden lg:flex items-center gap-0.5">
            {(session?.user ? links : marketingLinks).map(({ href, label }) => {
              const active = isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-[13.5px] font-medium transition-colors",
                    active
                      ? "bg-[var(--surface-2)] text-[var(--text)]"
                      : "text-[var(--text-2)] hover:text-[var(--text)] hover:bg-[var(--surface-2)]"
                  )}
                >
                  {label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-3">
          {mounted && (
            <div className="hidden lg:flex items-center">
              <ThemeSwitch />
            </div>
          )}

          {session?.user ? (
            <div className="hidden lg:flex items-center gap-3 ml-1 pl-4 border-l border-[var(--border)]">
              <span
                className="text-[10px] font-semibold uppercase tracking-[0.12em] px-2 py-0.5 rounded-full"
                style={roleBadgeStyle}
              >
                {roleLabel}
              </span>
              <Link href="/profile" className="rounded-full hover:opacity-90 transition-opacity" aria-label="Profile">
                <Avatar src={session.user.image} name={session.user.name} size={32} />
              </Link>
              <button
                onClick={() => setLogoutOpen(true)}
                className="p-2 rounded-lg transition-colors text-[var(--muted)] hover:text-[var(--danger)] hover:bg-[var(--danger)]/10 cursor-pointer"
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="hidden lg:flex items-center gap-2">
              <Link href="/login" className="px-3 py-1.5 rounded-lg text-[13.5px] font-medium text-[var(--text-2)] hover:text-[var(--text)] hover:bg-[var(--surface-2)] transition-colors">
                Sign in
              </Link>
              <Link href="/login" className="btn btn-primary rounded-full px-4 h-9 text-[13.5px]">
                Get Started
              </Link>
            </div>
          )}

          {/* Mobile Toggle */}
          <button
            className="lg:hidden p-2.5 -mr-1.5 rounded-lg hover:bg-[var(--surface-2)] relative z-50 cursor-pointer active:scale-95 transition"
            style={{ color: "var(--muted)" }}
            aria-label="Toggle Menu"
            aria-expanded={mobileOpen}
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
        <div className="fixed inset-0 top-16 z-[50] bg-[var(--bg)] p-4 flex flex-col gap-4 overflow-y-auto lg:hidden fade-in">
          {session?.user ? (
            <>
              <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
                <div className="flex items-center gap-3">
                  <Avatar src={session.user.image} name={session.user.name} size={40} />
                  <div>
                    <p className="font-semibold text-[var(--text)] text-sm">{session.user.name}</p>
                    <span className="text-[10px] font-semibold uppercase tracking-[0.12em] px-2 py-0.5 rounded-full mt-1 inline-block" style={roleBadgeStyle}>
                      {roleLabel}
                    </span>
                  </div>
                </div>
                {mounted && <ThemeSwitch />}
              </div>
              <div className="flex flex-col gap-0.5">
                {[...links, { href: "/profile", label: "Profile", icon: User }].map(({ href, label, icon: Icon }) => (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setMobileOpen(false)}
                    data-active={isActive(href)}
                    className="flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium text-[var(--text)] hover:bg-[var(--surface-2)] data-[active=true]:bg-[var(--blue-dim)]"
                  >
                    <Icon className="h-4 w-4 text-[var(--blue)]" />
                    {label}
                  </Link>
                ))}
                <button
                  onClick={() => {
                    setMobileOpen(false);
                    setLogoutOpen(true);
                  }}
                  className="mt-2 flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium hover:bg-[var(--danger)]/10 text-[var(--danger)] border-t border-[var(--border)]"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </button>
              </div>
            </>
          ) : (
            <div className="flex flex-col gap-1">
              {marketingLinks.map(({ href, label }) => (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMobileOpen(false)}
                  className="px-4 py-3 rounded-lg text-[15px] font-medium hover:bg-[var(--surface-2)] text-[var(--text)]"
                >
                  {label}
                </Link>
              ))}
              <div className="flex items-center justify-between px-4 py-3 mt-2 border-t border-[var(--border)]">
                <span className="text-sm font-medium text-[var(--muted)]">Appearance</span>
                {mounted && <ThemeSwitch />}
              </div>
              <div className="flex flex-col gap-3 px-4 pt-2">
                <Link href="/login" onClick={() => setMobileOpen(false)} className="btn btn-ghost w-full justify-center h-11">Sign In</Link>
                <Link href="/login" onClick={() => setMobileOpen(false)} className="btn btn-primary w-full justify-center h-11">Get Started</Link>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
