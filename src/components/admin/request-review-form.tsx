"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { reviewHiringAccessRequest } from "@/actions/hiring-access-actions";
import { Button } from "@/components/ui/button";

export function RequestReviewForm({ requestId, name }: { requestId: string; name: string }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [deciding, setDeciding] = useState<"approved" | "rejected" | null>(null);
  const [pending, startTransition] = useTransition();

  const decide = (decision: "approved" | "rejected") => {
    setDeciding(decision);
    startTransition(async () => {
      setError("");
      const form = new FormData();
      form.set("requestId", requestId);
      form.set("decision", decision);
      form.set("adminNotes", note);
      const res = await reviewHiringAccessRequest(form);
      if ("error" in res) return setError(res.error);
      toast.success(decision === "approved" ? `Approved. ${name} can post roles now.` : "Declined. They can see your note.");
      router.refresh();
    });
  };

  return (
    <div className="border-t border-[var(--border)] pt-5 lg:col-span-2">
      <label className="label" htmlFor={`note-${requestId}`}>Note to them (optional)</label>
      <textarea id={`note-${requestId}`} className="field-area min-h-[5rem]" maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} />
      <p className="hint">They&apos;ll see this next to your decision.</p>
      {error && <p role="alert" className="form-error mt-3">{error}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" onClick={() => decide("approved")} disabled={pending} loading={pending && deciding === "approved"}>Approve</Button>
        <Button size="sm" variant="danger" onClick={() => decide("rejected")} disabled={pending} loading={pending && deciding === "rejected"}>Decline</Button>
      </div>
    </div>
  );
}
