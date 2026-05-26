"use client";

import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import { toggleSavedJob } from "@/actions/saved-jobs-actions";
import { toast } from "sonner";

export function UnsaveButton({ jobId }: { jobId: string }) {
  const [isPending, startTransition] = useTransition();

  const handleUnsave = (e: React.MouseEvent) => {
    e.preventDefault();
    startTransition(async () => {
      try {
        await toggleSavedJob(jobId);
        toast.success("Job removed from saved list");
      } catch (err) {
        toast.error("Failed to remove job");
      }
    });
  };

  return (
    <button 
      onClick={handleUnsave}
      disabled={isPending}
      className="absolute top-4 right-4 p-2 text-[var(--muted-2)] hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-colors opacity-0 group-hover:opacity-100 disabled:opacity-0" 
      title="Unsave Job" 
      aria-label="Unsave"
    >
      <Trash2 className="w-4 h-4" />
    </button>
  );
}
