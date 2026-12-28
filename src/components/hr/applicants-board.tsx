"use client";

import { useOptimistic, useState, useTransition, type DragEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeftRight } from "lucide-react";
import type { ApplicationStatus } from "@prisma/client";
import { updateApplicationStatus } from "@/actions/hr-actions";
import { ASSIGN_REFUSED, AssignTaskDialog, ReviewTaskDialog, StageDialog, canAssignTask, taskSummary, type ApplicationTaskView, type TaskTemplate } from "@/components/application-status-changer";
import { RatingValue } from "@/components/hr/rating";
import { STAGE_TONE } from "@/components/hr/stage-tone";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Ring } from "@/components/ui/charts";
import type { AssessmentView } from "@/lib/assessments";
import { PIPELINE, STAGE_LABEL, canTransition, nextAction } from "@/lib/pipeline";
import { matchLabel } from "@/lib/scoring";
import { cn } from "@/lib/utils";

export type BoardCard = {
  id: string;
  status: ApplicationStatus;
  name: string | null;
  image: string | null;
  slug: string | null;
  role: string | null;
  match: number;
  rating: number | null;
  /** "3 days here", worked out on the server. */
  since: string;
  offerResponse: string | null;
  task: ApplicationTaskView | null;
};
type Column = { stage: ApplicationStatus; count: number; href: string };
type Open = { card: BoardCard; kind: "stage" | "assign" | "review"; to: ApplicationStatus | null };

/** Moves that need no second look. Anything else is confirmed first, because every move is emailed. */
const DIRECT: ApplicationStatus[] = ["reviewing", "interview"];

type Verdict = { kind: "move" | "confirm" | "assign" | "review" } | { kind: "refuse"; reason: string };

/** What dropping a card on a column does. Same rules as the server. */
function verdict(card: BoardCard, to: ApplicationStatus): Verdict {
  if (to === "assessment") return canAssignTask(card.status, card.task) ? { kind: "assign" } : { kind: "refuse", reason: ASSIGN_REFUSED };
  const check = canTransition(card.status, to, card.task);
  if (!check.allowed) {
    // Passing a submitted task is what moves someone to Interview.
    if (to === "interview" && card.status === "assessment" && card.task?.submittedAt && card.task.reviewStatus === "pending") return { kind: "review" };
    return { kind: "refuse", reason: check.reason };
  }
  return DIRECT.includes(to) && PIPELINE.indexOf(to) > PIPELINE.indexOf(card.status) ? { kind: "move" } : { kind: "confirm" };
}

/** Applicants in one column per stage. Drag a card, or use its Move button on touch and keyboard. */
export function ApplicantsBoard({ jobId, cards, columns, taskTemplate, assessments }: {
  jobId: string;
  cards: BoardCard[];
  columns: Column[];
  taskTemplate: TaskTemplate | null;
  assessments: AssessmentView[];
}) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [shown, moveCard] = useOptimistic(cards, (all, m: { id: string; to: ApplicationStatus }) => all.map((c) => (c.id === m.id ? { ...c, status: m.to } : c)));
  const [dragging, setDragging] = useState<BoardCard | null>(null);
  const [over, setOver] = useState<ApplicationStatus | null>(null);
  const [open, setOpen] = useState<Open | null>(null);
  // Keeps the last dialog's content while it closes.
  const [last, setLast] = useState<Open | null>(null);
  const show = (next: Open) => { setLast(next); setOpen(next); };
  const close = () => setOpen(null);
  const name = (c: BoardCard) => c.name ?? "This applicant";

  const drop = (to: ApplicationStatus) => {
    const card = dragging;
    setDragging(null);
    setOver(null);
    if (!card || card.status === to) return;
    const v = verdict(card, to);
    if (v.kind === "refuse") return void toast.error(`${name(card)} can't move to ${STAGE_LABEL[to]}`, { description: v.reason, duration: 7000 });
    if (v.kind === "assign" || v.kind === "review") return show({ card, kind: v.kind, to });
    if (v.kind === "confirm") return show({ card, kind: "stage", to });
    startTransition(async () => {
      moveCard({ id: card.id, to });
      const form = new FormData();
      form.set("applicationId", card.id);
      form.set("jobId", jobId);
      form.set("status", to);
      const res = await updateApplicationStatus(form);
      if ("error" in res) toast.error(res.error);
      else toast.success(`${name(card)} moved to ${STAGE_LABEL[to]}. They've been told.`);
      startTransition(() => router.refresh());
    });
  };

  const active = open ?? last;
  // The dialogs read the card as it is now, not as it was when they opened.
  const card = active && (cards.find((c) => c.id === active.card.id) ?? active.card);

  return (
    <>
      <p className="mb-3 text-sm text-[var(--muted)]"><span className="pointer-coarse:hidden">Drag someone to another stage, or use Move. </span>Candidates are emailed at every move.</p>
      <div className="scroller -mx-4 snap-x snap-mandatory scroll-px-4 items-stretch gap-3 px-4 pb-4 lg:mx-0 lg:snap-none lg:px-0">
        {columns.map(({ stage, count, href }) => {
          const list = shown.filter((c) => c.status === stage);
          const v = dragging && dragging.status !== stage ? verdict(dragging, stage) : null;
          const moved = list.length - cards.filter((c) => c.status === stage).length;
          const total = count + moved, hidden = total - list.length;
          return (
            <section
              key={stage} aria-label={`${STAGE_LABEL[stage]}, ${total}`} data-stage={stage}
              onDragOver={(e) => { if (!dragging) return; e.preventDefault(); e.dataTransfer.dropEffect = "move"; if (over !== stage) setOver(stage); }}
              onDragEnter={(e) => dragging && e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); drop(stage); }}
              className={cn(
                "flex w-[min(82vw,300px)] snap-start flex-col rounded-[22px] bg-[var(--surface-2)] p-2.5 transition-[box-shadow,opacity] lg:flex-1",
                // Empty stages give their room to the ones with people in them.
                list.length ? "lg:min-w-[236px]" : "lg:min-w-[138px]",
                v?.kind === "refuse" && "opacity-50",
                v && v.kind !== "refuse" && "shadow-[inset_0_0_0_2px_var(--border-2)]",
                v && v.kind !== "refuse" && over === stage && "shadow-[inset_0_0_0_3px_var(--blue)]",
              )}
            >
              <h2 className={cn("flex items-center justify-between gap-2 rounded-[14px] px-3.5 py-2.5 text-[0.9375rem] font-bold", STAGE_TONE[stage])}>{STAGE_LABEL[stage]}<span className="tabular">{total}</span></h2>
              <ul className="mt-2.5 flex min-h-32 flex-1 flex-col gap-2.5">
                {list.map((c) => (
                  <Card
                    key={c.id} card={c} lifted={dragging?.id === c.id}
                    onDragStart={(e) => { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", c.name ?? c.id); setDragging(c); }}
                    onDragEnd={() => { setDragging(null); setOver(null); }}
                    onOpen={(kind) => show({ card: c, kind, to: null })}
                    onNext={(to) => show({ card: c, kind: "stage", to })}
                  />
                ))}
                {list.length === 0 && <li className="grid flex-1 place-items-center rounded-2xl border-2 border-dashed border-[var(--border)] p-4 text-center text-sm text-[var(--muted)]">No one here</li>}
              </ul>
              {hidden > 0 && <Link href={href} className="btn btn-plain btn-sm mt-2.5 w-full">See all {total}</Link>}
            </section>
          );
        })}
      </div>

      {card && active && (
        <>
          <StageDialog
            open={open?.kind === "stage"} onOpenChange={(o) => !o && close()}
            target={active.to} setTarget={(to) => show({ card, kind: "stage", to })}
            applicationId={card.id} jobId={jobId} status={card.status} task={card.task} canAssign={canAssignTask(card.status, card.task)}
            candidateName={card.name} onAssign={() => show({ card, kind: "assign", to: null })} onDone={() => router.refresh()}
          />
          <AssignTaskDialog
            open={open?.kind === "assign"} onOpenChange={(o) => !o && close()} applicationId={card.id} candidateName={card.name}
            existing={card.status === "assessment" && card.task && !card.task.submittedAt ? card.task : null}
            template={taskTemplate} assessments={assessments} onDone={() => router.refresh()}
          />
          {card.task && (
            <ReviewTaskDialog
              key={card.id} open={open?.kind === "review"} onOpenChange={(o) => !o && close()}
              applicationId={card.id} candidateName={card.name} task={card.task} onDone={() => router.refresh()}
            />
          )}
        </>
      )}
    </>
  );
}

function Card({ card: c, lifted, onDragStart, onDragEnd, onOpen, onNext }: {
  card: BoardCard;
  lifted: boolean;
  onDragStart: (e: DragEvent) => void;
  onDragEnd: () => void;
  onOpen: (kind: "stage" | "assign" | "review") => void;
  onNext: (to: ApplicationStatus) => void;
}) {
  const next = nextAction(c.status, c.task);
  const person = c.name ?? "Unnamed";
  return (
    <li
      draggable onDragStart={onDragStart} onDragEnd={onDragEnd} data-card={c.id}
      className={cn("rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5 transition-opacity pointer-fine:cursor-grab pointer-fine:active:cursor-grabbing", lifted && "opacity-40")}
    >
      <div className="flex items-start gap-2.5">
        <Avatar src={c.image} name={c.name} size={38} />
        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-2 font-bold leading-snug [overflow-wrap:anywhere]">{c.slug ? <Link href={`/hr/candidates/${c.slug}#application-${c.id}`} draggable={false} className="hover:underline">{person}</Link> : person}</h3>
          <p className="truncate text-sm text-[var(--muted)]">{c.role ?? "Developer"}</p>
        </div>
        <Ring value={c.match} size={42} stroke={5} label={`${matchLabel(c.match)}, ${c.match}%`}><span className="tabular text-[0.8125rem] font-bold">{c.match}</span></Ring>
      </div>
      {c.task && c.status === "assessment" && <button type="button" className="link mt-2 block text-left text-sm" onClick={() => onOpen("review")}>{taskSummary(c.task)}</button>}
      {c.status === "offer" && <p className="mt-2 text-sm font-semibold">{c.offerResponse === "accepted" ? "Accepted the offer" : c.offerResponse === "declined" ? "Declined the offer" : "Waiting for their answer"}</p>}
      <p className="mt-2 flex items-center justify-between gap-2 text-sm text-[var(--muted)]"><span>{c.since}</span>{c.rating !== null && <RatingValue value={c.rating} className="text-[var(--text)]" />}</p>
      <div className="mt-3 flex gap-2">
        {next && <Button size="sm" className="min-w-0 flex-1 px-2" onClick={() => (next.kind === "status" ? onNext(next.to) : onOpen(next.kind))}>{next.label}</Button>}
        <Button size="sm" variant="ghost" className={next ? "px-3" : "flex-1"} aria-label={`Move ${person}`} onClick={() => onOpen("stage")}><ArrowLeftRight className="h-4 w-4" />{!next && "Move"}</Button>
      </div>
    </li>
  );
}
