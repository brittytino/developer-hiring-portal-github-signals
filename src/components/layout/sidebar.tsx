"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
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
} from "lucide-react";
import { useState, useEffect } from "react";
import { signOut } from "next-auth/react";
import { useTheme } from "next-themes";
import { motion } from "framer-motion";

const devLinks = [
  { href: "/dev", label: "Dashboard", icon: LayoutDashboard },
  { href: "/jobs", label: "Browse Jobs", icon: Briefcase },
  { href: "/applications", label: "My Applications", icon: FileText },
  { href: "/hiring/apply", label: "Hiring Access", icon: ShieldCheck },
  { href: "/profile", label: "Profile", icon: User },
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
  { href: "/admin/hiring-access", label: "Hiring Requests", icon: FileText },
  { href: "/admin/users", label: "User Management", icon: ShieldCheck },
];

interface SidebarProps {
  role?: string;
  user?: {
    name?: string | null;
    image?: string | null;
    slug?: string | null;
  };
}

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
          You&apos;ll be redirected to the login page.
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

export function Sidebar({ role, user }: SidebarProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    setMounted(true);
  }, []);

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

  const navContent = (
    <>
      {/* Wordmark */}
      <div
        className="flex items-center justify-between px-4 py-[14px]"
        style={{ borderBottom: "1px solid var(--border)" }}
      >
        <span
          className="text-[15px] font-bold"
          style={{ color: "var(--text)", letterSpacing: "-0.03em" }}
        >
          crew
        </span>
        <div className="flex items-center gap-1.5">
          {mounted && (
            <button
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="p-1.5 rounded-md transition-colors"
              style={{ color: "var(--muted-2)" }}
              title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            >
              {theme === "dark" ? (
                <Sun className="h-3.5 w-3.5" />
              ) : (
                <Moon className="h-3.5 w-3.5" />
              )}
            </button>
          )}
          <span
            className="text-[10px] font-bold uppercase tracking-widest px-2 py-1 rounded"
            style={roleBadgeStyle}
          >
            {roleLabel}
          </span>
        </div>
      </div>

      {/* Nav links */}
      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
        {links.map(({ href, label, icon: Icon }) => {
          const active =
            href === "/dev"
              ? pathname === href
              : pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors z-10 group"
              )}
              style={{
                color: active ? "var(--text)" : "var(--muted-2)",
              }}
            >
              {active && (
                <motion.div
                  layoutId="sidebar-active"
                  className="absolute inset-0 rounded-lg bg-blue-500/10 border border-blue-500/20 z-[-1]"
                  initial={false}
                  transition={{ type: "spring", stiffness: 350, damping: 30 }}
                />
              )}
              <Icon
                className={cn("h-4 w-4 flex-shrink-0 transition-transform group-hover:scale-110", active ? "text-blue-500" : "")}
                style={{ color: active ? "var(--blue)" : "currentColor" }}
              />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* User section */}
      {user && (
        <div className="p-3" style={{ borderTop: "1px solid var(--border)" }}>
          <div className="flex items-center gap-2.5 px-2 py-1.5 rounded-md">
            {user.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.image}
                alt={user.name ?? "avatar"}
                className="h-7 w-7 rounded-full flex-shrink-0"
                style={{ boxShadow: "0 0 0 1px rgba(255,255,255,0.1)" }}
              />
            ) : (
              <div
                className="h-7 w-7 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                style={{ background: "var(--blue)" }}
              >
                {user.name?.[0]?.toUpperCase() ?? "?"}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p
                className="text-[13px] font-medium truncate"
                style={{ color: "var(--text)" }}
              >
                {user.name}
              </p>
              <p className="text-[11px] truncate" style={{ color: "var(--muted)" }}>
                @{user.slug ?? "—"}
              </p>
            </div>
            <button
              onClick={() => setLogoutOpen(true)}
              className="flex-shrink-0 p-1.5 rounded-md transition-colors"
              style={{ color: "var(--muted)" }}
              title="Sign out"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </>
  );

  return (
    <>
      {logoutOpen && <LogoutDialog onClose={() => setLogoutOpen(false)} />}

      {/* Mobile hamburger */}
      <button
        className="fixed top-4 left-4 z-50 lg:hidden rounded-md p-2"
        style={{
          color: "var(--muted-2)",
          background: "var(--surface)",
          border: "1px solid var(--border)",
        }}
        onClick={() => setMobileOpen(!mobileOpen)}
      >
        {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
      </button>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden"
          style={{ background: "rgba(0,0,0,0.5)" }}
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Mobile sidebar */}
      <aside
        className="fixed inset-y-0 left-0 z-40 w-56 flex flex-col lg:hidden"
        style={{
          background: "var(--surface)",
          borderRight: "1px solid var(--border)",
          transform: mobileOpen ? "translateX(0)" : "translateX(-100%)",
          transition: "transform 0.2s ease",
        }}
      >
        {navContent}
      </aside>

      {/* Desktop sidebar */}
      <aside
        className="hidden lg:flex fixed inset-y-0 left-0 w-64 flex-col glass"
        style={{
          borderRight: "1px solid var(--border)",
        }}
      >
        {navContent}
      </aside>
    </>
  );
}
