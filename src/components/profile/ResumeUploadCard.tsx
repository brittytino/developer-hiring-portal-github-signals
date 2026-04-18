"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { uploadResumeAction } from "@/actions/upload-resume";
import { AlertCircle, CheckCircle2, UploadCloud, FileText } from "lucide-react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ResumeViewerDialog } from "@/components/profile/ResumeViewerDialog";

interface ResumeUploadCardProps {
  resumeUrl?: string | null;
}

export function ResumeUploadCard({ resumeUrl }: ResumeUploadCardProps) {
  const [file, setFile] = useState<File | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const router = useRouter();

  const activeUrl = uploadedUrl ?? resumeUrl ?? null;

  const handlePick = (selected: File | null) => {
    setFile(selected);
    setError("");
    setSuccess("");
  };

  const openConfirm = () => {
    if (!file) {
      setError("Select a PDF file before uploading.");
      return;
    }
    setConfirmOpen(true);
  };

  const handleUpload = () => {
    if (!file) return;

    startTransition(async () => {
      setError("");
      setSuccess("");
      const formData = new FormData();
      formData.append("resume", file);
      const result = await uploadResumeAction(formData);

      if (!result.success) {
        setError(result.error ?? "Upload failed. Try again.");
        return;
      }

      setUploadedUrl(result.url ?? null);
      setSuccess("Resume uploaded successfully.");
      setConfirmOpen(false);
      setFile(null);
      if (inputRef.current) inputRef.current.value = "";
      router.refresh();
    });
  };

  return (
    <div className="space-y-4">
      <div
        className="rounded-xl border p-4"
        style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}
      >
        <label className="label">Upload Resume</label>
        <p className="text-[12px]" style={{ color: "var(--muted)" }}>
          PDF only · Max 5 MB
        </p>
        <div className="mt-3 flex flex-col sm:flex-row sm:items-center gap-3">
          <input
            ref={inputRef}
            type="file"
            name="resume"
            accept=".pdf,application/pdf"
            className="sr-only"
            onChange={(event) => handlePick(event.target.files?.[0] ?? null)}
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors"
            style={{ borderColor: "var(--border)", color: "var(--text)", background: "var(--surface)" }}
          >
            <UploadCloud className="h-4 w-4" />
            Choose file
          </button>
          <div
            className="flex-1 rounded-lg border px-3 py-2 text-xs flex items-center gap-2"
            style={{ borderColor: "var(--border)", color: "var(--muted-2)", background: "var(--surface)" }}
          >
            <FileText className="h-3.5 w-3.5" />
            {file ? file.name : "No file selected"}
          </div>
          <button
            type="button"
            onClick={openConfirm}
            className="btn btn-primary"
          >
            {activeUrl ? "Replace Resume" : "Upload Resume"}
          </button>
        </div>
        {file && (
          <p className="mt-2 text-[12px]" style={{ color: "var(--muted-2)" }}>
            {file.name} · {(file.size / (1024 * 1024)).toFixed(2)} MB
          </p>
        )}
      </div>

      {error && (
        <div
          className="rounded-lg border px-3 py-2 text-[12px] flex items-center gap-2"
          style={{ borderColor: "rgba(248,113,113,0.4)", color: "rgb(248 113 113)" }}
        >
          <AlertCircle className="h-4 w-4" />
          {error}
        </div>
      )}

      {success && (
        <div
          className="rounded-lg border px-3 py-2 text-[12px] flex items-center gap-2"
          style={{ borderColor: "rgba(34,197,94,0.3)", color: "var(--green)" }}
        >
          <CheckCircle2 className="h-4 w-4" />
          {success}
        </div>
      )}

      {activeUrl && (
        <div
          className="rounded-lg border px-3 py-2 text-[12px] flex items-center justify-between"
          style={{ borderColor: "rgba(34,197,94,0.3)", color: "var(--green)" }}
        >
          <span>Resume uploaded</span>
          <ResumeViewerDialog
            resumeUrl={activeUrl}
            triggerLabel="Preview"
            buttonClassName="text-[12px] font-semibold underline"
            buttonStyle={{ color: "var(--green)" }}
          />
        </div>
      )}

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="sm:max-w-md bg-[var(--surface)] text-[var(--text)] border-[var(--border)]">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold">Confirm upload</DialogTitle>
            <DialogDescription className="text-[13px]" style={{ color: "var(--muted)" }}>
              This will replace your current resume if one already exists.
            </DialogDescription>
          </DialogHeader>
          <div
            className="rounded-xl border p-3 flex items-center gap-3"
            style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}
          >
            <div
              className="h-10 w-10 rounded-lg flex items-center justify-center"
              style={{ background: "var(--blue-dim)", color: "var(--blue)" }}
            >
              <UploadCloud className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold" style={{ color: "var(--text)" }}>
                {file?.name}
              </p>
              <p className="text-[12px]" style={{ color: "var(--muted)" }}>
                {(file?.size ? file.size / (1024 * 1024) : 0).toFixed(2)} MB
              </p>
            </div>
          </div>
          <DialogFooter className="sm:justify-end gap-2">
            <DialogClose asChild>
              <button
                type="button"
                disabled={isPending}
                className="px-4 py-2 rounded-lg hover:bg-[var(--surface-2)] transition-colors text-[var(--muted-2)] font-medium"
              >
                Cancel
              </button>
            </DialogClose>
            <button
              type="button"
              onClick={handleUpload}
              disabled={isPending}
              className="px-4 py-2 rounded-lg text-white font-medium bg-[var(--blue)] hover:opacity-90 transition-colors disabled:opacity-60"
            >
              {isPending ? "Uploading..." : "Confirm Upload"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
