"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { JobStatus } from "@prisma/client";
import { deleteJob, updateJobStatus, updateJobWorkflow } from "@/actions/hr-actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { jobStatusLabel } from "@/lib/utils";

const MEANS: Record<JobStatus, string> = {
  draft: "Not on the job board. Only you, admins and the role's managers can see it.",
  review: "Waiting for an admin to check it. It isn't on the job board yet.",
  live: "On the job board and taking applications.",
  closed: "Off the job board. You can still work with the people who applied.",
  expired: "Its end date passed, so it's off the job board. You can still work with the people who applied.",
};

/** Where a role stands, and the one thing that moves it on. */
export function JobStatusPanel({ jobId, status, isAdmin, detail, needsNewDate }: { jobId: string; status: JobStatus; isAdmin: boolean; detail: string; /** The end date has passed. */ needsNewDate: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [deleteOpen, setDeleteOpen] = useState(false);

  const run = (action: (f: FormData) => Promise<{ error?: string; success?: boolean }>, values: Record<string, string>, message: string, after: () => void) =>
    startTransition(async () => {
      const form = new FormData();
      form.set("jobId", jobId);
      for (const [k, v] of Object.entries(values)) form.set(k, v);
      const res = await action(form);
      if (res?.error) return void toast.error(res.error);
      toast.success(message);
      after();
    });
  const refresh = () => router.refresh();

  const ended = status === "closed" || status === "expired";
  return (
    <section className="panel mb-8 p-5">
      <h2 className="section-title">{jobStatusLabel(status)}</h2>
      <p className="mt-1 text-[var(--muted)]">{MEANS[status]}{detail && ` ${detail}.`}</p>
      {ended && needsNewDate && <p className="mt-1">To reopen it, first save a new end date below. A reopen button then appears here.</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        {status === "draft" && !isAdmin && (
          <Button size="sm" loading={pending} onClick={() => run(updateJobWorkflow, { status: "review" }, "Sent to an admin for review.", refresh)}>Submit for review</Button>
        )}
        {isAdmin && (status === "review" || status === "draft") && (
          <Button size="sm" loading={pending} onClick={() => run(updateJobWorkflow, { status: "live" }, "Published. It's on the job board now.", refresh)}>Publish</Button>
        )}
        {status === "live" && (
          <Button size="sm" variant="ghost" loading={pending} onClick={() => run(updateJobStatus, { isActive: "false" }, "Closed. It's off the job board.", refresh)}>Close role</Button>
        )}
        {ended && !needsNewDate && (
          <Button size="sm" loading={pending} onClick={() => run(updateJobStatus, { isActive: "true" }, isAdmin ? "Reopened. It's back on the job board." : "Sent to an admin for review.", refresh)}>
            {isAdmin ? "Reopen role" : "Reopen, send for review"}
          </Button>
        )}
        <Dialog open={deleteOpen} onOpenChange={(o) => !pending && setDeleteOpen(o)}>
          <DialogTrigger className="btn btn-danger btn-sm">Delete</DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete this role?</DialogTitle>
              <DialogDescription>Its applications, tasks and reviews are deleted with it, and this can&apos;t be undone. To stop applications and keep the people, close it instead.</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setDeleteOpen(false)} disabled={pending}>Keep it</Button>
              <Button variant="danger" loading={pending} onClick={() => run(deleteJob, {}, "Role deleted.", () => router.push("/hr/jobs"))}>Delete role</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </section>
  );
}
