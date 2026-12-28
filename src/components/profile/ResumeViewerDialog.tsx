"use client";

import type { CSSProperties, ReactNode } from "react";
import { ExternalLink, FileText } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface ResumeViewerDialogProps {
  resumeUrl: string;
  triggerLabel?: string;
  triggerIcon?: ReactNode;
  buttonClassName?: string;
  buttonStyle?: CSSProperties;
}

export function ResumeViewerDialog({ resumeUrl, triggerLabel = "View resume", triggerIcon, buttonClassName = "btn btn-ghost", buttonStyle }: ResumeViewerDialogProps) {
  const url = `/api/resume-view?url=${encodeURIComponent(resumeUrl)}`;
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button type="button" className={cn("inline-flex items-center gap-2", buttonClassName)} style={buttonStyle}>
          {triggerIcon ?? <FileText className="h-4 w-4" />}
          {triggerLabel}
        </button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[56rem]">
        <DialogHeader>
          <DialogTitle>Resume</DialogTitle>
          <DialogDescription>If the preview is blank or cut off, open the PDF in a new tab.</DialogDescription>
        </DialogHeader>
        <iframe title="Resume preview" src={`${url}#toolbar=0&navpanes=0`} className="h-[62dvh] w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)]" />
        <DialogFooter>
          <a href={url} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
            <ExternalLink className="h-4 w-4" />
            Open in new tab
          </a>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
