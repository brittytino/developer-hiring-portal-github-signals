"use client";

import Link from "next/link";
import { useState } from "react";
import { signOut } from "next-auth/react";
import { ChevronRight, LogOut } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ThemeButton } from "@/components/navbar/theme-button";
import { cn } from "@/lib/utils";
import { navForRole, roleLabel } from "./nav-config";

export type SessionUser = { id: string; name?: string | null; email?: string | null; image?: string | null; role?: string | null; slug?: string | null };

/** Everything that isn't a daily destination: opened from the avatar. */
export function AccountMenu({ user }: { user: SessionUser }) {
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const nav = navForRole(user.role);
  const inTabs = new Set(nav.tabs.map((t) => t.href));
  // On phones the sheet also has to carry sidebar links that didn't fit in the bottom bar.
  const extra = [...nav.main, ...(nav.extra?.links ?? [])].filter((l) => !inTabs.has(l.href));

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger aria-label="Account" className="shrink-0 rounded-full p-0.5 transition-opacity hover:opacity-80">
        <Avatar src={user.image} name={user.name} size={34} />
      </DialogTrigger>
      <DialogContent className="sm:max-w-[24rem]">
        <div className="flex items-center gap-3 pr-10">
          <Avatar src={user.image} name={user.name} size={48} />
          <div className="min-w-0">
            <DialogTitle className="truncate text-lg">{user.name ?? "Your account"}</DialogTitle>
            <DialogDescription className="truncate text-sm">{user.email ?? roleLabel(user.role)}</DialogDescription>
          </div>
        </div>
        {extra.length > 0 && (
          <ul className="grid grid-cols-3 gap-2 lg:hidden">
            {extra.map(({ href, label, icon: Icon }, i) => (
              <li key={href}>
                <Link href={href} onClick={() => setOpen(false)} className={cn("flex h-[86px] flex-col justify-between rounded-2xl p-3 text-sm font-semibold leading-tight", ["tone-blue", "tone-mint", "tone-violet", "tone-sun", "tone-coral"][i % 5])}>
                  <Icon className="h-5 w-5" strokeWidth={2.2} />{label}
                </Link>
              </li>
            ))}
          </ul>
        )}
        <ul className="-mx-2">
          {nav.account.map((l) => (
            <SheetLink key={l.href} {...l} onClick={() => setOpen(false)} />
          ))}
        </ul>
        <div className="flex items-center justify-between border-t border-[var(--border)] pt-4">
          <span className="font-medium">Appearance</span>
          <ThemeButton withLabel />
        </div>
        <button
          type="button"
          className="btn btn-ghost w-full"
          disabled={leaving}
          onClick={() => {
            setLeaving(true);
            signOut({ callbackUrl: "/login" });
          }}
        >
          <LogOut className="h-4 w-4" />
          {leaving ? "Signing out" : "Sign out"}
        </button>
      </DialogContent>
    </Dialog>
  );
}

function SheetLink({ href, label, icon: Icon, onClick }: ReturnType<typeof navForRole>["main"][number] & { onClick: () => void }) {
  return (
    <li>
      <Link href={href} onClick={onClick} className="row-link flex h-[50px] items-center gap-3 rounded-xl px-2 font-medium">
        <Icon className="h-5 w-5 text-[var(--muted)]" strokeWidth={1.8} />
        <span className="flex-1">{label}</span>
        <ChevronRight className="h-4 w-4 text-[var(--muted-2)]" />
      </Link>
    </li>
  );
}
