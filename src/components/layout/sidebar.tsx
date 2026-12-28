"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "./logo";
import { activeHref, navForRole, type NavLink } from "./nav-config";

export function Sidebar({ role }: { role?: string | null }) {
  const pathname = usePathname();
  const nav = navForRole(role);
  const current = activeHref(pathname, [...nav.main, ...nav.account]);

  return (
    <aside className="sticky top-0 hidden h-dvh w-[244px] shrink-0 flex-col border-r border-[var(--border)] px-3 pb-5 lg:flex">
      <div className="flex h-[var(--topbar)] items-center px-3">
        <Logo />
      </div>
      <nav aria-label="Main" className="mt-4 flex flex-1 flex-col justify-between overflow-y-auto no-scrollbar">
        <Group links={nav.main} current={current} />
        <Group links={nav.account} current={current} />
      </nav>
    </aside>
  );
}

function Group({ links, current }: { links: NavLink[]; current: string | null }) {
  return (
    <ul className="space-y-0.5">
      {links.map(({ href, label, icon: Icon }) => (
        <li key={href}>
          <Link href={href} data-active={href === current} aria-current={href === current ? "page" : undefined} className="nav-item">
            <Icon className="h-5 w-5 shrink-0" strokeWidth={href === current ? 2.2 : 1.8} />
            {label}
          </Link>
        </li>
      ))}
    </ul>
  );
}
