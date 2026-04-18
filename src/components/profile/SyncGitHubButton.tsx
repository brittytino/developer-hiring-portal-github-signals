"use client";

import { useActionState } from "react";
import { refreshGitHubStats } from "@/actions/upload-resume";
import { RefreshCw, CheckCircle, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export function SyncGitHubButton() {
  const [state, formAction, isPending] = useActionState(refreshGitHubStats, null);

  return (
    <div className="flex flex-col items-end gap-1.5">
      <form action={formAction}>
        <button
          type="submit"
          disabled={isPending}
          className={cn("btn btn-ghost", isPending && "opacity-70 cursor-not-allowed")}
        >
          <RefreshCw className={cn("h-3.5 w-3.5", isPending && "animate-spin")} />
          {isPending ? "Syncing…" : "Sync GitHub"}
        </button>
      </form>
      {state?.success && (
        <p className="flex items-center gap-1 text-[11px]" style={{ color: "var(--green)" }}>
          <CheckCircle className="h-3 w-3" />
          GitHub data synced successfully!
        </p>
      )}
      {state?.error && (
        <p className="flex items-center gap-1 text-[11px]" style={{ color: "var(--red)" }}>
          <AlertCircle className="h-3 w-3" />
          {state.error}
        </p>
      )}
    </div>
  );
}
