"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { MessagesSquare } from "lucide-react";
import { respondToOffer, withdrawApplication } from "@/actions/conversation-actions";
import { Pip } from "@/components/art/pip";
import { Scene } from "@/components/art/scene";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const FAILED = "That didn't go through. Check your connection and try again.";

/** Runs a server action once, with its error kept next to the button that caused it. */
function useAction() {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (action: () => Promise<{ ok: true } | { error: string }>, done: () => void) => {
    setError(null);
    start(async () => {
      try {
        const result = await action();
        if ("error" in result) return setError(result.error);
        done();
      } catch {
        setError(FAILED);
      }
    });
  };
  return { pending, error, setError, run };
}

/** An offer: the moment itself, the answer, and what was answered. */
export function OfferPanel({ applicationId, company, title, answer, answeredOn, canMessage }: {
  applicationId: string; company: string; title: string; answer: string | null; answeredOn: string | null; canMessage: boolean;
}) {
  const messages = canMessage && <Link href={`/messages?a=${applicationId}`} className={answer === "accepted" ? "btn btn-scene" : "btn btn-ghost btn-sm"}><MessagesSquare className="h-4 w-4" />Message the team</Link>;

  if (answer === "declined") {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[var(--surface-2)] p-4">
        <p><span className="block font-semibold">You declined this offer</span><span className="text-sm text-[var(--muted)]">{answeredOn}</span></p>
        {messages}
      </div>
    );
  }
  const accepted = answer === "accepted";
  return (
    <div className="relative isolate overflow-hidden rounded-[22px] text-white">
      <Scene mood={accepted ? "aurora" : "dawn"} className="-z-10" />
      <div className="relative min-h-[176px] p-5 sm:p-7">
        <div className="max-w-[66%] sm:max-w-[60%]">
          <p className="display text-[1.5rem] text-white sm:text-[2rem]">{accepted ? `You're joining ${company}` : `${company} wants to hire you`}</p>
          <p className="mt-2 text-white/90">{accepted ? `Accepted ${answeredOn}. The team has been told and will take it from here.` : `As their ${title}. Take your time, then tell them.`}</p>
        </div>
        <div className="relative z-10 mt-4 flex max-w-[70%] flex-wrap gap-2 sm:max-w-none">
          {accepted ? messages : (
            <>
              <OfferAnswer applicationId={applicationId} company={company} title={title} answer="accepted" />
              <OfferAnswer applicationId={applicationId} company={company} title={title} answer="declined" />
            </>
          )}
        </div>
        <Pip pose={accepted ? "trophy" : "celebrate"} size={undefined} className="absolute bottom-1 right-1 w-[112px] sm:right-[5%] sm:w-[156px]" />
      </div>
    </div>
  );
}

function OfferAnswer({ applicationId, company, title, answer }: { applicationId: string; company: string; title: string; answer: "accepted" | "declined" }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { pending, error, setError, run } = useAction();
  const yes = answer === "accepted";
  return (
    <Dialog open={open} onOpenChange={(o) => { if (pending) return; setOpen(o); setError(null); }}>
      <DialogTrigger className={yes ? "btn btn-scene" : "btn btn-scene-line"}>{yes ? "Accept offer" : "Decline"}</DialogTrigger>
      <DialogContent>
        {yes && <div className="tone-sun -mb-1 flex justify-center rounded-2xl pt-3"><Pip pose="celebrate" size={132} shadow={false} /></div>}
        <DialogHeader>
          <DialogTitle>{yes ? `Accept the offer from ${company}?` : `Decline the offer from ${company}?`}</DialogTitle>
          <DialogDescription>
            {yes
              ? `They'll be told right away that you're taking the ${title} role. You can't change your answer here afterwards, so agree pay and start date with them first.`
              : "They'll be told right away. You can't change your answer here afterwards."}
          </DialogDescription>
        </DialogHeader>
        {error && <p role="alert" className="form-error">{error}</p>}
        <DialogFooter>
          <DialogClose className="btn btn-ghost" disabled={pending}>Not yet</DialogClose>
          <Button
            variant={yes ? "primary" : "danger"} loading={pending}
            onClick={() => run(() => respondToOffer(applicationId, answer), () => {
              setOpen(false);
              toast.success(yes ? `Congratulations. ${company} knows you're in.` : "Offer declined. The team has been told.");
              router.refresh();
            })}
          >
            {yes ? "Accept offer" : "Decline offer"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Withdrawing deletes, so the dialog lists exactly what goes. */
export function WithdrawButton({ applicationId, title, company, removes, canReapply }: { applicationId: string; title: string; company: string; removes: string[]; canReapply: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { pending, error, setError, run } = useAction();
  return (
    <Dialog open={open} onOpenChange={(o) => { if (pending) return; setOpen(o); setError(null); }}>
      <DialogTrigger className="btn btn-plain btn-sm">Withdraw</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Withdraw from {title}?</DialogTitle>
          <DialogDescription>{company} is told you withdrew. This is deleted for you and for them, and can&apos;t be brought back:</DialogDescription>
        </DialogHeader>
        <ul className="list-disc space-y-1.5 rounded-2xl bg-[var(--surface-2)] py-4 pl-9 pr-4 font-medium marker:text-[var(--muted-2)]">
          {removes.map((r) => <li key={r}>{r}</li>)}
        </ul>
        <p className="text-[var(--muted)]">{canReapply ? "You can apply again while the role is open, starting from the beginning." : "The role is closed, so you won't be able to apply again."}</p>
        {error && <p role="alert" className="form-error">{error}</p>}
        <DialogFooter>
          <DialogClose className="btn btn-ghost" disabled={pending}>Keep application</DialogClose>
          <Button
            variant="danger" loading={pending}
            onClick={() => run(() => withdrawApplication(applicationId), () => { setOpen(false); toast.success("Application withdrawn"); router.refresh(); })}
          >
            Withdraw
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
