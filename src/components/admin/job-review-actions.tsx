"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { updateJobWorkflow } from "@/actions/hr-actions";
import { Button } from "@/components/ui/button";

/** An admin's two answers to a role waiting for review. */
export function JobReviewActions({ jobId, title, canPublish }: { jobId: string; title: string; /** False when its end date has passed, since it would close again at once. */ canPublish: boolean }) {
  const router = useRouter();
  const [choice, setChoice] = useState<"live" | "draft" | null>(null);
  const [pending, startTransition] = useTransition();

  const decide = (status: "live" | "draft") => {
    setChoice(status);
    startTransition(async () => {
      const form = new FormData();
      form.set("jobId", jobId);
      form.set("status", status);
      const res = await updateJobWorkflow(form);
      if (res?.error) return void toast.error(res.error);
      toast.success(status === "live" ? `${title} is on the job board now.` : `${title} is back with its owner as a draft.`);
      router.refresh();
    });
  };
  return (
    <>
      <Button size="sm" disabled={pending || !canPublish} loading={pending && choice === "live"} onClick={() => decide("live")}>Publish</Button>
      <Button size="sm" variant="ghost" disabled={pending} loading={pending && choice === "draft"} onClick={() => decide("draft")}>Return as draft</Button>
    </>
  );
}
