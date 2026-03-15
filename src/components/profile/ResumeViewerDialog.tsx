"use client";

import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ExternalLink, FileText } from "lucide-react";
import { cn } from "@/lib/utils";

interface ResumeViewerDialogProps {
  resumeUrl: string;
  triggerLabel?: string;
  buttonClassName?: string;
  buttonStyle?: React.CSSProperties;
}

export function ResumeViewerDialog({
  resumeUrl,
  triggerLabel = "View Resume",
  buttonClassName,
  buttonStyle,
}: ResumeViewerDialogProps) {
  const baseUrl = `/api/resume-view?url=${encodeURIComponent(resumeUrl)}`;
  const viewerUrl = `${baseUrl}#toolbar=0&navpanes=0&scrollbar=0`;

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          className={cn("inline-flex items-center gap-2", buttonClassName)}
          style={buttonStyle}
        >
          <FileText className="h-4 w-4" />
          {triggerLabel}
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl bg-[var(--surface)] text-[var(--text)] border-[var(--border)]">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">Resume preview</DialogTitle>
          <DialogDescription className="text-[13px]" style={{ color: "var(--muted)" }}>
            This preview stays on the page. You can also open the PDF in a new tab.
          </DialogDescription>
        </DialogHeader>
        <div
          className="rounded-xl border overflow-hidden"
          style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}
        >
          <iframe
            title="Resume preview"
            src={viewerUrl}
            className="w-full"
            style={{ height: "70vh" }}
          />
        </div>
        <DialogFooter className="sm:justify-between gap-2">
          <a
            href={baseUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-sm font-medium underline"
            style={{ color: "var(--blue)" }}
          >
            <ExternalLink className="h-4 w-4" />
            Open in new tab
          </a>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
