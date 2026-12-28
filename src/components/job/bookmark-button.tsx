"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Bookmark } from "lucide-react";
import { toast } from "sonner";
import { toggleSavedJob } from "@/actions/saved-jobs-actions";
import { cn } from "@/lib/utils";

export function BookmarkButton({ jobId, initialSaved, isLoggedIn = true, className }: { jobId: string; initialSaved: boolean; isLoggedIn?: boolean; className?: string }) {
  const [pending, startTransition] = useTransition();
  const [saved, setSaved] = useState(initialSaved);
  const router = useRouter();
  const pathname = usePathname();

  const toggle = () => {
    if (!isLoggedIn) return router.push(`/login?next=${encodeURIComponent(pathname)}`);
    const next = !saved;
    setSaved(next);
    startTransition(async () => {
      try {
        setSaved(await toggleSavedJob(jobId));
      } catch {
        setSaved(!next);
        toast.error("Could not update your saved jobs. Please try again.");
      }
    });
  };

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      aria-pressed={saved}
      aria-label={saved ? "Remove from saved jobs" : "Save this job"}
      className={cn("icon-btn relative z-10", saved && "text-[var(--text)]", className)}
    >
      <Bookmark className={cn("h-5 w-5", saved && "fill-current")} strokeWidth={1.8} />
    </button>
  );
}
