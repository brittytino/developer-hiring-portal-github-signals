"use client";

import { useState, useTransition } from "react";
import { Bookmark } from "lucide-react";
import { toggleSavedJob } from "@/actions/saved-jobs-actions";
import { cn } from "@/lib/utils";
import { toast } from "sonner"; // Assuming sonner is used for toasts, or maybe just console.log if none.

export function BookmarkButton({ jobId, initialSaved }: { jobId: string, initialSaved: boolean }) {
  const [isPending, startTransition] = useTransition();
  const [saved, setSaved] = useState(initialSaved);

  const handleToggle = (e: React.MouseEvent) => {
    e.preventDefault(); // Prevent navigating if wrapped in a Link
    
    // Optimistic update
    const newSavedState = !saved;
    setSaved(newSavedState);

    startTransition(async () => {
      try {
        const result = await toggleSavedJob(jobId);
        if (result !== newSavedState) {
          setSaved(result); // Sync with server state if different
        }
      } catch (err) {
        // Revert on error
        setSaved(!newSavedState);
        toast.error("You must be logged in to save jobs.");
      }
    });
  };

  return (
    <button 
      onClick={handleToggle}
      disabled={isPending}
      className={cn(
        "p-2 rounded-lg border transition-colors z-20 relative",
        saved 
          ? "border-blue-500 bg-blue-50 text-blue-500" 
          : "border-[var(--border)] text-[var(--muted)] hover:text-[var(--text-2)] hover:bg-[var(--surface-2)]"
      )}
    >
      <Bookmark className={cn("w-4 h-4", saved && "fill-blue-500")} />
    </button>
  );
}
