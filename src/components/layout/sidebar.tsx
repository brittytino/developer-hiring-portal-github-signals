"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "./logo";
import { activeHref, navForRole, type NavLink } from "./nav-config";

export function Sidebar({ role, unread }: { role?: string | null; unread: number }) {
  const pathname = usePathname();
  const nav = navForRole(role);
  const current = activeHref(pathname, [...nav.main, ...(nav.extra?.links ?? []), ...nav.account]);

  return (
    <aside className="sticky top-0 hidden h-dvh w-[252px] shrink-0 flex-col border-r border-[var(--border)] bg-[var(--surface)] px-3 pb-5 lg:flex">
      <div className="flex h-[var(--topbar)] items-center px-3">
        <Logo />
      </div>
      <nav aria-label="Main" className="mt-4 flex flex-1 flex-col gap-6 overflow-y-auto no-scrollbar">
        <Group links={nav.main} current={current} unread={unread} />
        {nav.extra && <div><p className="mb-1.5 px-3 text-sm font-semibold text-[var(--muted-2)]">{nav.extra.title}</p><Group links={nav.extra.links} current={current} /></div>}
        <div className="mt-auto border-t border-[var(--border)] pt-4"><Group links={nav.account} current={current} /></div>
      </nav>
    </aside>
  );
}

function Group({ links, current, unread = 0 }: { links: NavLink[]; current: string | null; unread?: number }) {
  return (
    <ul className="space-y-0.5">
      {links.map(({ href, label, icon: Icon }) => (
        <li key={href}>
          <Link href={href} data-active={href === current} aria-current={href === current ? "page" : undefined} className="nav-item">
            <Icon className="h-5 w-5 shrink-0" strokeWidth={href === current ? 2.2 : 1.8} />
            {label}
            {href === "/messages" && unread > 0 && <span className="tabular ml-auto min-w-[22px] rounded-full bg-[#3148F2] px-1.5 text-center text-xs font-bold leading-[22px] text-white">{unread > 99 ? "99+" : unread}<span className="sr-only"> unread</span></span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
