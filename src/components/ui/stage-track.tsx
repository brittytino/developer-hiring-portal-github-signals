import { Check, ClipboardList, FileText, MessagesSquare, PartyPopper, Send, X } from "lucide-react";
import type { ApplicationStatus } from "@prisma/client";
import { cn } from "@/lib/utils";

const STEPS = [
  { key: "applied", label: "Applied", icon: Send }, { key: "reviewing", label: "Review", icon: FileText }, { key: "assessment", label: "Task", icon: ClipboardList },
  { key: "interview", label: "Interview", icon: MessagesSquare }, { key: "offer", label: "Offer", icon: PartyPopper },
] as const;

/** The five stages of an application, with where it is now. `reached` is the furthest stage before it was closed. */
export function StageTrack({ status, reached, className }: { status: ApplicationStatus; reached?: ApplicationStatus | null; className?: string }) {
  const closed = status === "rejected";
  const at = Math.max(0, STEPS.findIndex((s) => s.key === (closed ? reached ?? "applied" : status)));
  return (
    <ol className={cn("flex", className)} aria-label={closed ? "Closed" : `Stage ${at + 1} of 5: ${STEPS[at]!.label}`}>
      {STEPS.map(({ key, label, icon: Icon }, i) => {
        const done = i < at, now = i === at;
        const Shown = now && closed ? X : done ? Check : Icon;
        return (
          <li key={key} aria-current={now ? "step" : undefined} className="relative flex min-w-0 flex-1 flex-col items-center gap-1.5">
            {i > 0 && <span aria-hidden className={cn("absolute right-1/2 top-[17px] h-[3px] w-full", i <= at ? (closed ? "bg-[var(--border-2)]" : "bg-[var(--blue)]") : "bg-[var(--surface-3)]")} />}
            <span className={cn("relative z-[1] grid h-9 w-9 place-items-center rounded-full border-[3px] border-[var(--surface)]",
              closed ? (now ? "tone-coral" : "bg-[var(--surface-3)] text-[var(--muted)]") : done ? "bg-[var(--blue)] text-[var(--on-blue)]" : now ? (key === "offer" ? "bg-[var(--sun)] text-[#14163A]" : "bg-[var(--blue)] text-[var(--on-blue)]") : "bg-[var(--surface-3)] text-[var(--muted)]")}>
              <Shown className="h-[17px] w-[17px]" strokeWidth={2.4} />
            </span>
            <span className={cn("max-w-full truncate text-xs sm:text-[0.8125rem]", now ? "font-bold" : "text-[var(--muted)]")}>{now && closed ? "Closed" : label}</span>
          </li>
        );
      })}
    </ol>
  );
}
