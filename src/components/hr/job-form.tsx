"use client";

import { createJob, updateJob, deleteJob, updateJobStatus, updateJobWorkflow } from "@/actions/hr-actions";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { Plus, X, Briefcase, ArrowLeft, Trash2, Eye, CheckCircle } from "lucide-react";
import { MarkdownEditor } from "@/components/ui/markdown-editor";
import { Badge } from "@/components/ui/badge";
import { cn, formatDate, jobStatusColor, jobStatusLabel } from "@/lib/utils";
import { HelpTip } from "@/components/ui/help-tip";

// ── Enums must match Prisma schema exactly ──────────────────
const WORK_TYPES = [
  { value: "full_time", label: "Full Time" },
  { value: "contract", label: "Contract" },
  { value: "freelance", label: "Freelance" },
  { value: "open_source", label: "Open Source" },
] as const;

const DIFFICULTY = [
  { value: "entry", label: "Entry" },
  { value: "mid", label: "Mid" },
  { value: "senior", label: "Senior" },
  { value: "staff", label: "Staff" },
] as const;

const EXP_LEVELS = [
  { value: "junior", label: "Junior" },
  { value: "mid", label: "Mid-Level" },
  { value: "senior", label: "Senior" },
  { value: "staff", label: "Staff" },
  { value: "principal", label: "Principal" },
] as const;

const REMOTE = [
  { value: "remote", label: "Remote" },
  { value: "hybrid", label: "Hybrid" },
  { value: "onsite", label: "On-site" },
] as const;

type WorkType = (typeof WORK_TYPES)[number]["value"];

type JobFormMode = "create" | "edit";

type ViewerRole = "hr" | "admin";

type JobFormData = {
  id: string;
  title: string;
  company: string;
  description: string;
  location?: string | null;
  salary?: string | null;
  difficulty: string;
  workType: WorkType;
  isRemote: boolean;
  isActive: boolean;
  status: "draft" | "review" | "live" | "closed" | "expired";
  expiresAt?: string | null;
  publishedAt?: string | null;
  closedAt?: string | null;
  slug: string;
  skills: string[];
  requirements: string[];
};

function isFreelance(wt: WorkType) { return wt === "freelance"; }
function isOpenSource(wt: WorkType) { return wt === "open_source"; }

function parseSalaryRange(salary?: string | null) {
  if (!salary) return { min: "", max: "" };
  const digits = (value: string) => value.replace(/[^0-9]/g, "");
  if (salary.includes("-")) {
    const [min, max] = salary.split("-");
    return { min: digits(min), max: digits(max) };
  }
  if (salary.toLowerCase().startsWith("from")) {
    return { min: digits(salary), max: "" };
  }
  if (salary.toLowerCase().startsWith("up to")) {
    return { min: "", max: digits(salary) };
  }
  return { min: digits(salary), max: "" };
}

function formatDateInput(value?: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

export function JobForm({ mode, job, viewerRole }: { mode: JobFormMode; job?: JobFormData; viewerRole?: ViewerRole }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(job?.company ? null : null);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);

  const [workType, setWorkType] = useState<WorkType>(job?.workType ?? "full_time");
  const [skills, setSkills] = useState<string[]>(job?.skills ?? []);
  const [requirements, setRequirements] = useState<string[]>(job?.requirements?.length ? job.requirements : [""]);
  const skillInput = useRef<HTMLInputElement>(null);

  const salaryDefaults = parseSalaryRange(job?.salary);
  const status = job?.status ?? "draft";
  const expiresDefault = formatDateInput(job?.expiresAt);

  const canSubmitReview = mode === "edit" && viewerRole === "hr" && status === "draft";
  const canPublish = mode === "edit" && viewerRole === "admin" && (status === "review" || status === "draft");
  const canClose = mode === "edit" && status === "live";
  const canReopen = mode === "edit" && status === "closed";

  function addSkill() {
    const val = skillInput.current?.value.trim();
    if (val && !skills.includes(val)) setSkills((p) => [...p, val]);
    if (skillInput.current) skillInput.current.value = "";
  }

  function updateReq(idx: number, val: string) {
    setRequirements((p) => p.map((r, i) => (i === idx ? val : r)));
  }

  function addReq() { setRequirements((p) => [...p, ""]); }

  function removeReq(idx: number) {
    setRequirements((p) => p.filter((_, i) => i !== idx));
  }

  function removeSkill(s: string) {
    setSkills((p) => p.filter((k) => k !== s));
  }

  async function handleSubmit(formData: FormData) {
    // Upload logo if present
    let logoUrl = null;
    const logoFile = formData.get("logo") as File | null;
    
    if (logoFile && logoFile.size > 0) {
      setIsUploadingLogo(true);
      try {
        const uploadFormData = new FormData();
        uploadFormData.append("logo", logoFile);
        
        const uploadResponse = await fetch("/api/upload-logo", {
          method: "POST",
          body: uploadFormData,
        });
        
        if (uploadResponse.ok) {
          const uploadData = await uploadResponse.json();
          logoUrl = uploadData.logoUrl;
        } else {
          setError("Failed to upload logo. Please try again.");
          setIsUploadingLogo(false);
          return;
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to upload logo");
        setIsUploadingLogo(false);
        return;
      }
      setIsUploadingLogo(false);
    }
    
    formData.set("skills", JSON.stringify(skills));
    formData.set("requirements", JSON.stringify(requirements.filter((r) => r.trim())));
    
    // Remove the binary file from formData to avoid Next.js Server Action 1MB body limit errors
    formData.delete("logo");
    
    if (logoUrl) {
      formData.set("logoUrl", logoUrl);
    }
    
    setError(null);
    startTransition(async () => {
      const result = mode === "edit" ? await updateJob(formData) : await createJob(formData);
      if ((result as { error?: string })?.error) {
        setError((result as { error: string }).error);
      } else {
        router.push("/hr/jobs");
      }
    });
  }

  async function handleDelete() {
    if (!job?.id) return;
    const confirmDelete = window.confirm("Delete this job posting? This cannot be undone.");
    if (!confirmDelete) return;

    startTransition(async () => {
      const formData = new FormData();
      formData.set("jobId", job.id);
      const result = await deleteJob(formData);
      if ((result as { error?: string })?.error) {
        setError((result as { error: string }).error);
      } else {
        router.push("/hr/jobs");
      }
    });
  }

  async function handleWorkflowChange(nextStatus: "draft" | "review" | "live" | "closed") {
    if (!job?.id) return;
    setError(null);
    startTransition(async () => {
      const formData = new FormData();
      formData.set("jobId", job.id);
      formData.set("status", nextStatus);
      const result = await updateJobWorkflow(formData);
      if ((result as { error?: string })?.error) {
        setError((result as { error: string }).error);
      } else {
        router.refresh();
      }
    });
  }

  function handleLogoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      setError("Please upload an image file");
      return;
    }

    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      setError("Logo must be smaller than 2MB");
      return;
    }

    // Show preview
    const reader = new FileReader();
    reader.onload = (evt) => {
      setLogoPreview(evt.target?.result as string);
    };
    reader.readAsDataURL(file);
  }

  async function handleToggleActive(nextActive: boolean) {
    if (!job?.id) return;
    setError(null);
    startTransition(async () => {
      const formData = new FormData();
      formData.set("jobId", job.id);
      formData.set("isActive", String(nextActive));
      const result = await updateJobStatus(formData);
      if ((result as { error?: string })?.error) {
        setError((result as { error: string }).error);
      } else {
        router.refresh();
      }
    });
  }

  const salaryLabel = isFreelance(workType)
    ? { min: "Min Rate ($/hr)", max: "Max Rate ($/hr)" }
    : isOpenSource(workType)
    ? null
    : { min: "Min Salary (₹)", max: "Max Salary (₹)" };

  const descriptionPlaceholder = isOpenSource(workType)
    ? "Describe the project, contribution guidelines, what kind of help you need, and the tech stack involved..."
    : isFreelance(workType)
    ? "Describe the project scope, deliverables, tech stack, and what you expect from the freelancer..."
    : "Describe the role, team culture, tech stack, and what you'll be working on...";

  return (
    <div className="max-w-2xl space-y-6">
      {/* Header */}
      <div>
        <button
          type="button"
          onClick={() => router.back()}
          className="flex items-center gap-1.5 text-sm mb-4 transition-colors"
          style={{ color: "var(--muted-2)" }}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back
        </button>
        <h1 className="page-title">{mode === "edit" ? "Edit Job" : "Post a Job"}</h1>
        <p className="page-sub">
          {mode === "edit"
            ? "Update your listing. Candidates will see changes immediately."
            : "Fill in the details below. Candidates are matched using real GitHub signals."}
        </p>

        {mode === "edit" && job?.id && (
          <div className="flex flex-wrap items-center gap-3 mt-3">
            <Badge className={cn("text-[10px] border", jobStatusColor(status))}>
              {jobStatusLabel(status)}
            </Badge>
            {job?.publishedAt && (
              <span className="text-xs" style={{ color: "var(--muted)" }}>
                Published {formatDate(job.publishedAt)}
              </span>
            )}
            {job?.expiresAt && (
              <span className="text-xs" style={{ color: "var(--muted)" }}>
                Expires {formatDate(job.expiresAt)}
              </span>
            )}
          </div>
        )}

        {mode === "edit" && job?.id && (
          <div className="flex flex-wrap gap-2 mt-4">
            <Link href={`/jobs/${job.slug}`} className="btn btn-ghost btn-sm">
              <Eye className="h-3.5 w-3.5" />
              Preview
            </Link>
            <a href={`/hr/jobs/${job.id}/export`} className="btn btn-ghost btn-sm">
              Export CSV
            </a>
            {canSubmitReview && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={isPending}
                onClick={() => handleWorkflowChange("review")}
              >
                <CheckCircle className="h-3.5 w-3.5" />
                Submit for review
              </button>
            )}
            {canPublish && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={isPending}
                onClick={() => handleWorkflowChange("live")}
              >
                <CheckCircle className="h-3.5 w-3.5" />
                Publish
              </button>
            )}
            {canClose && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={isPending}
                onClick={() => handleToggleActive(false)}
              >
                Close job
              </button>
            )}
            {canReopen && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={isPending}
                onClick={() => handleToggleActive(true)}
              >
                {viewerRole === "admin" ? "Reopen job" : "Reopen for review"}
              </button>
            )}
          </div>
        )}
      </div>

      <form action={handleSubmit} className="space-y-4">
        {mode === "edit" && job?.id && (
          <input type="hidden" name="jobId" value={job.id} />
        )}

        {/* ── Work Type (first — drives conditional fields) */}
        <Section title="Role Type">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {WORK_TYPES.map(({ value, label }) => (
              <label
                key={value}
                className="relative cursor-pointer select-none"
              >
                <input
                  type="radio"
                  name="workType"
                  value={value}
                  checked={workType === value}
                  onChange={() => setWorkType(value)}
                  className="sr-only"
                />
                <span
                  className="flex items-center justify-center rounded-md px-3 py-2 text-[13px] font-medium border transition-all"
                  style={{
                    background: workType === value ? "rgba(37,99,235,0.12)" : "var(--surface-2)",
                    borderColor: workType === value ? "rgba(37,99,235,0.4)" : "var(--border)",
                    color: workType === value ? "var(--blue-light)" : "var(--muted-2)",
                  }}
                >
                  {label}
                </span>
              </label>
            ))}
          </div>
          {isOpenSource(workType) && (
            <p
              className="text-[12px] mt-1"
              style={{ color: "var(--muted)" }}
            >
              Open source listings are free. No salary required — contributors volunteer or are compensated via grants.
            </p>
          )}
          {isFreelance(workType) && (
            <p
              className="text-[12px] mt-1"
              style={{ color: "var(--muted)" }}
            >
              Freelance listings show hourly or project rates. Set a range to attract the right talent.
            </p>
          )}
        </Section>

        {/* ── Basic Info */}
        <Section title="Basic Info">
          <div className="grid gap-4">
            <Field label="Job Title" required>
              <input
                name="title"
                required
                defaultValue={job?.title ?? ""}
                placeholder={
                  isOpenSource(workType)
                    ? "e.g. React Contributor Needed — Auth Module"
                    : isFreelance(workType)
                    ? "e.g. Backend API Developer (Freelance)"
                    : "e.g. Senior Backend Engineer"
                }
                className="field"
              />
            </Field>

            <Field
              label={isOpenSource(workType) ? "Organization / Project Name" : "Company"}
              required
            >
              <input
                name="company"
                required
                defaultValue={job?.company ?? ""}
                placeholder={isOpenSource(workType) ? "e.g. My Open Source Org" : "e.g. Acme Corp"}
                className="field"
              />
            </Field>

            {!isOpenSource(workType) && (
              <Field label="Company Logo" hint="Upload a PNG, JPG, or WebP image (max 2MB)">
                <div className="space-y-3">
                  <input
                    type="file"
                    name="logo"
                    accept="image/*"
                    onChange={handleLogoChange}
                    disabled={isUploadingLogo}
                    className="field file:mr-2 file:px-3 file:py-2 file:border file:border-[var(--border)] file:rounded-md file:text-sm file:font-medium file:bg-[var(--surface-2)] file:text-[var(--text)] hover:file:bg-[var(--surface-3)] cursor-pointer"
                  />
                  {logoPreview && (
                    <div className="relative">
                      <img
                        src={logoPreview}
                        alt="Logo preview"
                        className="h-20 w-20 object-cover rounded-lg border border-[var(--border)]"
                      />
                      <button
                        type="button"
                        onClick={() => setLogoPreview(null)}
                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </Field>
            )}

            {!isOpenSource(workType) && (
              <Field label="Location">
                <input
                  name="location"
                  defaultValue={job?.location ?? ""}
                  placeholder={isFreelance(workType) ? "Worldwide (optional)" : "e.g. San Francisco, CA"}
                  className="field"
                />
              </Field>
            )}

            {/* Salary / Rate */}
            {salaryLabel && (
              <div className="grid grid-cols-2 gap-4">
                <Field label={salaryLabel.min}>
                  <input
                    name="salaryMin"
                    type="number"
                    min={0}
                    defaultValue={salaryDefaults.min}
                    placeholder={isFreelance(workType) ? "50" : "80000"}
                    className="field"
                  />
                </Field>
                <Field label={salaryLabel.max}>
                  <input
                    name="salaryMax"
                    type="number"
                    min={0}
                    defaultValue={salaryDefaults.max}
                    placeholder={isFreelance(workType) ? "150" : "150000"}
                    className="field"
                  />
                </Field>
              </div>
            )}
          </div>
        </Section>

        {/* ── Role Config */}
        <Section title="Role Config">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Remote Preference">
              <select
                name="remotePreference"
                defaultValue={job?.isRemote ? "remote" : ""}
                className="field"
              >
                <option value="">Any</option>
                {REMOTE.map(({ value, label }) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </Field>

            <Field label="Difficulty / Seniority" required>
              <select name="difficulty" required defaultValue={job?.difficulty ?? "mid"} className="field">
                {DIFFICULTY.map(({ value, label }) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </Field>

            <Field label="Experience Level">
              <select name="experienceLevel" className="field">
                <option value="">Any</option>
                {EXP_LEVELS.map(({ value, label }) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </Field>
          </div>
        </Section>

        {/* ── Posting Schedule */}
        <Section title="Posting Schedule">
          <div className="grid gap-4">
            <Field label="Auto-close date">
              <input
                name="expiresAt"
                type="date"
                defaultValue={expiresDefault}
                className="field"
              />
            </Field>
            {mode === "create" && (
              <label className="flex items-center gap-2 text-sm" style={{ color: "var(--muted-2)" }}>
                <input
                  type="checkbox"
                  name="readyToPublish"
                  value="true"
                  defaultChecked
                  className="accent-[#2563EB]"
                />
                Ready to publish
                <HelpTip title="Publishing a job">
                  <p><b>Checked:</b> recruiter jobs go to <b>Review</b> — an admin approves them before they go live. Admin jobs go live immediately.</p>
                  <p><b>Unchecked:</b> saved as a <b>Draft</b> only you can see. Publish it later from My Jobs.</p>
                </HelpTip>
              </label>
            )}
            {mode === "edit" && viewerRole === "hr" && status === "review" && (
              <p className="text-xs" style={{ color: "var(--muted)" }}>
                This job is in review. Admin approval is required to go live.
              </p>
            )}
          </div>
        </Section>

        {/* ── Description */}
        <Section title="Description">
          <Field label="Description" required>
            <MarkdownEditor
              name="description"
              required
              rows={6}
              defaultValue={job?.description ?? ""}
              placeholder={descriptionPlaceholder}
              className="field-area bg-transparent border-0 p-0"
            />
          </Field>

          {isOpenSource(workType) && (
            <Field label="Repository URL (optional)">
              <input
                name="location"
                type="url"
                placeholder="https://github.com/org/repo"
                className="field"
              />
            </Field>
          )}
        </Section>

        {/* ── Requirements */}
        <Section title="Requirements">
          <div className="space-y-2">
            {requirements.map((req, idx) => (
              <div key={idx} className="flex gap-2">
                <input
                  value={req}
                  onChange={(e) => updateReq(idx, e.target.value)}
                  placeholder={
                    isOpenSource(workType)
                      ? `e.g. Familiarity with React`
                      : `Requirement ${idx + 1}`
                  }
                  className="field flex-1"
                />
                {requirements.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeReq(idx)}
                    className="p-2 rounded-md transition-colors"
                    style={{ color: "var(--muted)" }}
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              onClick={addReq}
              className="flex items-center gap-1.5 text-[13px] transition-colors"
              style={{ color: "var(--blue-light)" }}
            >
              <Plus className="h-3.5 w-3.5" />
              Add requirement
            </button>
          </div>
        </Section>

        {/* ── Skills */}
        <Section title="Required Skills">
          <div className="flex gap-2 mb-3">
            <input
              ref={skillInput}
              placeholder="e.g. TypeScript, React, Go…"
              onKeyDown={(e) => {
                if (e.key === "Enter") { e.preventDefault(); addSkill(); }
              }}
              className="field flex-1"
            />
            <button
              type="button"
              onClick={addSkill}
              className="btn btn-ghost"
            >
              Add
            </button>
          </div>
          {skills.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {skills.map((s) => (
                <span
                  key={s}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[12px] font-medium"
                  style={{
                    background: "rgba(37,99,235,0.1)",
                    color: "var(--blue-light)",
                    border: "1px solid rgba(37,99,235,0.2)",
                  }}
                >
                  {s}
                  <button
                    type="button"
                    onClick={() => removeSkill(s)}
                    style={{ color: "var(--muted)" }}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </Section>

        {error && (
          <div
            className="rounded-md px-4 py-3 text-sm"
            style={{
              background: "rgba(239,68,68,0.08)",
              border: "1px solid rgba(239,68,68,0.2)",
              color: "#fca5a5",
            }}
          >
            {error}
          </div>
        )}

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="submit"
            disabled={isPending}
            className="btn btn-primary btn-lg"
          >
            <Briefcase className="h-4 w-4" />
            {isPending ? (mode === "edit" ? "Saving…" : "Posting…") : (mode === "edit" ? "Save Changes" : "Post Job")}
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-lg"
            onClick={() => router.back()}
          >
            Cancel
          </button>
          {mode === "edit" && (
            <button
              type="button"
              className="btn btn-danger btn-lg"
              onClick={handleDelete}
              disabled={isPending}
            >
              <Trash2 className="h-4 w-4" />
              Delete Job
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="panel p-5 space-y-4">
      <h3 className="section-title">{title}</h3>
      {children}
    </div>
  );
}

function Field({
  label,
  required,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="label">
        {label}
        {required && <span style={{ color: "#f87171", marginLeft: "0.2rem" }}>*</span>}
      </span>
      {hint && <p className="text-[12px] text-[var(--muted)]">{hint}</p>}
      {children}
    </label>
  );
}
