import type { LucideIcon } from "lucide-react";
import { CalendarCheck2, CalendarDays, CalendarX2, ClipboardCheck, ClipboardList, FileText, MessagesSquare, PartyPopper, Send, X } from "lucide-react";
import type { ApplicationStatus } from "@prisma/client";
import { STAGE_LABEL } from "@/lib/pipeline";
import { cn, formatDateTime } from "@/lib/utils";
import { STAGE_TONE } from "@/components/hr/stage-tone";

type Event = { id: string; type: string; toStatus: ApplicationStatus | null; createdAt: Date; actor: { id: string; name: string | null } | null };

const STATUS_ICON: Record<ApplicationStatus, LucideIcon> = { applied: Send, reviewing: FileText, assessment: ClipboardList, interview: MessagesSquare, offer: PartyPopper, rejected: X };
const TYPES: Record<string, { text: string; icon: LucideIcon; stage: ApplicationStatus }> = {
  applied: { text: "Applied", icon: Send, stage: "applied" },
  task_assigned: { text: "Task set", icon: ClipboardList, stage: "assessment" },
  task_submitted: { text: "Task submitted", icon: ClipboardCheck, stage: "assessment" },
  interview_proposed: { text: "Interview time proposed", icon: CalendarDays, stage: "interview" },
  interview_confirmed: { text: "Interview confirmed", icon: CalendarCheck2, stage: "interview" },
  interview_declined: { text: "Interview time declined", icon: CalendarX2, stage: "interview" },
  interview_cancelled: { text: "Interview cancelled", icon: CalendarX2, stage: "interview" },
  offer_accepted: { text: "Offer accepted", icon: PartyPopper, stage: "offer" },
  offer_declined: { text: "Offer declined", icon: X, stage: "rejected" },
};

function describe(e: Event) {
  if (TYPES[e.type]) return TYPES[e.type]!;
  const stage = e.toStatus ?? "applied";
  return { text: stage === "rejected" ? "Rejected" : `Moved to ${STAGE_LABEL[stage]}`, icon: STATUS_ICON[stage], stage };
}

/** Everything that happened to an application, oldest first. */
export function ApplicationTimeline({ events, status, viewerId, candidateId }: { events: Event[]; status: ApplicationStatus; viewerId: string; candidateId: string }) {
  // Changes made before the log began have no entry, so say so instead of implying nothing happened.
  const last = events.findLast((e) => e.toStatus)?.toStatus;
  const unrecorded = last !== status;
  return (
    <ol>
      {events.map((e, i) => {
        const { text, icon: Icon, stage } = describe(e);
        const by = e.actor && e.actor.id !== candidateId ? (e.actor.id === viewerId ? "you" : e.actor.name) : null;
        return (
          <li key={e.id} className="relative flex gap-3.5 pb-4 last:pb-0">
            {(i < events.length - 1 || unrecorded) && <span aria-hidden className="absolute bottom-0 left-[17px] top-9 w-[2px] bg-[var(--border-2)]" />}
            <span aria-hidden className={cn("relative grid h-9 w-9 shrink-0 place-items-center rounded-xl", STAGE_TONE[stage])}><Icon className="h-[18px] w-[18px]" strokeWidth={2.2} /></span>
            <p className="min-w-0 leading-snug"><span className="block font-semibold">{text}{by && <span className="font-normal text-[var(--muted)]"> by {by}</span>}</span><time dateTime={e.createdAt.toISOString()} className="text-sm text-[var(--muted)]">{formatDateTime(e.createdAt)} IST</time></p>
          </li>
        );
      })}
      {unrecorded && (
        <li className="flex gap-3.5">
          <span aria-hidden className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-xl", STAGE_TONE[status])}>{(() => { const Icon = STATUS_ICON[status]; return <Icon className="h-[18px] w-[18px]" strokeWidth={2.2} />; })()}</span>
          <p className="min-w-0 leading-snug"><span className="block font-semibold">{STAGE_LABEL[status]}</span><span className="text-sm text-[var(--muted)]">Before dates were recorded</span></p>
        </li>
      )}
    </ol>
  );
}
