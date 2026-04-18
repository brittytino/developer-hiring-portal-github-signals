"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger, DialogClose } from "@/components/ui/dialog";
import { applyToJob } from "@/actions/apply-job";
import { Loader2, CheckCircle2, AlertCircle, Rocket } from "lucide-react";

interface ApplyButtonProps {
  jobId: string;
  isLoggedIn: boolean;
  jobTitle: string;
  companyName: string;
}

export function ApplyButton({ jobId, isLoggedIn, jobTitle, companyName }: ApplyButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState("");
  const [needsProfile, setNeedsProfile] = useState(false);
  const [needsEmail, setNeedsEmail] = useState(false);
  const router = useRouter();

  const navigateToLogin = () => {
    const next = typeof window !== "undefined" ? window.location.pathname : "/jobs";
    router.push(`/login?next=${encodeURIComponent(next)}`);
  };

  const handleApply = async () => {
    if (!isLoggedIn) {
      navigateToLogin();
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      const formData = new FormData();
      formData.append("jobId", jobId);
      await applyToJob(formData);
      setIsSuccess(true);
    } catch (e: any) {
      if (e?.message === "PROFILE_SCORE_LOW" || e?.message === "PROFILE_INCOMPLETE") {
        setNeedsProfile(true);
        setNeedsEmail(false);
        setError("");
      } else if (e?.message === "EMAIL_MISSING") {
        setNeedsEmail(true);
        setNeedsProfile(false);
        setError("");
      } else {
        setError(e.message || "Failed to submit application. Please try again.");
      }
      setIsSubmitting(false);
    }
  };

  if (!isLoggedIn) {
    return (
      <button
        onClick={navigateToLogin}
        className="flex items-center gap-2 px-6 py-3 rounded-xl text-white font-semibold transition-all hover:opacity-90 active:scale-[0.98]"
        style={{ background: 'var(--blue)', boxShadow: 'var(--shadow-lg)' }}
      >
        Sign in to Apply
      </button>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={(v) => {
        if (!isSubmitting && !isSuccess) setIsOpen(v);
        if (isSuccess && !v) {
            // Reset or just close
            setIsOpen(false);
        }
    }}>
      <DialogTrigger asChild>
        <button
          className="flex items-center gap-2 px-6 py-3 rounded-xl text-white font-semibold transition-all hover:opacity-90 active:scale-[0.98]"
          style={{ background: 'var(--blue)', boxShadow: 'var(--shadow-lg)' }}
        >
          Apply Now
        </button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md bg-[var(--surface)] text-[var(--text)] border-[var(--border)]">
        {needsEmail ? (
          <div className="flex flex-col items-center justify-center p-6 text-center space-y-4 animate-in fade-in zoom-in duration-300">
            <div className="h-16 w-16 rounded-full bg-blue-500/20 flex items-center justify-center mb-2">
              <AlertCircle className="h-10 w-10 text-blue-500" />
            </div>
            <DialogTitle className="text-2xl font-bold">Add your email</DialogTitle>
            <DialogDescription className="text-base">
              We couldn&rsquo;t access your GitHub email. Add a contact email to continue.
            </DialogDescription>
            <DialogFooter className="w-full sm:justify-center mt-6">
              <button
                type="button"
                onClick={() => router.push(`/profile?next=${encodeURIComponent(window.location.pathname)}`)}
                className="w-full px-4 py-2 rounded-lg bg-[var(--blue)] text-white font-medium"
              >
                Add email
              </button>
            </DialogFooter>
          </div>
        ) : needsProfile ? (
          <div className="flex flex-col items-center justify-center p-6 text-center space-y-4 animate-in fade-in zoom-in duration-300">
            <div className="h-16 w-16 rounded-full bg-amber-500/20 flex items-center justify-center mb-2">
              <AlertCircle className="h-10 w-10 text-amber-500" />
            </div>
            <DialogTitle className="text-2xl font-bold">Complete your profile</DialogTitle>
            <DialogDescription className="text-base">
              Your profile completion must be at least 80% to apply. Fill in the missing details and try again.
            </DialogDescription>
            <DialogFooter className="w-full sm:justify-center mt-6">
              <button
                type="button"
                onClick={() => router.push(`/profile?next=${encodeURIComponent(window.location.pathname)}`)}
                className="w-full px-4 py-2 rounded-lg bg-[var(--blue)] text-white font-medium"
              >
                Update profile
              </button>
            </DialogFooter>
          </div>
        ) : isSuccess ? (
          <div className="flex flex-col items-center justify-center p-6 text-center space-y-4 animate-in fade-in zoom-in duration-300">
            <div className="h-16 w-16 rounded-full bg-green-500/20 flex items-center justify-center mb-2">
              <CheckCircle2 className="h-10 w-10 text-green-500" />
            </div>
            <DialogTitle className="text-2xl font-bold">Application Sent!</DialogTitle>
            <DialogDescription className="text-base">
              Your profile has been shared with {companyName}. 
            </DialogDescription>
            <div className="p-4 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] mt-4">
              <div className="flex items-center gap-2 font-medium mb-1 text-[var(--text)]">
                <Rocket className="h-4 w-4 text-orange-400" />
                Keep the momentum going!
              </div>
              <p className="text-sm text-[var(--muted)]">
                "Consistency is key. Every application is a step closer to your goal."
              </p>
            </div>
            <DialogFooter className="w-full sm:justify-center mt-6">
               <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="w-full px-4 py-2 rounded-lg bg-[var(--surface-2)] hover:bg-[var(--surface-3)] transition-colors font-medium border border-[var(--border)]"
                >
                  Close
                </button>
            </DialogFooter>
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Apply to {jobTitle}</DialogTitle>
              <DialogDescription>
                Are you sure you want to apply for this position at {companyName}? Your profile and GitHub stats will be shared with the hiring team.
              </DialogDescription>
            </DialogHeader>

            {error && (
              <div className="p-3 rounded-md bg-red-500/10 border border-red-500/20 text-red-500 text-sm flex items-center gap-2">
                <AlertCircle className="h-4 w-4" />
                {error}
              </div>
            )}

            <DialogFooter className="sm:justify-end gap-2 mt-4">
              <DialogClose asChild>
                <button
                  type="button"
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-lg hover:bg-[var(--surface-2)] transition-colors text-[var(--muted-2)] font-medium"
                >
                  Cancel
                </button>
              </DialogClose>
              <button
                type="button"
                onClick={handleApply}
                disabled={isSubmitting}
                className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-white font-medium bg-[var(--blue)] hover:bg-blue-600 transition-colors disabled:opacity-50 min-w-[100px]"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Sending...
                  </>
                ) : (
                  "Confirm Apply"
                )}
              </button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
