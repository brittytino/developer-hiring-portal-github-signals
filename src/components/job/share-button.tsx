"use client";

import { Share2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

/** The phone's own share sheet where there is one, otherwise copies the link. */
export function ShareButton({ title, label = "Share", className }: { title: string; label?: string; className?: string }) {
  const share = async () => {
    const url = window.location.origin + window.location.pathname;
    if (navigator.share) {
      try {
        return await navigator.share({ title, url });
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return; // closed the sheet
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied");
    } catch {
      toast.error("Could not copy the link. Copy it from the address bar instead.");
    }
  };
  return (
    <button type="button" onClick={share} className={cn("btn", className)}>
      <Share2 className="h-[18px] w-[18px]" strokeWidth={2.2} /> {label}
    </button>
  );
}
