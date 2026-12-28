"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { FileText } from "lucide-react";
import { uploadResumeAction } from "@/actions/upload-resume";
import { ResumeViewerDialog } from "@/components/profile/ResumeViewerDialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { IconTile } from "@/components/ui/stat-tile";
import { cn } from "@/lib/utils";

const MAX_BYTES = 5 * 1024 * 1024;

export function ResumeUploadCard({ resumeUrl }: { resumeUrl?: string | null }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [replacement, setReplacement] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploading, startUpload] = useTransition();

  const upload = (file: File) => {
    setError(null);
    startUpload(async () => {
      try {
        const data = new FormData();
        data.append("resume", file);
        const result = await uploadResumeAction(data);
        if (!result.success) return setError(result.error ?? "The upload failed. Try again.");
        toast.success("Resume uploaded");
        router.refresh();
      } catch {
        setError("The upload failed. Check your connection and try again.");
      }
    });
  };

  const pick = (file: File | undefined) => {
    if (input.current) input.current.value = ""; // so the same file can be picked again
    if (!file) return;
    setError(null);
    if (file.type !== "application/pdf") return setError("Choose a PDF file.");
    if (file.size > MAX_BYTES) return setError(`That file is ${(file.size / 1024 / 1024).toFixed(1)} MB. The limit is 5 MB.`);
    if (resumeUrl) setReplacement(file);
    else upload(file);
  };

  return (
    <section
      id="resume"
      className={cn("panel p-5 sm:p-6", dragging && "outline-2 outline-dashed outline-[var(--blue)]")}
      onDragOver={(e) => { if (e.dataTransfer.types.includes("Files")) { e.preventDefault(); setDragging(true); } }}
      onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setDragging(false)}
      onDrop={(e) => { e.preventDefault(); setDragging(false); if (!uploading) pick(e.dataTransfer.files[0]); }}
    >
      <div className="flex items-start gap-4">
        <IconTile icon={FileText} tone={resumeUrl ? "mint" : "coral"} className="h-14 w-14 rounded-[18px]" />
        <div className="min-w-0">
          <h2 className="section-title">Resume</h2>
          <p className="mt-1 text-[var(--muted)]">
        {resumeUrl ? "Only teams you've applied to, and admins, can open it." : "Add a PDF, up to 5 MB. Only teams you apply to, and admins, can open it."}
          </p>
        </div>
      </div>
      <input ref={input} type="file" accept=".pdf,application/pdf" className="sr-only" tabIndex={-1} aria-label="Resume PDF" onChange={(e) => pick(e.target.files?.[0])} />
      <div className="mt-4 flex flex-wrap gap-2">
        {resumeUrl && <ResumeViewerDialog resumeUrl={resumeUrl} triggerLabel="View" />}
        <Button variant={resumeUrl ? "ghost" : "primary"} loading={uploading} onClick={() => input.current?.click()}>
          {uploading ? "Uploading" : resumeUrl ? "Replace" : "Upload resume"}
        </Button>
      </div>
      {error && <p role="alert" className="form-error mt-3">{error}</p>}

      <Dialog open={replacement !== null} onOpenChange={(open) => !open && setReplacement(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Replace your resume?</DialogTitle>
            <DialogDescription className="break-words">
              {replacement?.name} will replace the one you have now, including for teams you&apos;ve already applied to.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose className="btn btn-ghost">Cancel</DialogClose>
            <Button onClick={() => { if (replacement) upload(replacement); setReplacement(null); }}>Replace</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
