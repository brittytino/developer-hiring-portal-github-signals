"use client";

import { createJob } from "@/actions/hr-actions";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Plus, X, Briefcase, ArrowLeft } from "lucide-react";
import { MarkdownEditor } from "@/components/ui/markdown-editor";

// ── Enums must match Prisma schema exactly ──────────────────
const WORK_TYPES = [
  { value: "full_time",    label: "Full Time" },
  { value: "contract",     label: "Contract" },
  { value: "freelance",    label: "Freelance" },
  { value: "open_source",  label: "Open Source" },
] as const;

const DIFFICULTY = [
  { value: "entry",  label: "Entry" },
  { value: "mid",    label: "Mid" },
  { value: "senior", label: "Senior" },
  { value: "staff",  label: "Staff" },
] as const;

const EXP_LEVELS = [
  { value: "junior",    label: "Junior" },
  { value: "mid",       label: "Mid-Level" },
  { value: "senior",    label: "Senior" },
  { value: "staff",     label: "Staff" },
  { value: "principal", label: "Principal" },
] as const;

const REMOTE = [
  { value: "remote", label: "Remote" },
  { value: "hybrid", label: "Hybrid" },
  { value: "onsite", label: "On-site" },
] as const;

type WorkType = (typeof WORK_TYPES)[number]["value"];

function isFreelance(wt: WorkType) { return wt === "freelance"; }
function isOpenSource(wt: WorkType) { return wt === "open_source"; }

export default function NewJobPage() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [workType, setWorkType] = useState<WorkType>("full_time");
  const [skills, setSkills] = useState<string[]>([]);
  const [requirements, setRequirements] = useState<string[]>([""]);
  const skillInput = useRef<HTMLInputElement>(null);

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
    formData.set("skills", JSON.stringify(skills));
    formData.set("requirements", JSON.stringify(requirements.filter((r) => r.trim())));
    setError(null);
    startTransition(async () => {
      const result = await createJob(formData);
      if (result?.error) {
        setError(result.error);
      } else {
        router.push("/hr/jobs");
      }
    });
  }

  const salaryLabel = isFreelance(workType)
    ? { min: "Min Rate ($/hr)", max: "Max Rate ($/hr)" }
    : isOpenSource(workType)
    ? null
    : { min: "Min Salary ($)", max: "Max Salary ($)" };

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
        <h1 className="page-title">Post a Job</h1>
        <p className="page-sub">
          Fill in the details below. Candidates are matched using real GitHub signals.
        </p>
      </div>

      <form action={handleSubmit} className="space-y-4">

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
                placeholder={isOpenSource(workType) ? "e.g. My Open Source Org" : "e.g. Acme Corp"}
                className="field"
              />
            </Field>

            {!isOpenSource(workType) && (
              <Field label="Location">
                <input
                  name="location"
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
                    placeholder={isFreelance(workType) ? "50" : "80000"}
                    className="field"
                  />
                </Field>
                <Field label={salaryLabel.max}>
                  <input
                    name="salaryMax"
                    type="number"
                    min={0}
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
                defaultValue={isOpenSource(workType) ? "remote" : undefined}
                className="field"
              >
                {REMOTE.map(({ value, label }) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </Field>

            <Field label="Difficulty / Seniority" required>
              <select name="difficulty" required className="field">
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

        {/* ── Description */}
        <Section title="Description">
          <Field label="Description" required>
            <MarkdownEditor
              name="description"
              required
              rows={6}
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

        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            disabled={isPending}
            className="btn btn-primary btn-lg"
          >
            <Briefcase className="h-4 w-4" />
            {isPending ? "Posting…" : "Post Job"}
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-lg"
            onClick={() => router.back()}
          >
            Cancel
          </button>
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
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="label">
        {label}
        {required && <span style={{ color: "#f87171", marginLeft: "0.2rem" }}>*</span>}
      </span>
      {children}
    </label>
  );
}
