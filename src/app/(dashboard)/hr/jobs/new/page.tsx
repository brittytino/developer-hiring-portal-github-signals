"use client";

import { createJob } from "@/actions/hr-actions";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Briefcase, Plus, X } from "lucide-react";

const WORK_TYPES = ["full_time", "part_time", "contract", "internship"] as const;
const REMOTE = ["remote", "hybrid", "onsite"] as const;
const DIFFICULTY = ["junior", "mid", "senior", "staff", "principal"] as const;
const EXP_LEVELS = ["entry", "junior", "mid", "senior", "lead", "principal"] as const;

function labelify(str: string) {
  return str.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function NewJobPage() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [skills, setSkills] = useState<string[]>([]);
  const [requirements, setRequirements] = useState<string[]>([""]);
  const skillInput = useRef<HTMLInputElement>(null);

  function addSkill() {
    const val = skillInput.current?.value.trim();
    if (val && !skills.includes(val)) setSkills((p) => [...p, val]);
    if (skillInput.current) skillInput.current.value = "";
  }

  function removeSkill(s: string) {
    setSkills((p) => p.filter((k) => k !== s));
  }

  function updateReq(idx: number, val: string) {
    setRequirements((p) => p.map((r, i) => (i === idx ? val : r)));
  }

  function addReq() {
    setRequirements((p) => [...p, ""]);
  }

  function removeReq(idx: number) {
    setRequirements((p) => p.filter((_, i) => i !== idx));
  }

  async function handleSubmit(formData: FormData) {
    formData.set("skills", JSON.stringify(skills));
    formData.set(
      "requirements",
      JSON.stringify(requirements.filter((r) => r.trim()))
    );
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

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-white">
          Post a <span className="gradient-text">Job</span>
        </h1>
        <p className="mt-1 text-gray-400 text-sm">
          Fill in the details below. GitHub signals will be visible to all candidates.
        </p>
      </div>

      <form action={handleSubmit} className="space-y-6">
        {/* Basic Info */}
        <Section title="Basic Info">
          <Field label="Job Title" required>
            <input name="title" required placeholder="Senior Backend Engineer" className={inputCls} />
          </Field>
          <Field label="Company" required>
            <input name="company" required placeholder="Acme Corp" className={inputCls} />
          </Field>
          <Field label="Location">
            <input name="location" placeholder="San Francisco, CA" className={inputCls} />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Min Salary ($)">
              <input name="salaryMin" type="number" min={0} placeholder="80000" className={inputCls} />
            </Field>
            <Field label="Max Salary ($)">
              <input name="salaryMax" type="number" min={0} placeholder="150000" className={inputCls} />
            </Field>
          </div>
        </Section>

        {/* Role Config */}
        <Section title="Role Config">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Work Type" required>
              <select name="workType" required className={inputCls}>
                {WORK_TYPES.map((t) => (
                  <option key={t} value={t}>{labelify(t)}</option>
                ))}
              </select>
            </Field>
            <Field label="Remote Preference" required>
              <select name="remotePreference" required className={inputCls}>
                {REMOTE.map((r) => (
                  <option key={r} value={r}>{labelify(r)}</option>
                ))}
              </select>
            </Field>
            <Field label="Difficulty / Seniority" required>
              <select name="difficulty" required className={inputCls}>
                {DIFFICULTY.map((d) => (
                  <option key={d} value={d}>{labelify(d)}</option>
                ))}
              </select>
            </Field>
            <Field label="Experience Level" required>
              <select name="experienceLevel" required className={inputCls}>
                {EXP_LEVELS.map((e) => (
                  <option key={e} value={e}>{labelify(e)}</option>
                ))}
              </select>
            </Field>
          </div>
        </Section>

        {/* Description */}
        <Section title="Description">
          <Field label="Job Description" required>
            <textarea
              name="description"
              required
              rows={6}
              placeholder="Describe the role, team, and what you'll be working on..."
              className={inputCls + " resize-none"}
            />
          </Field>
        </Section>

        {/* Requirements */}
        <Section title="Requirements">
          <div className="space-y-2">
            {requirements.map((req, idx) => (
              <div key={idx} className="flex gap-2">
                <input
                  value={req}
                  onChange={(e) => updateReq(idx, e.target.value)}
                  placeholder={`Requirement ${idx + 1}`}
                  className={inputCls + " flex-1"}
                />
                {requirements.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeReq(idx)}
                    className="p-2 rounded-lg text-gray-500 hover:text-red-400 hover:bg-red-400/10 transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              onClick={addReq}
              className="text-sm text-[#60A5FA] hover:text-[#2563EB] transition-colors flex items-center gap-1"
            >
              <Plus className="h-3.5 w-3.5" /> Add requirement
            </button>
          </div>
        </Section>

        {/* Skills */}
        <Section title="Required Skills">
          <div className="flex gap-2 mb-3">
            <input
              ref={skillInput}
              placeholder="e.g. TypeScript"
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addSkill())}
              className={inputCls + " flex-1"}
            />
            <button
              type="button"
              onClick={addSkill}
              className="px-3 py-2 rounded-lg bg-[#2563EB]/20 text-[#60A5FA] text-sm hover:bg-[#2563EB]/30 transition-colors"
            >
              Add
            </button>
          </div>
          {skills.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {skills.map((s) => (
                <span
                  key={s}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#2563EB]/15 text-[#60A5FA] border border-[#2563EB]/25 text-sm"
                >
                  {s}
                  <button type="button" onClick={() => removeSkill(s)}>
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </Section>

        {error && (
          <div className="rounded-lg bg-red-500/10 border border-red-500/20 px-4 py-3 text-sm text-red-400">
            {error}
          </div>
        )}

        <div className="flex gap-3 pt-2">
          <Button type="submit" loading={isPending} variant="primary" size="lg">
            <Briefcase className="h-4 w-4 mr-2" />
            Post Job
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="lg"
            onClick={() => router.back()}
          >
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-[#111827] border border-white/[0.06] p-5 space-y-4">
      <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wider">{title}</h3>
      {children}
    </div>
  );
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm text-gray-400">
        {label}
        {required && <span className="text-red-400 ml-0.5">*</span>}
      </span>
      {children}
    </label>
  );
}

const inputCls =
  "w-full rounded-lg bg-[#0B0F1A] border border-white/[0.08] px-3 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-[#2563EB]/50 focus:ring-1 focus:ring-[#2563EB]/30 transition-colors";
