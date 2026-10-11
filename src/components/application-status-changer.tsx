"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { ApplicationStatus } from "@prisma/client";
import { updateApplicationStatus } from "@/actions/hr-actions";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

const STATUS_OPTIONS: ApplicationStatus[] = [
  "applied",
  "reviewing",
  "interview",
  "offer",
  "rejected",
];

function labelStatus(s: ApplicationStatus) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const STATUS_MESSAGES: Record<ApplicationStatus, string> = {
  applied: "Mark as Applied?",
  reviewing: "Mark as Reviewing?",
  interview: "Schedule for Interview?",
  offer: "Extend Offer?",
  rejected: "Reject Candidate?",
};

const STATUS_DESCRIPTIONS: Record<ApplicationStatus, string> = {
  applied: "This will revert the status to 'Applied'.",
  reviewing: "This indicates you are actively reviewing the application.",
  interview: "Move this candidate to the interview stage.",
  offer: "You are ready to send an offer to this candidate.",
  rejected: "This will mark the application as rejected. Are you sure?",
};

interface ApplicationStatusChangerProps {
  applicationId: string;
  jobId: string;
  currentStatus: ApplicationStatus;
}

export function ApplicationStatusChanger({
  applicationId,
  jobId,
  currentStatus,
}: ApplicationStatusChangerProps) {
  const [status, setStatus] = useState<ApplicationStatus>(currentStatus);
  const [pendingStatus, setPendingStatus] = useState<ApplicationStatus | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleStatusChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newStatus = e.target.value as ApplicationStatus;
    if (newStatus === status) return;

    setPendingStatus(newStatus);
    setIsDialogOpen(true);
  };

  const nextStatusMap: Record<ApplicationStatus, ApplicationStatus | null> = {
    applied: "reviewing",
    reviewing: "interview",
    interview: "offer",
    offer: null,
    rejected: null,
  };

  const confirmChange = () => {
    if (!pendingStatus) return;

    startTransition(async () => {
      const formData = new FormData();
      formData.append("applicationId", applicationId);
      formData.append("jobId", jobId);
      formData.append("status", pendingStatus);

      try {
        await updateApplicationStatus(formData);
        setStatus(pendingStatus);
        setIsDialogOpen(false);
        toast.success(`Status updated to ${labelStatus(pendingStatus)}. The candidate has been notified.`);
        // Refresh server data so badges, counts and tabs reflect the new status
        router.refresh();
      } catch (error) {
        console.error("Failed to update status", error);
        toast.error(error instanceof Error ? error.message : "Could not update the status. Please try again.");
      }
    });
  };

  const cancelChange = () => {
    setPendingStatus(null);
    setIsDialogOpen(false);
  };

  const canProceed = !!nextStatusMap[status];

  return (
    <div className="flex w-full min-w-[9.5rem] flex-col gap-2 text-left">
      <select
        value={status}
        onChange={handleStatusChange}
        disabled={isPending}
        aria-label="Application status"
        className="field h-9 min-w-[8.5rem] text-[13px] font-medium disabled:cursor-not-allowed disabled:opacity-60"
      >
        {STATUS_OPTIONS.map((s) => (
          <option key={s} value={s}>
            {labelStatus(s)}
          </option>
        ))}
      </select>

      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="flex-1"
          disabled={!canProceed || isPending}
          onClick={() => {
            const next = nextStatusMap[status];
            if (!next) return;
            setPendingStatus(next);
            setIsDialogOpen(true);
          }}
        >
          Proceed
        </Button>
        <Button
          type="button"
          variant="danger"
          size="sm"
          className="flex-1"
          disabled={status === "rejected" || isPending}
          onClick={() => {
            setPendingStatus("rejected");
            setIsDialogOpen(true);
          }}
        >
          Reject
        </Button>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={(open) => !open && cancelChange()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {pendingStatus ? STATUS_MESSAGES[pendingStatus] : "Update Status"}
            </DialogTitle>
            <DialogDescription>
              {pendingStatus ? STATUS_DESCRIPTIONS[pendingStatus] : "Are you sure you want to update the status?"}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={cancelChange} disabled={isPending}>
              Cancel
            </Button>
            <Button 
              onClick={confirmChange} 
              disabled={isPending}
              variant={pendingStatus === "rejected" ? "danger" : "primary"}
            >
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {pendingStatus === "rejected" ? "Reject" : "Confirm"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
