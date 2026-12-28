"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CopyPlus, Eye, Lock, MoreHorizontal, RotateCcw, Send, Upload, Users, type LucideIcon } from "lucide-react";
import type { JobStatus } from "@prisma/client";
import { updateJobStatus, updateJobWorkflow } from "@/actions/hr-actions";
import { duplicateJob } from "@/actions/job-extra-actions";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { IconTile, type Tone } from "@/components/ui/stat-tile";

type Item = { icon: LucideIcon; tone: Tone; label: string; means: string } & ({ href: string } | { run: () => void });

/** Everything else you can do with a posting, spelled out, behind one button on its card. */
export function JobQuickActions({ job, canEdit, isAdmin, ended }: { job: { id: string; slug: string; title: string; status: JobStatus }; canEdit: boolean; isAdmin: boolean; /** Its end date has passed, so it needs a new one before it can reopen. */ ended: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  const change = (action: (f: FormData) => Promise<{ error?: string; success?: boolean }>, values: Record<string, string>, message: string) => () =>
    startTransition(async () => {
      const form = new FormData();
      form.set("jobId", job.id);
      for (const [k, v] of Object.entries(values)) form.set(k, v);
      const res = await action(form);
      if (res?.error) return void toast.error(res.error);
      toast.success(message);
      setOpen(false);
      router.refresh();
    });
  const duplicate = () =>
    startTransition(async () => {
      const res = await duplicateJob(job.id);
      if ("error" in res) return void toast.error(res.error);
      toast.success("Copied into a new draft. Change what's different, then save.");
      router.push(`/hr/jobs/${res.id}/edit`);
    });

  const { status } = job;
  const items: Item[] = [
    { icon: Eye, tone: "blue", label: "See the posting", means: status === "live" ? "As candidates see it" : "How it will look to candidates", href: `/jobs/${job.slug}` },
    { icon: CopyPlus, tone: "violet", label: "Duplicate", means: "Start a new draft from this one", run: duplicate },
  ];
  if (canEdit) {
    items.push({ icon: Users, tone: "sun", label: "Managers", means: "Choose who helps with applicants", href: `/hr/jobs/${job.id}#managers` });
    if (isAdmin && (status === "draft" || status === "review") && !ended) items.push({ icon: Upload, tone: "mint", label: "Publish", means: "Put it on the job board now", run: change(updateJobWorkflow, { status: "live" }, "Published. It's on the job board now.") });
    if (!isAdmin && status === "draft") items.push({ icon: Send, tone: "mint", label: "Send for review", means: "An admin checks it, then publishes it", run: change(updateJobWorkflow, { status: "review" }, "Sent to an admin for review.") });
    if (status === "live") items.push({ icon: Lock, tone: "coral", label: "Close role", means: "Stop applications and keep the people", run: change(updateJobStatus, { isActive: "false" }, "Closed. It's off the job board.") });
    if (status === "closed" && !ended) items.push({ icon: RotateCcw, tone: "mint", label: "Reopen", means: isAdmin ? "Put it back on the job board" : "An admin checks it first", run: change(updateJobStatus, { isActive: "true" }, isAdmin ? "Reopened. It's back on the job board." : "Sent to an admin for review.") });
  }

  const row = "row-link flex w-full items-center gap-3.5 rounded-2xl p-2 text-left disabled:opacity-50";
  return (
    <Dialog open={open} onOpenChange={(o) => !pending && setOpen(o)}>
      <DialogTrigger className="icon-btn ml-auto" aria-label={`More for ${job.title}`}><MoreHorizontal className="h-5 w-5" /></DialogTrigger>
      <DialogContent className="gap-4 sm:max-w-[25rem]">
        <div className="pr-10">
          <DialogTitle>{job.title}</DialogTitle>
          <DialogDescription className="sr-only">Things you can do with this role</DialogDescription>
        </div>
        <ul className="-mx-2" aria-busy={pending}>
          {items.map((item) => {
            const body = (
              <>
                <IconTile icon={item.icon} tone={item.tone} />
                <span className="min-w-0"><span className="block font-semibold">{item.label}</span><span className="block text-sm text-[var(--muted)]">{item.means}</span></span>
              </>
            );
            return <li key={item.label}>{"href" in item ? <Link href={item.href} className={row}>{body}</Link> : <button type="button" className={row} disabled={pending} onClick={item.run}>{body}</button>}</li>;
          })}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
