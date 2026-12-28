"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { NotificationModal } from "@/components/navbar/NotificationModal";
import { ThemeButton } from "@/components/navbar/theme-button";
import { AccountMenu, type SessionUser } from "./account-menu";
import { Logo } from "./logo";
import { publicLinks } from "./nav-config";

/** Top bar of the signed-in app. */
export function AppBar({ user }: { user: SessionUser }) {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg)] pt-[env(safe-area-inset-top,0px)]">
      <div className="flex h-[var(--topbar)] items-center gap-2 px-4 lg:px-10">
        <div className="lg:hidden"><Logo /></div>
        {/* Submits to the job board (?q=). */}
        <form action="/jobs" role="search" className="hidden w-full max-w-sm items-center gap-2.5 text-[var(--muted)] lg:flex">
          <Search className="h-[18px] w-[18px] shrink-0" strokeWidth={1.8} />
          <input
            type="search"
            name="q"
            placeholder="Search roles, companies or skills"
            aria-label="Search jobs"
            className="h-9 w-full bg-transparent text-[var(--text)] outline-none placeholder:text-[var(--muted)]"
          />
        </form>
        <div className="ml-auto flex items-center gap-1">
          <ThemeButton className="hidden sm:inline-flex" />
          <NotificationModal role={user.role} />
          <div className="ml-1"><AccountMenu user={user} /></div>
        </div>
      </div>
    </header>
  );
}

/** Top bar of the public pages. Over the landing hero it is dark; after it, it follows the theme. */
export function PublicBar({ user }: { user?: SessionUser | null }) {
  const pathname = usePathname();
  const overHero = useOverHero(pathname === "/");

  return (
    <header className={cn("fixed inset-x-0 top-0 z-50 px-3 pt-[calc(12px+env(safe-area-inset-top,0px))] text-[var(--text)] md:px-6", overHero && "dark")}>
      <div className="glass-bar mx-auto flex h-14 max-w-[72rem] items-center gap-6 rounded-full pl-5 pr-2.5">
        <Logo />
        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {publicLinks.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              aria-current={pathname === href ? "page" : undefined}
              className={cn("rounded-full px-3.5 py-2 text-[0.9375rem] font-medium transition-colors", pathname === href ? "text-[var(--text)]" : "text-[var(--muted)] hover:text-[var(--text)]")}
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <ThemeButton className={overHero ? "hidden" : undefined} />
          {user ? (
            <AccountMenu user={user} />
          ) : (
            <Link href="/login" className="btn btn-primary btn-sm">Sign in</Link>
          )}
        </div>
      </div>
    </header>
  );
}

/** True while the landing hero is behind the bar. */
export function useOverHero(enabled: boolean) {
  const [over, setOver] = useState(true);
  useEffect(() => {
    if (!enabled) return;
    const update = () => setOver(window.scrollY < window.innerHeight - 60);
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [enabled]);
  return enabled && over;
}
