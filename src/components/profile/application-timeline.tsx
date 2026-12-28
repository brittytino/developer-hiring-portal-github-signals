import { CalendarCheck, CalendarDays, CalendarX, ChevronDown, ClipboardCheck, ClipboardList, FileText, MessagesSquare, PartyPopper, Send, ThumbsDown, Trophy, X, type LucideIcon } from "lucide-react";
import type { ApplicationStatus } from "@prisma/client";
import { IconTile, type Tone } from "@/components/ui/stat-tile";
import { formatDateTime, timeAgo } from "@/lib/utils";

export type TimelineEvent = { id: string; type: string; toStatus: ApplicationStatus | null; createdAt: Date };
type Shown = { icon: LucideIcon; tone: Tone; text: string };

const STATUS: Record<ApplicationStatus, Shown> = {
  applied: { icon: Send, tone: "blue", text: "Moved back to applied" },
  reviewing: { icon: FileText, tone: "blue", text: "The team started reviewing your profile" },
  assessment: { icon: ClipboardList, tone: "sun", text: "Moved to the task stage" },
  interview: { icon: MessagesSquare, tone: "violet", text: "You reached the interview stage" },
  offer: { icon: PartyPopper, tone: "sun", text: "The team made you an offer" },
  rejected: { icon: X, tone: "coral", text: "The team closed your application" },
};
const EVENT: Record<string, Shown> = {
  applied: { icon: Send, tone: "blue", text: "You applied" },
  task_assigned: { icon: ClipboardList, tone: "sun", text: "The team sent you a task" },
  task_submitted: { icon: ClipboardCheck, tone: "mint", text: "You submitted your task" },
  interview_proposed: { icon: CalendarDays, tone: "violet", text: "The team proposed an interview time" },
  interview_confirmed: { icon: CalendarCheck, tone: "mint", text: "You confirmed the interview" },
  interview_declined: { icon: CalendarX, tone: "coral", text: "You turned down the proposed time" },
  interview_cancelled: { icon: CalendarX, tone: "coral", text: "The team cancelled the interview" },
  offer_accepted: { icon: Trophy, tone: "mint", text: "You accepted the offer" },
  offer_declined: { icon: ThumbsDown, tone: "coral", text: "You declined the offer" },
};
const show = (e: TimelineEvent): Shown | null => (e.type === "status" ? (e.toStatus ? STATUS[e.toStatus] : null) : EVENT[e.type] ?? null);

/** What has happened to an application, newest first. The latest is always visible. */
export function ApplicationTimeline({ events }: { events: TimelineEvent[] }) {
  const known = events.flatMap((e) => { const s = show(e); return s ? [{ ...e, ...s }] : []; });
  const latest = known[0];
  if (!latest) return null;
  return (
    <details className="group">
      <summary className="row-link -mx-2 flex list-none items-center gap-3 rounded-2xl p-2 [&::-webkit-details-marker]:hidden">
        <IconTile icon={latest.icon} tone={latest.tone} />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold leading-snug">{latest.text}</span>
          <span className="block text-sm text-[var(--muted)]">{timeAgo(latest.createdAt)}</span>
        </span>
        <span className="flex shrink-0 items-center gap-1 text-sm font-semibold text-[var(--blue)]">
          History <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
        </span>
      </summary>
      <ol className="ml-[21px] mt-2 border-l-2 border-[var(--border)] pl-6">
        {known.map((e) => (
          <li key={e.id} className="py-2">
            <p className="font-medium">{e.text}</p>
            <p className="text-sm text-[var(--muted)]">{formatDateTime(e.createdAt)} IST</p>
          </li>
        ))}
      </ol>
    </details>
  );
}
