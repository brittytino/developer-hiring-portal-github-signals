"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { CalendarPlus, Clock3, MapPin, MessageCircle, Video } from "lucide-react";
import { toast } from "sonner";
import type { InterviewStatus } from "@prisma/client";
import { cancelInterview, respondToInterview } from "@/actions/conversation-actions";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export type InterviewView = {
  id: string; title: string; startsAt: string; durationMinutes: number; location: string | null; note: string | null; status: InterviewStatus; responseNote: string | null; applicationId: string;
  application: { user: { name: string | null; image: string | null; slug: string | null }; job: { title: string; company: string; logoUrl: string | null } };
};

const part = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-IN", { ...o, timeZone: "Asia/Kolkata" });
const MONTH = part({ month: "short" }), DAY = part({ day: "numeric" }), WEEKDAY = part({ weekday: "long" }), TIME = part({ hour: "numeric", minute: "2-digit" });
const isLink = (s: string) => /^https?:\/\//i.test(s);

export function InterviewCard({ interview: i, side, past }: { interview: InterviewView; side: "candidate" | "team"; past?: boolean }) {
  const [asking, setAsking] = useState<"decline" | "cancel" | null>(null);
  const [note, setNote] = useState("");
  const [pending, start] = useTransition();
  const at = new Date(i.startsAt), end = new Date(at.getTime() + i.durationMinutes * 60_000);
  const { user, job } = i.application;
  const name = side === "team" ? user.name ?? "Developer" : job.company;
  const state = i.status === "confirmed" ? "Confirmed" : i.status === "declined" ? "Declined" : i.status === "cancelled" ? "Cancelled" : side === "team" ? "Waiting for an answer" : "Needs your answer";

  const run = (work: () => Promise<{ ok: true } | { error: string }>, done: string) =>
    start(async () => {
      const res = await work().catch(() => ({ error: "That didn't go through. Try again." }));
      if ("error" in res) return void toast.error(res.error);
      toast.success(done);
      setAsking(null);
    });

  return (
    <article className={cn("panel flex h-full gap-4 p-4 sm:gap-5 sm:p-5", (past || i.status === "declined") && "opacity-75")}>
      <time dateTime={i.startsAt} className="h-fit w-[68px] shrink-0 overflow-hidden rounded-2xl border border-[var(--border)] text-center">
        <span className={cn("block py-1 text-sm font-bold", past ? "bg-[var(--surface-3)]" : "bg-[#FF6D5A] text-[#14163A]")}>{MONTH.format(at)}</span>
        <span className="figure block pb-2.5 pt-2 text-[1.875rem]">{DAY.format(at)}</span>
      </time>
      <div className="min-w-0 flex-1">
        <h3 className="text-lg font-bold leading-snug tracking-tight">{i.title}</h3>
        <p className={cn("text-sm font-bold", i.status === "confirmed" ? "text-[var(--success)]" : i.status === "proposed" ? "text-[var(--blue-ink)]" : "text-[var(--muted)]")}>{state}</p>
        <div className="mt-3 flex items-center gap-2.5">
          <Avatar square={side === "candidate"} src={side === "team" ? user.image : job.logoUrl} name={name} size={34} />
          <p className="min-w-0 text-[0.9375rem] leading-snug"><span className="block truncate font-semibold">{name}</span><span className="block truncate text-sm text-[var(--muted)]">{job.title}</span></p>
        </div>
        <ul className="mt-3 space-y-1.5 text-[0.9375rem] text-[var(--text-2)]">
          <li className="flex gap-2"><Clock3 className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[var(--muted-2)]" />{WEEKDAY.format(at)}, {TIME.format(at)} to {TIME.format(end)} IST</li>
          {i.location && (
            <li className="flex min-w-0 gap-2">
              {isLink(i.location) ? <Video className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[var(--muted-2)]" /> : <MapPin className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[var(--muted-2)]" />}
              {isLink(i.location) ? <a href={i.location} target="_blank" rel="noopener noreferrer" className="link min-w-0 truncate">{i.location.replace(/^https?:\/\//, "")}</a> : <span className="[overflow-wrap:anywhere]">{i.location}</span>}
            </li>
          )}
        </ul>
        {i.note && <p className="mt-3 whitespace-pre-wrap rounded-2xl bg-[var(--surface-2)] px-4 py-3 text-[0.9375rem] text-[var(--text-2)] [overflow-wrap:anywhere]">{i.note}</p>}
        {i.responseNote && <p className="tone-coral mt-3 whitespace-pre-wrap rounded-2xl px-4 py-3 text-[0.9375rem] [overflow-wrap:anywhere]"><span className="font-bold">{side === "team" ? `${name}: ` : "You: "}</span>{i.responseNote}</p>}
        {!past && (
          <div className="mt-4 flex flex-wrap gap-2">
            {side === "candidate" && i.status !== "confirmed" && <Button size="sm" loading={pending && !asking} onClick={() => run(() => respondToInterview(i.id, "confirmed"), "Confirmed. The team has been told.")}>Confirm</Button>}
            {i.status !== "declined" && <a href={`/api/interviews/${i.id}/ics`} className="btn btn-ghost btn-sm"><CalendarPlus className="h-4 w-4" />Add to calendar</a>}
            {(side === "team" || i.status !== "proposed") && <Link href={`/messages?a=${i.applicationId}`} className="btn btn-ghost btn-sm"><MessageCircle className="h-4 w-4" />Message</Link>}
            {side === "candidate" && i.status !== "declined" && <Button size="sm" variant="danger" onClick={() => setAsking("decline")}>{i.status === "confirmed" ? "Can't make it" : "Decline"}</Button>}
            {side === "team" && <Button size="sm" variant="danger" onClick={() => setAsking("cancel")}>Cancel interview</Button>}
          </div>
        )}
      </div>
      <Dialog open={!!asking} onOpenChange={(o) => !o && setAsking(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{asking === "cancel" ? "Cancel this interview?" : "Decline this time?"}</DialogTitle>
            <DialogDescription>{asking === "cancel" ? `${name} will be told. You can suggest another time afterwards.` : "This declines the time, not the job. The team can suggest another."}</DialogDescription>
          </DialogHeader>
          {asking === "decline" && (
            <div>
              <label htmlFor={`why-${i.id}`} className="label">When would suit you? (optional)</label>
              <textarea id={`why-${i.id}`} value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} className="field-area min-h-24" placeholder="Any weekday after 6 pm works for me" />
            </div>
          )}
          <DialogFooter>
            <Button variant="ghost" onClick={() => setAsking(null)}>Keep it</Button>
            <Button variant="danger" loading={pending} onClick={() => (asking === "cancel" ? run(() => cancelInterview(i.id), "Interview cancelled.") : run(() => respondToInterview(i.id, "declined", note), "Declined. The team has been told."))}>
              {asking === "cancel" ? "Cancel interview" : "Decline this time"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </article>
  );
}
