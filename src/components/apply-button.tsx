"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { applyToJob } from "@/actions/apply-job";
import {
  Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Pip } from "@/components/art/pip";

type Outcome = { kind: "sent" } | { kind: "email" } | { kind: "profile" } | null;

export function ApplyButton({ jobId, isLoggedIn, jobTitle, companyName, className, appliedLabel }: { jobId: string; isLoggedIn: boolean; jobTitle: string; companyName: string; className?: string; /** Set once an application exists: shows its status instead. */ appliedLabel?: string }) {
  const [open, setOpen] = useState(false);
  const [outcome, setOutcome] = useState<Outcome>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const pathname = usePathname();
  const next = encodeURIComponent(pathname);

  if (!isLoggedIn) {
    return <Link href={`/login?next=${next}`} className={`btn btn-primary ${className ?? ""}`}>Sign in to apply</Link>;
  }

  // Applying revalidates the page, so this turns true while the confirmation is still open.
  if (appliedLabel && !open) {
    return <Link href="/applications" className={`btn btn-ghost ${className ?? ""}`}>{appliedLabel}: see status</Link>;
  }

  const apply = () =>
    startTransition(async () => {
      setError("");
      const form = new FormData();
      form.append("jobId", jobId);
      try {
        const res = await applyToJob(form);
        if ("ok" in res) setOutcome({ kind: "sent" });
        else if (res.code === "EMAIL_MISSING") setOutcome({ kind: "email" });
        else if (res.code === "PROFILE_INCOMPLETE") setOutcome({ kind: "profile" });
        else setError(res.error);
      } catch {
        setError("Could not send your application. Check your connection and try again.");
      }
    });

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (pending) return;
        setOpen(v);
      }}
    >
      <DialogTrigger className={`btn btn-primary ${className ?? ""}`}>Apply</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        {outcome?.kind === "sent" ? (
          <>
            <Pip pose="celebrate" size={168} className="mx-auto" />
            <DialogHeader>
              <DialogTitle>Application sent</DialogTitle>
              <DialogDescription>{companyName} has your profile. You&apos;ll hear by email and in notifications when they start reviewing it.</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose className="btn btn-ghost">Close</DialogClose>
              <Link href="/applications" className="btn btn-primary">See my applications</Link>
            </DialogFooter>
          </>
        ) : outcome ? (
          <>
            <Pip pose={outcome.kind === "email" ? "mail" : "point"} size={136} className="mx-auto" />
            <DialogHeader>
              <DialogTitle>{outcome.kind === "email" ? "Add a contact email" : "Finish your profile first"}</DialogTitle>
              <DialogDescription>
                {outcome.kind === "email"
                  ? "GitHub did not share an email address with us. Teams need one to reply to you."
                  : "Your profile is what the team reads, so it has to be at least 80% complete before you apply."}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose className="btn btn-ghost">Not now</DialogClose>
              <Link href={outcome.kind === "email" ? "/settings" : `/profile?next=${next}`} className="btn btn-primary">
                {outcome.kind === "email" ? "Add email" : "Complete profile"}
              </Link>
            </DialogFooter>
          </>
        ) : (
          <>
            <Pip pose="mail" size={136} className="mx-auto" />
            <DialogHeader>
              <DialogTitle>Apply for {jobTitle}</DialogTitle>
              <DialogDescription>
                {companyName} will see your profile, resume, GitHub Signal and contact email.
              </DialogDescription>
            </DialogHeader>
            {error && <p role="alert" className="form-error">{error}</p>}
            <DialogFooter>
              <DialogClose className="btn btn-ghost" disabled={pending}>Cancel</DialogClose>
              <Button onClick={apply} loading={pending}>{pending ? "Sending" : "Send application"}</Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
