"use client";

import { useEffect, useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Briefcase, CalendarClock, Check, Circle, FileText, ImagePlus, MapPin, Plus, Sparkles, X, type LucideIcon } from "lucide-react";
import { createJob, updateJob } from "@/actions/hr-actions";
import { Pip } from "@/components/art/pip";
import { JobCard } from "@/components/job/job-card";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { MarkdownEditor } from "@/components/ui/markdown-editor";
import { IconTile, type Tone } from "@/components/ui/stat-tile";
import { normalizeSkill } from "@/lib/scoring";
import { cn } from "@/lib/utils";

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
  createdAt: string;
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

/** The same wording the server saves. */
function salaryText(min: number, max: number) {
  const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;
  return min && max ? `${rupees(min)} - ${rupees(max)}` : min ? `From ${rupees(min)}` : max ? `Up to ${rupees(max)}` : null;
}

export function JobForm({ job, isAdmin, skillIdeas = [] }: { /** Omit to post a new role. */ job?: JobFormData; isAdmin: boolean; /** Skills other roles ask for, commonest first. */ skillIdeas?: string[] }) {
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

  // What the preview card shows. The fields themselves stay uncontrolled.
  const [seen, setSeen] = useState({
    title: job?.title ?? "", company: job?.company ?? "", location: job?.location ?? "", difficulty: job?.difficulty ?? "mid",
    isRemote: job?.isRemote ?? false, min: Number(salary.min) || 0, max: Number(salary.max) || 0, endDate: !!job?.expiresAt,
  });
  const [description, setDescription] = useState(job?.description ?? "");
  const [now] = useState(() => new Date());
  const look = (form: HTMLFormElement) => {
    const f = new FormData(form), text = (k: string) => String(f.get(k) ?? "").trim();
    setSeen({
      title: text("title"), company: text("company"), location: text("location"), difficulty: text("difficulty"),
      isRemote: text("remotePreference") === "remote", min: Number(text("salaryMin")) || 0, max: Number(text("salaryMax")) || 0, endDate: !!text("expiresAt"),
    });
  };
  const chosen = new Set(skills.map(normalizeSkill));
  const ideas = skillIdeas.filter((s) => !chosen.has(normalizeSkill(s)) && (!skill.trim() || s.toLowerCase().includes(skill.trim().toLowerCase()))).slice(0, 10);
  const checks: [boolean, string][] = [
    [seen.title.length >= 3 && !!seen.company, "Title and company"],
    ...(openSource ? [] : [[!!(seen.min || seen.max), "A pay range"] as [boolean, string]]),
    [skills.length >= 3, "At least three skills"],
    [description.trim().length >= 300, "A description of 300 characters or more"],
    [requirements.some((x) => x.trim()), "One requirement or more"],
  ];
  const ready = checks.filter(([done]) => done).length;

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
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(320px,380px)] xl:gap-8">
    {/* The browser restores what was typed when you come back, so look again on focus too. */}
    <form onSubmit={submit} onChange={(e) => look(e.currentTarget)} onFocus={(e) => look(e.currentTarget)} className="min-w-0 space-y-5">
      {job && <input type="hidden" name="jobId" value={job.id} />}

      <Section icon={Briefcase} tone="blue" title="The role" sub="The first thing people read.">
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
              {logo || job?.logoUrl || seen.company ? <Avatar square src={logo?.preview ?? job?.logoUrl} name={seen.company} size={56} /> : <IconTile icon={ImagePlus} className="h-14 w-14 bg-[var(--surface-2)] text-[var(--muted)]" />}
              <Button type="button" variant="ghost" size="sm" onClick={() => logoInput.current?.click()}>{logo || job?.logoUrl ? "Replace" : "Choose image"}</Button>
              {logo && <button type="button" className="btn btn-plain btn-sm" onClick={() => setLogo(null)}>Undo</button>}
            </div>
            {/* No name: the file is uploaded on its own, not sent with the form. */}
            <input ref={logoInput} type="file" accept="image/*" aria-label="Logo" className="sr-only" tabIndex={-1} onChange={(e) => { chooseLogo(e.target.files?.[0]); e.target.value = ""; }} />
            <p className="hint">Square works best, up to 2 MB.</p>
          </div>
        )}
      </Section>

      <Section icon={MapPin} tone="mint" title={openSource ? "Where" : "Where and pay"} sub={openSource ? "Where the work happens." : "People skip roles that don't say."}>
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

      <Section icon={Sparkles} tone="violet" title="What you need" sub="Skills decide who sees this as a match.">
        <div>
          <label className="label" htmlFor="job-skill">Skills</label>
          <div className="flex gap-2">
            <input
              id="job-skill" value={skill} onChange={(e) => setSkill(e.target.value)} placeholder="TypeScript" className="field" autoComplete="off"
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); addSkills(skill); } }}
            />
            <Button type="button" variant="ghost" onClick={() => addSkills(skill)} disabled={!skill.trim()}>Add</Button>
          </div>
          {skills.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-2">
              {skills.map((s) => (
                <li key={s} className="tone-blue inline-flex items-center rounded-full pl-3.5 text-sm font-semibold">
                  {s}
                  <button type="button" aria-label={`Remove ${s}`} className="inline-flex h-9 w-9 items-center justify-center rounded-full opacity-70 hover:opacity-100" onClick={() => setSkills(skills.filter((k) => k !== s))}><X className="h-3.5 w-3.5" /></button>
                </li>
              ))}
            </ul>
          )}
          <p className="hint">Candidates are ranked by these first. List the ones you&apos;d actually test for.</p>
          {ideas.length > 0 && (
            <div className="mt-3">
              <p className="text-sm font-medium">Often asked for on Crew</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {ideas.map((s) => <button key={s} type="button" className="chip h-9 pl-2.5" onClick={() => { setSkills([...skills, s]); setSkill(""); }}><Plus className="h-4 w-4 text-[var(--blue)]" />{s}</button>)}
              </div>
            </div>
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

      <Section icon={FileText} tone="sun" title="Description" sub="Tell people what their days would look like.">
        <MarkdownEditor
          name="description" label="Description" required minLength={20} maxLength={10000} rows={12} defaultValue={job?.description ?? ""} onValueChange={setDescription}
          placeholder={openSource ? "What the project does, what you need help with, and how to contribute." : "What they'll work on, who with, and what a good first few months looks like."}
        />
      </Section>

      <Section icon={CalendarClock} tone="coral" title="Timing" sub="When it goes up, and when it comes down.">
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

      <div className="space-y-4 pt-1">
        {error && <p ref={errorRef} role="alert" className="form-error">{error}</p>}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" loading={pending}>{job ? "Save changes" : !publish ? "Save draft" : isAdmin ? "Publish role" : "Send for review"}</Button>
          <Button type="button" variant="ghost" onClick={() => router.push(job ? `/hr/jobs/${job.id}` : "/hr/jobs")} disabled={pending}>{job ? "Back to applicants" : "Cancel"}</Button>
        </div>
      </div>
    </form>

    <aside aria-label="Preview" className="hidden lg:sticky lg:top-[calc(var(--topbar)+20px)] lg:block">
      <div className="tone-blue relative overflow-hidden rounded-[22px] p-5">
        <div className="flex items-end justify-between gap-2">
          <div className="pb-4">
            <h2 className="section-title">On the job board</h2>
            <p className="mt-0.5 text-sm text-[var(--text-2)]">This changes as you write.</p>
          </div>
          <Pip pose={ready === checks.length ? "celebrate" : "point"} size={92} className="-mb-1 shrink-0" />
        </div>
        <div inert>
          <JobCard
            canSave={false} note={job ? undefined : "Posted today"}
            job={{
              id: job?.id ?? "preview", slug: "preview", title: seen.title || "Your role's title", company: seen.company || (openSource ? "Project" : "Company"), logoUrl: openSource ? null : logo?.preview ?? job?.logoUrl,
              location: seen.location, salary: openSource ? null : salaryText(seen.min, seen.max) ?? salary.unread, difficulty: seen.difficulty, workType, isRemote: seen.isRemote, skills, createdAt: job?.createdAt ? new Date(job.createdAt) : now,
            }}
          />
        </div>
      </div>
      <div className="panel mt-4 p-5">
        <h2 className="font-bold">{ready === checks.length ? "Everything's here" : "What makes it stronger"}</h2>
        <ul className="mt-2.5 space-y-2">
          {checks.map(([done, text]) => (
            <li key={text} className={cn("flex items-center gap-2.5", done ? "font-medium" : "text-[var(--muted)]")}>
              {done ? <Check className="h-[18px] w-[18px] shrink-0 text-[var(--success)]" strokeWidth={2.8} /> : <Circle className="h-[18px] w-[18px] shrink-0 text-[var(--border-2)]" />}
              {text}<span className="sr-only">{done ? " (done)" : " (not yet)"}</span>
            </li>
          ))}
        </ul>
      </div>
    </aside>
    </div>
  );
}

/** One group of questions on its own card. */
function Section({ icon, tone, title, sub, children }: { icon: LucideIcon; tone: Tone; title: string; sub: string; children: ReactNode }) {
  return (
    <section className="panel space-y-5 p-5 sm:p-6">
      <div className="flex items-center gap-3.5">
        <IconTile icon={icon} tone={tone} className="h-12 w-12" />
        <div><h2 className="section-title">{title}</h2><p className="text-[var(--muted)]">{sub}</p></div>
      </div>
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
