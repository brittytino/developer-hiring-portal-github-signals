"use client";

import { toast } from "sonner";

export function CopyLinkButton({ className = "btn btn-ghost btn-sm" }: { className?: string }) {
  return (
    <button
      type="button" className={className}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(window.location.href.split("#")[0]);
          toast.success("Link copied. Only people who can see this candidate can open it.");
        } catch {
          toast.error("Couldn't copy the link.");
        }
      }}
    >
      Copy link
    </button>
  );
}
