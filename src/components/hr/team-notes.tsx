"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Lock, Star, Trash2 } from "lucide-react";
import { addApplicationNote, deleteApplicationNote } from "@/actions/conversation-actions";
import { RatingStars, RatingValue } from "@/components/hr/rating";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export type TeamNote = { id: string; body: string; rating: number | null; when: string; mine: boolean; author: string; image: string | null };

const RATING_WORDS = ["", "Not a fit", "Unsure", "Good", "Strong", "Hire them"];

/** Notes and ratings only the hiring team can read. */
export function TeamNotes({ applicationId, notes, average }: { applicationId: string; notes: TeamNote[]; average: number | null }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [body, setBody] = useState("");
  const [rating, setRating] = useState(0);
  const [error, setError] = useState("");
  const [removing, setRemoving] = useState<string | null>(null);

  const add = () =>
    startTransition(async () => {
      setError("");
      const res = await addApplicationNote({ applicationId, body, rating: rating || undefined });
      if ("error" in res) return setError(res.error);
      setBody("");
      setRating(0);
      toast.success("Note added. Only your team can see it.");
      router.refresh();
    });
  const remove = () =>
    startTransition(async () => {
      const res = await deleteApplicationNote(removing!);
      setRemoving(null);
      if ("error" in res) return void toast.error(res.error);
      toast.success("Note deleted.");
      router.refresh();
    });

  return (
    <section aria-label="Team notes" className="rounded-2xl bg-[var(--surface-2)] p-4 sm:p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h4 className="font-bold">Team notes</h4>
        {average !== null && <RatingValue value={average} />}
      </div>
      <p className="mt-0.5 flex items-center gap-1.5 text-sm text-[var(--muted)]"><Lock className="h-3.5 w-3.5 shrink-0" /> Private. The candidate never sees these.</p>

      {notes.length > 0 && (
        <ul className="mt-4 space-y-4">
          {notes.map((n) => (
            <li key={n.id} className="flex gap-3">
              <Avatar src={n.image} name={n.author} size={34} />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-x-2 text-sm"><span className="font-semibold">{n.author}</span><span className="text-[var(--muted)]">{n.when}</span>{n.rating && <RatingStars value={n.rating} />}</p>
                <p className="whitespace-pre-wrap text-[var(--text-2)] [overflow-wrap:anywhere]">{n.body}</p>
              </div>
              {n.mine && <button type="button" className="icon-btn -mr-2 -mt-2 shrink-0" aria-label="Delete your note" onClick={() => setRemoving(n.id)}><Trash2 className="h-[18px] w-[18px]" /></button>}
            </li>
          ))}
        </ul>
      )}

      <form className="mt-4 space-y-3" onSubmit={(e) => { e.preventDefault(); add(); }}>
        <textarea
          className="field-area min-h-[5rem]" aria-label="Add a note for your team" placeholder="What should your team know?"
          required maxLength={4000} value={body} onChange={(e) => setBody(e.target.value)}
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <fieldset className="flex items-center">
            <legend className="sr-only">Rating (optional)</legend>
            {[1, 2, 3, 4, 5].map((n) => (
              <label key={n} className="cursor-pointer rounded-lg p-1 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[var(--blue)]">
                {/* Clicking the chosen rating again clears it. */}
                <input type="radio" name={`rating-${applicationId}`} className="sr-only" checked={rating === n} onChange={() => setRating(n)} onClick={() => rating === n && setRating(0)} aria-label={`${n} of 5, ${RATING_WORDS[n]}`} />
                <Star className={cn("h-6 w-6", n <= rating ? "fill-[var(--sun)] text-[var(--sun)]" : "text-[var(--muted-2)]")} />
              </label>
            ))}
            <span className="ml-1.5 text-sm text-[var(--muted)]">{rating ? RATING_WORDS[rating] : "Rate, if you like"}</span>
          </fieldset>
          <Button type="submit" size="sm" loading={pending && !removing} disabled={!body.trim()}>Add note</Button>
        </div>
        {error && <p role="alert" className="form-error">{error}</p>}
      </form>

      <Dialog open={!!removing} onOpenChange={(o) => !o && !pending && setRemoving(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Delete your note?</DialogTitle><DialogDescription>Its rating goes too. This can&apos;t be undone.</DialogDescription></DialogHeader>
          <DialogFooter>
            <Button variant="ghost" disabled={pending} onClick={() => setRemoving(null)}>Keep it</Button>
            <Button variant="danger" loading={pending} onClick={remove}>Delete note</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
