"use client";

import { useEffect, useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, X } from "lucide-react";
import { createJob, updateJob } from "@/actions/hr-actions";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { MarkdownEditor } from "@/components/ui/markdown-editor";
import { normalizeSkill } from "@/lib/scoring";

// Values must match the Prisma enums.
const WORK_TYPES = [["full_time", "Full-time"], ["contract", "Contract"], ["freelance", "Freelance"], ["open_source", "Open source"]] as const;
const LEVELS = [["entry", "Entry level"], ["mid", "Mid level"], ["senior", "Senior"], ["staff", "Staff"]] as const;
type WorkType = (typeof WORK_TYPES)[number][0];

type JobFormData = {
  id: string;
  title: string;
  company: string;
  logoUrl: string | null;
  description: string;
  location: string | null;
  salary: string | null;
  difficulty: string;
  workType: WorkType;
  isRemote: boolean;
  expiresAt: string | null;
  skills: string[];
  requirements: string[];
};

/** Reads back what the server writes ("₹8,00,000 - ₹12,00,000"). Anything else is left for the person to re-enter. */
function parseSalary(salary?: string | null) {
  const s = salary?.trim() ?? "";
  const digits = (v?: string) => v?.replace(/\D/g, "") ?? "";
  const range = s.match(/^₹([\d,]+) - ₹([\d,]+)$/);
  if (range) return { min: digits(range[1]), max: digits(range[2]), unread: null };
  const from = s.match(/^From ₹([\d,]+)$/);
  if (from) return { min: digits(from[1]), max: "", unread: null };
  const upTo = s.match(/^Up to ₹([\d,]+)$/);
  if (upTo) return { min: "", max: digits(upTo[1]), unread: null };
  return { min: "", max: "", unread: s || null };
}

export function JobForm({ job, isAdmin }: { /** Omit to post a new role. */ job?: JobFormData; isAdmin: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const errorRef = useRef<HTMLParagraphElement>(null);
  const [workType, setWorkType] = useState<WorkType>(job?.workType ?? "full_time");
  const [publish, setPublish] = useState(true);
  const [skills, setSkills] = useState(job?.skills ?? []);
  const [skill, setSkill] = useState("");
  const [requirements, setRequirements] = useState(job?.requirements.length ? job.requirements : [""]);
  const [logo, setLogo] = useState<{ file: File; preview: string } | null>(null);
  const logoInput = useRef<HTMLInputElement>(null);
  useEffect(() => () => { if (logo) URL.revokeObjectURL(logo.preview); }, [logo]);

  const openSource = workType === "open_source";
  const salary = parseSalary(job?.salary);

  const fail = (message: string) => {
    setError(message);
    requestAnimationFrame(() => errorRef.current?.scrollIntoView({ block: "center", behavior: "smooth" }));
  };

  const addSkills = (value: string) => {
    const next = [...skills];
    for (const s of value.split(",").map((v) => v.trim()).filter(Boolean)) {
      if (!next.some((k) => normalizeSkill(k) === normalizeSkill(s))) next.push(s);
    }
    setSkills(next);
    setSkill("");
    return next;
  };

  const chooseLogo = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return fail("The logo needs to be an image.");
    if (file.size > 2 * 1024 * 1024) return fail("The logo needs to be under 2 MB.");
    setError("");
    setLogo({ file, preview: URL.createObjectURL(file) });
  };

  // onSubmit rather than a form action: an action clears every field when it returns, even
  // when what it returns is an error.
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const [min, max] = [Number(form.get("salaryMin")) || 0, Number(form.get("salaryMax")) || 0];
    if (!openSource && !min && !max) return fail("Paid roles need a pay range. Fill in at least one of the two amounts.");
    if (min && max && min > max) return fail("The lower amount is more than the upper one.");

    // Include a skill that was typed but not added yet.
    form.set("skills", JSON.stringify(skill.trim() ? addSkills(skill) : skills));
    form.set("requirements", JSON.stringify(requirements.map((r) => r.trim()).filter(Boolean)));
    if (!form.get("expiresAt")) form.delete("expiresAt");

    startTransition(async () => {
      setError("");
      if (logo) {
        const upload = new FormData();
        upload.set("logo", logo.file);
        const url = await fetch("/api/upload-logo", { method: "POST", body: upload })
          .then(async (r) => (r.ok ? ((await r.json()) as { logoUrl?: string }).logoUrl : undefined))
          .catch(() => undefined);
        if (!url) return fail("The logo didn't upload. Try again, or remove it and add it later.");
        form.set("logoUrl", url);
      }
      if (job) {
        const res = await updateJob(form);
        if (res && "error" in res && res.error) return fail(res.error);
        toast.success("Saved.");
        router.refresh();
      } else {
        // Goes to Postings by itself when it works.
        const res = await createJob(form);
        if (res?.error) fail(res.error);
      }
    });
  };

  return (
    <form onSubmit={submit} className="space-y-10">
      {job && <input type="hidden" name="jobId" value={job.id} />}

      <Section title="The role">
        <fieldset>
          <legend className="label">Type</legend>
          <div className="flex flex-wrap gap-2">
            {WORK_TYPES.map(([value, label]) => (
              <label key={value} className="chip has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--blue)]" data-active={workType === value}>
                <input type="radio" name="workType" value={value} checked={workType === value} onChange={() => setWorkType(value)} className="sr-only" />
                {label}
              </label>
            ))}
          </div>
          {openSource && <p className="hint">Open source roles don&apos;t need a pay range.</p>}
        </fieldset>
        <Field label="Title" id="job-title">
          <input id="job-title" name="title" required minLength={3} maxLength={120} defaultValue={job?.title} placeholder={openSource ? "React contributor, auth module" : "Senior backend engineer"} className="field" />
        </Field>
        <Field label={openSource ? "Project or organisation" : "Company"} id="job-company">
          <input id="job-company" name="company" required maxLength={100} defaultValue={job?.company} className="field" />
        </Field>
        <Field label="Level" id="job-level" hint="Compared with each candidate's level when they're ranked.">
          <select id="job-level" name="difficulty" required defaultValue={job?.difficulty ?? "mid"} className="field">
            {LEVELS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </Field>
        {!openSource && (
          <div>
            <p className="label">Logo (optional)</p>
            <div className="flex items-center gap-3">
              {(logo || job) && <Avatar square src={logo?.preview ?? job?.logoUrl} name={job?.company} size={56} />}
              <Button type="button" variant="ghost" size="sm" onClick={() => logoInput.current?.click()}>{logo || job?.logoUrl ? "Replace" : "Choose image"}</Button>
              {logo && <button type="button" className="btn btn-plain btn-sm" onClick={() => setLogo(null)}>Undo</button>}
            </div>
            {/* No name: the file is uploaded on its own, not sent with the form. */}
            <input ref={logoInput} type="file" accept="image/*" aria-label="Logo" className="sr-only" tabIndex={-1} onChange={(e) => { chooseLogo(e.target.files?.[0]); e.target.value = ""; }} />
            <p className="hint">Square works best, up to 2 MB.</p>
          </div>
        )}
      </Section>

      <Section title={openSource ? "Where" : "Where and pay"}>
        <Field label={openSource ? "Repository link (optional)" : "Location"} id="job-location">
          <input
            key={openSource ? "repo" : "place"} id="job-location" name="location" maxLength={100} type={openSource ? "url" : "text"}
            defaultValue={openSource === (job?.workType === "open_source") ? job?.location ?? "" : ""}
            placeholder={openSource ? "https://github.com/org/repo" : "Bengaluru"} className="field"
          />
        </Field>
        <Field label="Working from" id="job-remote">
          <select id="job-remote" name="remotePreference" defaultValue={job ? (job.isRemote ? "remote" : "onsite") : openSource ? "remote" : "onsite"} className="field">
            <option value="onsite">On site</option>
            <option value="remote">Remote, or a mix of both</option>
          </select>
        </Field>
        {!openSource && (
          <div>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Pay from (₹)" id="job-min"><input id="job-min" name="salaryMin" type="number" inputMode="numeric" min={0} defaultValue={salary.min} className="field tabular" /></Field>
              <Field label="Up to (₹)" id="job-max"><input id="job-max" name="salaryMax" type="number" inputMode="numeric" min={0} defaultValue={salary.max} className="field tabular" /></Field>
            </div>
            <p className="hint">
              {salary.unread ? `The posting says "${salary.unread}". Enter it as full amounts to save changes. ` : "Fill in one or both, as full amounts. "}
              {workType === "full_time" ? "Candidates read this as yearly pay." : "Say in the description whether it's per hour, per month or for the project."}
            </p>
          </div>
        )}
      </Section>

      <Section title="What you need">
        <div>
          <label className="label" htmlFor="job-skill">Skills</label>
          <div className="flex gap-2">
            <input
              id="job-skill" value={skill} onChange={(e) => setSkill(e.target.value)} placeholder="TypeScript" className="field" autoComplete="off"
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); addSkills(skill); } }}
            />
            <Button type="button" variant="ghost" onClick={() => addSkills(skill)} disabled={!skill.trim()}>Add</Button>
          </div>
          <p className="hint">Candidates are ranked by these first. List the ones you&apos;d actually test for.</p>
          {skills.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-2">
              {skills.map((s) => (
                <li key={s} className="tag gap-1 py-0 pr-0">
                  {s}
                  <button type="button" aria-label={`Remove ${s}`} className="inline-flex h-8 w-8 items-center justify-center text-[var(--muted)] hover:text-[var(--text)]" onClick={() => setSkills(skills.filter((k) => k !== s))}><X className="h-3.5 w-3.5" /></button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <fieldset>
          <legend className="label">Requirements (optional)</legend>
          <div className="space-y-2">
            {requirements.map((r, i) => (
              <div key={i} className="flex gap-1">
                <input aria-label={`Requirement ${i + 1}`} value={r} onChange={(e) => setRequirements(requirements.map((x, j) => (j === i ? e.target.value : x)))} placeholder={i === 0 ? "Has run a service in production" : ""} className="field" />
                {requirements.length > 1 && <button type="button" aria-label={`Remove requirement ${i + 1}`} className="icon-btn" onClick={() => setRequirements(requirements.filter((_, j) => j !== i))}><X className="h-4 w-4" /></button>}
              </div>
            ))}
          </div>
          <button type="button" className="btn btn-plain btn-sm mt-2" onClick={() => setRequirements([...requirements, ""])}><Plus className="h-4 w-4" /> Add another</button>
        </fieldset>
      </Section>

      <Section title="Description">
        <MarkdownEditor
          name="description" required rows={12} defaultValue={job?.description ?? ""} className="rounded-xl border-[var(--border-2)] bg-[var(--surface)] [&>div]:border-[var(--border)] [&>div]:bg-[var(--surface-2)]"
          placeholder={openSource ? "What the project does, what you need help with, and how to contribute." : "What they'll work on, who with, and what a good first few months looks like."}
        />
      </Section>

      <Section title="Timing">
        <Field label="End date (optional)" id="job-expires" hint="The role comes off the job board by itself on this date.">
          <input id="job-expires" name="expiresAt" type="date" defaultValue={job?.expiresAt?.slice(0, 10) ?? ""} className="field sm:max-w-xs" />
        </Field>
        {!job && (
          <label className="flex items-start gap-3">
            <input type="checkbox" name="readyToPublish" value="true" checked={publish} onChange={(e) => setPublish(e.target.checked)} className="mt-1 h-[18px] w-[18px] shrink-0" />
            <span>
              <span className="font-medium">{isAdmin ? "Publish now" : "Send for review now"}</span>
              <span className="block text-sm text-[var(--muted)]">
                {isAdmin ? "It goes on the job board straight away." : "An admin checks it, then it goes on the job board."} Untick to keep it as a draft.
              </span>
            </span>
          </label>
        )}
      </Section>

      <div className="space-y-4 border-t border-[var(--border)] pt-6">
        {error && <p ref={errorRef} role="alert" className="form-error">{error}</p>}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" loading={pending}>{job ? "Save changes" : !publish ? "Save draft" : isAdmin ? "Publish role" : "Send for review"}</Button>
          <Button type="button" variant="ghost" onClick={() => router.push(job ? `/hr/jobs/${job.id}` : "/hr/jobs")} disabled={pending}>{job ? "Back to applicants" : "Cancel"}</Button>
        </div>
      </div>
    </form>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-5">
      <h2 className="section-title">{title}</h2>
      {children}
    </section>
  );
}

function Field({ label, id, hint, children }: { label: string; id: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      {children}
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
}
