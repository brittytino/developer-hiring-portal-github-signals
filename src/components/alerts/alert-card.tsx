"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { BellOff, BellRing, Pencil, Trash2 } from "lucide-react";
import { deleteJobAlert, setJobAlertActive } from "@/actions/alert-actions";
import { openAlertDialog } from "@/components/alerts/alert-dialog";
import { boardLink, type AlertRules } from "@/components/alerts/rules";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { IconTile } from "@/components/ui/stat-tile";
import { cn, difficultyLabel, workTypeLabel } from "@/lib/utils";

type Role = { id: string; slug: string; title: string; company: string; logoUrl: string | null };
const FAILED = "That didn't go through. Check your connection and try again.";

/** One alert: its rules in words, and the open roles that meet them today. */
export function AlertCard({ alert, count, roles }: { alert: AlertRules & { id: string; isActive: boolean }; count: number; roles: Role[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const board = boardLink(alert);
  const rules = [
    alert.query && `Mentions "${alert.query}"`, alert.difficulty && difficultyLabel(alert.difficulty), alert.workType && workTypeLabel(alert.workType), alert.remoteOnly && "Remote",
  ].filter((r): r is string => !!r);

  const run = (action: () => Promise<{ ok: true } | { error: string }>, done: string) => start(async () => {
    try {
      const result = await action();
      if ("error" in result) return void toast.error(result.error);
      setConfirming(false);
      toast.success(done);
      router.refresh();
    } catch {
      toast.error(FAILED);
    }
  });

  return (
    <li className="panel flex min-w-0 flex-col p-5">
      <div className="flex items-start gap-3.5">
        <IconTile icon={alert.isActive ? BellRing : BellOff} tone="sun" className={alert.isActive ? undefined : "bg-[var(--surface-2)] text-[var(--muted)]"} />
        <div className="min-w-0 flex-1">
          <h2 className="break-words text-[1.125rem] font-bold leading-snug tracking-tight">{alert.name}</h2>
          <p className="text-sm text-[var(--muted)]">{alert.isActive ? "On" : "Paused. You won't be notified"}</p>
        </div>
        <button type="button" className="icon-btn -mr-1.5 -mt-1" onClick={() => openAlertDialog({ edit: alert.id })} aria-label={`Edit ${alert.name}`}><Pencil className="h-[18px] w-[18px]" /></button>
      </div>

      <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Rules">
        {alert.skills.map((s) => <li key={s} className="tag tone-blue">{s}</li>)}
        {rules.map((r) => <li key={r} className="tag max-w-full [overflow-wrap:anywhere]">{r}</li>)}
      </ul>

      <div className={cn("mt-4 rounded-[18px] p-2", count ? "tone-mint" : "bg-[var(--surface-2)]")}>
        <div className="flex items-baseline justify-between gap-3 px-2.5 pb-1 pt-1.5">
          <p className="font-bold text-[var(--text)]">{count ? `${count} open ${count === 1 ? "role matches" : "roles match"} now` : "Nothing open matches yet"}</p>
          {count > roles.length && board && <Link href={board} className="shrink-0 text-sm font-semibold hover:underline">See all</Link>}
        </div>
        {roles.map((r) => (
          <Link key={r.id} href={`/jobs/${r.slug}`} className="flex items-center gap-3 rounded-xl p-2.5 text-[var(--text)] hover:bg-[var(--surface)]">
            <Avatar square src={r.logoUrl} name={r.company} size={36} />
            <span className="min-w-0"><span className="block truncate font-semibold leading-snug">{r.title}</span><span className="block truncate text-sm text-[var(--text-2)]">{r.company}</span></span>
          </Link>
        ))}
      </div>

      <div className="mt-auto flex items-center justify-between gap-2 pt-4">
        <Button variant="ghost" size="sm" loading={pending && !confirming} onClick={() => run(() => setJobAlertActive(alert.id, !alert.isActive), alert.isActive ? "Alert paused" : "Alert turned on")}>
          {alert.isActive ? "Pause" : "Turn on"}
        </Button>
        <Dialog open={confirming} onOpenChange={(o) => !pending && setConfirming(o)}>
          <DialogTrigger className="btn btn-plain btn-sm"><Trash2 className="h-4 w-4" />Delete</DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="break-words">Delete {alert.name}?</DialogTitle>
              <DialogDescription>You&apos;ll stop hearing about these roles. To keep the rules for later, pause it instead.</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose className="btn btn-ghost" disabled={pending}>Keep it</DialogClose>
              <Button variant="danger" loading={pending} onClick={() => run(() => deleteJobAlert(alert.id), "Alert deleted")}>Delete alert</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </li>
  );
}
