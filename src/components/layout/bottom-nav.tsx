"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { activeHref, type NavLink } from "./nav-config";

/** Floating glass tab bar for phones and tablets. The capsule slides to the current tab. */
export function BottomNav({ tabs, dark, unread = 0 }: { tabs: NavLink[]; dark?: boolean; unread?: number }) {
  const pathname = usePathname();
  const current = activeHref(pathname, tabs);
  const index = tabs.findIndex((t) => t.href === current);

  return (
    <nav
      aria-label="Main"
      className={cn(
        "pointer-events-none fixed inset-x-0 bottom-0 z-50 px-3 pb-[calc(10px+env(safe-area-inset-bottom,0px))] text-[var(--text)] lg:hidden",
        dark && "dark"
      )}
    >
      <div className="glass-bar pointer-events-auto relative mx-auto max-w-[27rem] rounded-[26px] p-1.5">
        {index >= 0 && (
          <span
            aria-hidden
            className="absolute inset-y-1.5 left-1.5 rounded-[20px] bg-[var(--glass-active)] transition-transform duration-300 ease-[cubic-bezier(0.3,1.25,0.5,1)]"
            style={{ width: `calc((100% - 12px) / ${tabs.length})`, transform: `translateX(${index * 100}%)` }}
          />
        )}
        <ul className="relative flex">
          {tabs.map(({ href, label, short, icon: Icon }) => {
            const active = href === current;
            return (
              <li key={href} className="min-w-0 flex-1">
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  aria-label={href === "/messages" && unread ? `${label}, ${unread} unread` : label}
                  className={cn(
                    "flex h-[52px] flex-col items-center justify-center gap-[3px] rounded-[20px] transition-[color,transform] duration-150 active:scale-95",
                    active ? "text-[var(--blue-ink)]" : "text-[var(--text-2)]"
                  )}
                >
                  <span className="relative">
                    <Icon className="h-[22px] w-[22px]" strokeWidth={active ? 2.3 : 1.8} />
                    {href === "/messages" && unread > 0 && <span aria-hidden className="tabular absolute -right-2.5 -top-1.5 min-w-[17px] rounded-full bg-[var(--coral-ink)] px-1 text-center text-[0.6875rem] font-bold leading-[17px] text-[var(--surface)]">{unread > 9 ? "9+" : unread}</span>}
                  </span>
                  <span className={cn("max-w-full truncate text-[0.6875rem] leading-none", active ? "font-bold" : "font-medium")}>{short ?? label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
