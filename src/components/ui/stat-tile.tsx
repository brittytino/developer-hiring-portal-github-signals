import type { ReactNode } from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type Tone = "blue" | "sun" | "coral" | "mint" | "violet";

/** One number that matters, on a coloured ground. Use two to four in a grid. */
export function StatTile({ icon: Icon, label, value, note, tone = "blue", href }: { icon: LucideIcon; label: string; value: ReactNode; note?: ReactNode; tone?: Tone; href?: string }) {
  const body = (
    <>
      <span className="flex items-center justify-between gap-2">
        <span className="text-[0.9375rem] font-semibold leading-tight">{label}</span>
        <Icon className="h-[22px] w-[22px] shrink-0" strokeWidth={2.2} />
      </span>
      <span className="figure mt-4 block text-[2.25rem] text-[var(--text)] sm:text-[2.625rem]">{value}</span>
      {note && <span className="mt-1.5 block text-sm text-[var(--text-2)]">{note}</span>}
    </>
  );
  const cls = cn("block min-w-0 rounded-[22px] p-4 sm:p-5", `tone-${tone}`);
  return href ? <Link href={href} className={cn(cls, "card-link border border-transparent")}>{body}</Link> : <div className={cls}>{body}</div>;
}

/** Icon on a coloured rounded square. */
export function IconTile({ icon: Icon, tone = "blue", className }: { icon: LucideIcon; tone?: Tone; className?: string }) {
  return <span aria-hidden className={cn("icon-tile", `tone-${tone}`, className)}><Icon strokeWidth={2.1} /></span>;
}
