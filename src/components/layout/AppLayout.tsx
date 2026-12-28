"use client";

import { usePathname } from "next/navigation";
import type { SessionUser } from "./account-menu";
import { BottomNav } from "./bottom-nav";
import { Footer } from "./footer";
import { AppBar, PublicBar, useOverHero } from "./Navbar";
import { navForRole, publicTabs } from "./nav-config";
import { Sidebar } from "./sidebar";
import { useUnread } from "./use-unread";

/** Public pages that keep the marketing layout even when signed in. */
const MARKETING = ["/", "/login", "/developers", "/hiring-teams", "/how-it-works", "/privacy", "/terms"];

export function AppLayout({ children, user }: { children: React.ReactNode; user: SessionUser | null }) {
  const pathname = usePathname();
  const unread = useUnread(!!user);
  const overHero = useOverHero(pathname === "/");

  if (!user || MARKETING.includes(pathname)) {
    return (
      <>
        <PublicBar user={user} />
        {/* The landing hero runs under the bar; every other page starts below it. */}
        <main className={pathname === "/" ? undefined : "min-h-dvh pt-[calc(76px+env(safe-area-inset-top,0px))]"}>{children}</main>
        {pathname !== "/login" && <Footer />}
        <BottomNav tabs={user ? navForRole(user.role).tabs : publicTabs} unread={unread} dark={overHero} />
      </>
    );
  }

  return (
    <div className="flex min-h-dvh">
      <Sidebar role={user.role} unread={unread} />
      <div className="flex min-w-0 flex-1 flex-col">
        <AppBar user={user} />
        <main className="flex-1 pb-[var(--tabbar)]">{children}</main>
      </div>
      <BottomNav tabs={navForRole(user.role).tabs} unread={unread} />
    </div>
  );
}
