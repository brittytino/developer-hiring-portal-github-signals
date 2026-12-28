"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { ApplicationStatus } from "@prisma/client";
import { bulkStartReview } from "@/actions/hr-actions";
import { ApplicationStatusChanger, AssignTaskDialog, reportBulk, type ApplicationTaskView, type TaskTemplate } from "@/components/application-status-changer";
import { MatchSkills } from "@/components/hr/match-skills";
import { RatingValue } from "@/components/hr/rating";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Ring } from "@/components/ui/charts";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import type { AssessmentView } from "@/lib/assessments";
import { STAGE_LABEL } from "@/lib/pipeline";
import { matchLabel, type JobMatch } from "@/lib/scoring";
import { cn, statusColor, timeAgo } from "@/lib/utils";

type Applicant = {
  id: string;
  status: ApplicationStatus;
  createdAt: Date;
  match: JobMatch;
  name: string | null;
  email: string | null;
  image: string | null;
  slug: string | null;
  location: string | null;
  rating: number | null;
  task: ApplicationTaskView | null;
};
type Selectable = { id: string; status: ApplicationStatus; submitted: boolean };

/** The server handles at most this many at once. */
const MAX_BULK = 200;
const MAX_COMPARE = 4;
const people = (n: number) => `${n} applicant${n === 1 ? "" : "s"}`;

export function ApplicantsList({
  jobId, applicants, selectable, exportHref, taskTemplate, assessments,
}: {
  jobId: string;
  /** The page on screen. */
  applicants: Applicant[];
  /** Everyone in this view, across pages, for "select all". */
  selectable: Selectable[];
  exportHref: string;
  taskTemplate: TaskTemplate | null;
  assessments: AssessmentView[];
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [reviewOpen, setReviewOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  // Read from the current list, so anyone who has since left this view drops out.
  const chosen = selectable.filter((a) => selected.has(a.id));
  const toReview = chosen.filter((a) => a.status === "applied");
  const toAssign = chosen.filter((a) => a.status === "applied" || a.status === "reviewing" || (a.status === "assessment" && !a.submitted));
  const all = selectable.slice(0, MAX_BULK);
  const allSelected = chosen.length > 0 && chosen.length === all.length;

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const done = () => {
    setSelected(new Set());
    router.refresh();
  };
  const startReview = () =>
    startTransition(async () => {
      const res = await bulkStartReview({ applicationIds: toReview.map((a) => a.id) });
      if ("error" in res) return void toast.error(res.error);
      reportBulk(res, "Started reviewing", "They've been told.");
      setReviewOpen(false);
      done();
    });

  if (applicants.length === 0) return <EmptyState pose="search" title="No one matches">Try a different search or stage.</EmptyState>;

  return (
    <>
      <div className="mb-3 flex min-h-9 flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <label className="flex items-center gap-3 pl-4 sm:pl-5">
          <input
            type="checkbox" className="h-[18px] w-[18px]" checked={allSelected}
            ref={(el) => { if (el) el.indeterminate = chosen.length > 0 && !allSelected; }}
            onChange={() => setSelected(allSelected ? new Set() : new Set(all.map((a) => a.id)))}
          />
          <span className="text-sm text-[var(--muted)]">
            {chosen.length ? `${chosen.length} selected` : selectable.length > MAX_BULK ? `Select the first ${MAX_BULK} of ${selectable.length}` : `Select all ${selectable.length}`}
          </span>
        </label>
        {/* A plain link: this is a file download, not a page. */}
        {chosen.length === 0 && <a href={exportHref} className="btn btn-plain btn-sm" download>Export as CSV</a>}
      </div>

      {chosen.length > 0 && (
        <div className="panel sticky top-[calc(var(--topbar)+8px)] z-20 mb-3 flex flex-wrap items-center gap-2 p-3">
          <Button size="sm" disabled={toAssign.length === 0} onClick={() => setAssignOpen(true)}>Set a task for {toAssign.length}</Button>
          <Button size="sm" variant="ghost" disabled={toReview.length === 0} onClick={() => setReviewOpen(true)}>Start review for {toReview.length}</Button>
          {chosen.length >= 2 && chosen.length <= MAX_COMPARE
            ? <Link href={`/hr/compare?job=${jobId}&ids=${chosen.map((a) => a.id).join(",")}`} className="btn btn-ghost btn-sm">Compare {chosen.length}</Link>
            : <Button size="sm" variant="ghost" disabled>Compare</Button>}
          <button type="button" className="btn btn-plain btn-sm" onClick={() => setSelected(new Set())}>Clear</button>
          {(chosen.length < 2 || chosen.length > MAX_COMPARE) && <p className="w-full px-1 text-sm text-[var(--muted)]">Select 2 to {MAX_COMPARE} people to compare them side by side.</p>}
          {(toReview.length < chosen.length || toAssign.length < chosen.length) && (
            <p className="w-full px-1 text-sm text-[var(--muted)]">Review starts from Applied. Tasks can be set until the interview.</p>
          )}
        </div>
      )}

      <ul className="rows">
        {applicants.map((a) => (
          <li key={a.id} className={cn("flex gap-3 p-4 sm:gap-4 sm:p-5", selected.has(a.id) && "bg-[var(--surface-2)]")}>
            <input type="checkbox" className="mt-3 h-[18px] w-[18px] shrink-0" aria-label={`Select ${a.name ?? "applicant"}`} checked={selected.has(a.id)} onChange={() => toggle(a.id)} />
            <Avatar src={a.image} name={a.name} size={48} className="max-sm:hidden" />
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-[1.0625rem] font-bold leading-snug">
                    {a.slug ? <Link href={`/hr/candidates/${a.slug}`} className="hover:underline">{a.name ?? "Unnamed"}</Link> : a.name ?? "Unnamed"}
                  </h3>
                  <p className="text-sm text-[var(--muted)] [overflow-wrap:anywhere]">{[a.email, a.location].filter(Boolean).join(", ")}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 text-sm">
                    <span className={cn("font-bold", statusColor(a.status))}>{STAGE_LABEL[a.status]}</span>
                    <span className="text-[var(--muted)]">Applied {timeAgo(a.createdAt).replace(/^(Today|Yesterday)$/, (d) => d.toLowerCase())}</span>
                    {a.rating !== null && <RatingValue value={a.rating} />}
                  </p>
                </div>
                <Ring value={a.match.score} size={64} stroke={7} label={`${matchLabel(a.match.score)}, ${a.match.score}%`}><span className="figure text-xl">{a.match.score}</span></Ring>
              </div>

              <p className="mb-1.5 mt-3">
                <span className="font-semibold">{matchLabel(a.match.score)}.</span>{" "}
                <span className="text-sm text-[var(--muted)]">{[a.match.skillFit !== null && `Skills ${a.match.skillFit}`, `Signal ${a.match.signal}`, a.match.experienceFit !== null && `Level ${a.match.experienceFit}`].filter(Boolean).join(", ")}</span>
              </p>
              <MatchSkills match={a.match} />

              <div className="mt-4">
                <ApplicationStatusChanger
                  applicationId={a.id} jobId={jobId} currentStatus={a.status} task={a.task} candidateName={a.name}
                  taskTemplate={taskTemplate} assessments={assessments}
                />
              </div>
            </div>
          </li>
        ))}
      </ul>

      <Dialog open={reviewOpen} onOpenChange={(o) => !pending && setReviewOpen(o)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Start reviewing {people(toReview.length)}?</DialogTitle>
            <DialogDescription>
              They move from Applied to Reviewing and each gets an email.
              {chosen.length > toReview.length && ` The other ${chosen.length - toReview.length} you selected stay where they are.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setReviewOpen(false)} disabled={pending}>Cancel</Button>
            <Button onClick={startReview} loading={pending}>Start review</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <AssignTaskDialog
        open={assignOpen} onOpenChange={setAssignOpen} applicationIds={toAssign.map((a) => a.id)}
        template={taskTemplate} assessments={assessments} onDone={done}
      />
    </>
  );
}
