"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { proposeInterview } from "@/actions/conversation-actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { formatDateTime } from "@/lib/utils";

export type InterviewCandidate = { id: string; name: string; image: string | null; role: string; booked: boolean };

/** Suggest a time to someone at the interview stage. `initial` opens the dialog for that application. */
export function ScheduleInterview({ candidates, initial }: { candidates: InterviewCandidate[]; initial?: string }) {
  const [open, setOpen] = useState(!!initial);
  const [who, setWho] = useState(initial ?? candidates.find((c) => !c.booked)?.id ?? candidates[0]?.id ?? "");
  const [when, setWhen] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const at = when ? new Date(when) : null;

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setError("");
    start(async () => {
      const res = await proposeInterview({
        applicationId: who, title: String(f.get("title")), durationMinutes: Number(f.get("duration")), location: String(f.get("location") ?? ""), note: String(f.get("note") ?? ""),
        startsAt: at && !Number.isNaN(at.getTime()) ? at.toISOString() : "",
      }).catch(() => ({ error: "That didn't go through. Try again." }));
      if ("error" in res) return setError(res.error);
      toast.success(`Sent to ${candidates.find((c) => c.id === who)?.name ?? "the candidate"}.`);
      setOpen(false);
      setWhen("");
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className="btn btn-scene">Suggest a time</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Suggest an interview</DialogTitle>
          <DialogDescription>The candidate gets a notification and confirms or declines.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label htmlFor="iv-who" className="label">Candidate</label>
            <select id="iv-who" value={who} onChange={(e) => setWho(e.target.value)} className="field">
              {candidates.map((c) => <option key={c.id} value={c.id}>{c.name}: {c.role}{c.booked ? " (has a time)" : ""}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="iv-title" className="label">Title</label>
            <input id="iv-title" name="title" defaultValue="Technical interview" required minLength={3} maxLength={120} className="field" />
          </div>
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <div className="min-w-0">
              <label htmlFor="iv-when" className="label">Date and time</label>
              <input id="iv-when" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} required className="field" />
              {at && !Number.isNaN(at.getTime()) && <p className="hint">They will see {formatDateTime(at)} IST.</p>}
            </div>
            <div className="min-w-0">
              <label htmlFor="iv-len" className="label">Length</label>
              <select id="iv-len" name="duration" defaultValue="45" className="field">
                {[15, 30, 45, 60, 90, 120].map((m) => <option key={m} value={m}>{m < 60 ? `${m} minutes` : m === 60 ? "1 hour" : `${m / 60} hours`}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="iv-where" className="label">Video link or address</label>
            <input id="iv-where" name="location" maxLength={500} placeholder="https://" className="field" />
          </div>
          <div>
            <label htmlFor="iv-note" className="label">Note (optional)</label>
            <textarea id="iv-note" name="note" maxLength={2000} placeholder="Who they'll meet and what to prepare" className="field-area min-h-24" />
          </div>
          {error && <p role="alert" className="form-error">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" loading={pending}>Send</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
