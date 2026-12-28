"use client";

import { useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { CandidateProfile } from "@prisma/client";
import { toast } from "sonner";
import { Briefcase, Link2, ListChecks, UserRound, type LucideIcon } from "lucide-react";
import { updateProfileMultiple, updateUserField } from "@/actions/profile-actions";
import { SkillsInput } from "@/components/profile/skills-input";
import { Button } from "@/components/ui/button";
import { IconTile, type Tone } from "@/components/ui/stat-tile";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { skillNames } from "@/lib/scoring";
import { withProtocol } from "@/lib/profile-links";

export type EditableProfile = Pick<
  CandidateProfile,
  | "bio" | "location" | "primaryRole" | "experienceLevel" | "yearsExperience" | "company" | "degree" | "graduationYear"
  | "availability" | "remotePreference" | "portfolioUrl" | "websiteUrl" | "linkedinUrl" | "twitterUrl" | "githubUsername" | "skills" | "topLanguages"
>;

const LEVELS = [["junior", "Junior"], ["mid", "Mid level"], ["senior", "Senior"], ["staff", "Staff or lead"], ["principal", "Principal"]] as const;
const AVAILABILITY = ["Open to work", "Available for Opportunities", "Open to Offers", "Not Looking"];
const LINKS = [
  ["portfolioUrl", "Portfolio", "https://yourname.dev"],
  ["linkedinUrl", "LinkedIn", "https://linkedin.com/in/yourname"],
  ["websiteUrl", "Website or blog", "https://"],
  ["twitterUrl", "X (Twitter)", "https://x.com/yourname"],
] as const;

function setEditParam(field: string | null) {
  const url = new URL(window.location.href);
  if (field) url.searchParams.set("edit", field);
  else url.searchParams.delete("edit");
  // Opening adds a history entry, so the phone's back button closes the sheet.
  window.history[field ? "pushState" : "replaceState"](null, "", url);
}

/** Opens the edit dialog. `field` puts the cursor in that field. */
export function EditProfileButton({ field = "1", className, children }: { field?: string; className?: string; children: ReactNode }) {
  return <button type="button" className={className} onClick={() => setEditParam(field)}>{children}</button>;
}

/** The profile form. Open whenever the address has `?edit=`, so any page can link straight to it. */
export function FullProfileEditModal({ name, profile }: { name: string; profile: EditableProfile | null }) {
  const edit = useSearchParams().get("edit");
  const dirty = useRef(false);
  const close = () => {
    dirty.current = false;
    setEditParam(null);
  };
  return (
    <Dialog open={edit !== null} onOpenChange={(open) => !open && close()}>
      <DialogContent
        className="gap-0 overflow-hidden p-0 sm:max-w-[38rem] sm:p-0"
        // A stray tap outside shouldn't throw away what was typed.
        onInteractOutside={(e) => dirty.current && e.preventDefault()}
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          const target = edit && edit !== "1" ? document.getElementById(`edit-${edit}`) : null;
          if (target) target.focus();
          else (e.currentTarget as HTMLElement).focus();
        }}
      >
        <DialogHeader className="border-b border-[var(--border)] px-5 py-5 pr-14 sm:px-7">
          <DialogTitle>Edit profile</DialogTitle>
          <DialogDescription>Hiring teams read this when you apply.</DialogDescription>
        </DialogHeader>
        <EditForm name={name} profile={profile} onDirty={() => { dirty.current = true; }} onDone={close} />
      </DialogContent>
    </Dialog>
  );
}

function EditForm({ name, profile, onDirty, onDone }: { name: string; profile: EditableProfile | null; onDirty: () => void; onDone: () => void }) {
  const router = useRouter();
  const [saving, startSaving] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    name,
    bio: profile?.bio ?? "",
    location: profile?.location ?? "",
    availability: profile?.availability ?? "",
    primaryRole: profile?.primaryRole ?? "",
    experienceLevel: (profile?.experienceLevel ?? "") as string,
    yearsExperience: profile?.yearsExperience?.toString() ?? "",
    remotePreference: (profile?.remotePreference ?? "") as string,
    company: profile?.company ?? "",
    degree: profile?.degree ?? "",
    graduationYear: profile?.graduationYear ?? "",
    portfolioUrl: profile?.portfolioUrl ?? "",
    websiteUrl: profile?.websiteUrl ?? "",
    linkedinUrl: profile?.linkedinUrl ?? "",
    twitterUrl: profile?.twitterUrl ?? "",
  });
  const [skills, setSkills] = useState(() => skillNames(profile?.skills));

  type Key = keyof typeof form;
  const bind = (key: Key) => ({
    id: `edit-${key}`,
    name: key,
    value: form[key],
    onChange: (e: { target: { value: string } }) => {
      onDirty();
      setForm((f) => ({ ...f, [key]: e.target.value }));
    },
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    startSaving(async () => {
      try {
        if (form.name.trim() !== name) {
          const result = await updateUserField("name", form.name);
          if (!result.success) return setError(result.error?.replace(/^name: /, "") ?? "Your name couldn't be saved.");
        }
        const { name: _name, ...fields } = form;
        void _name;
        const result = await updateProfileMultiple({
          ...fields,
          experienceLevel: form.experienceLevel || null,
          remotePreference: form.remotePreference || null,
          yearsExperience: form.yearsExperience === "" ? null : Number(form.yearsExperience),
          ...Object.fromEntries(LINKS.map(([key]) => [key, withProtocol(form[key])])),
          skills,
        });
        if (!result.success) {
          // The server names the column; show the field's label instead.
          const message = result.error ?? "Your profile couldn't be saved.";
          return setError(message.replace(/^(\w+): /, (_, key: string) => {
            const label = document.querySelector(`label[for="edit-${key}"]`)?.textContent;
            return label ? `${label}: ` : "";
          }));
        }
        toast.success("Profile saved");
        onDone();
        router.refresh();
      } catch {
        setError("Your profile couldn't be saved. Check your connection and try again.");
      }
    });
  };

  const availability = form.availability && !AVAILABILITY.includes(form.availability) ? [form.availability, ...AVAILABILITY] : AVAILABILITY;

  return (
    <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 space-y-9 overflow-y-auto overscroll-contain px-5 py-6 sm:px-7">
        <Group title="About you" icon={UserRound} tone="blue">
          <Field id="name" label="Name"><input className="field" required maxLength={100} autoComplete="name" {...bind("name")} /></Field>
          <Field id="location" label="Location"><input className="field" maxLength={120} placeholder="Bengaluru, India" {...bind("location")} /></Field>
          <Field id="bio" label="Bio" wide hint="What you build, what you're good at, and what you want next.">
            <textarea className="field-area" rows={5} maxLength={2000} {...bind("bio")} />
          </Field>
        </Group>

        <Group title="Work" icon={Briefcase} tone="violet">
          <Field id="primaryRole" label="Role you want"><input className="field" maxLength={120} placeholder="Backend engineer" {...bind("primaryRole")} /></Field>
          <Field id="availability" label="Availability">
            <select className="field" {...bind("availability")}>
              <option value="">Not set</option>
              {availability.map((a) => <option key={a} value={a}>{a.charAt(0) + a.slice(1).toLowerCase()}</option>)}
            </select>
          </Field>
          <Field id="experienceLevel" label="Experience level">
            <select className="field" {...bind("experienceLevel")}>
              <option value="">Not set</option>
              {LEVELS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </Field>
          <Field id="yearsExperience" label="Years of experience"><input className="field" type="number" inputMode="numeric" min={0} max={60} step={1} {...bind("yearsExperience")} /></Field>
          <Field id="remotePreference" label="Where you want to work">
            <select className="field" {...bind("remotePreference")}>
              <option value="">Not set</option>
              <option value="remote">Remote</option>
              <option value="hybrid">Hybrid</option>
              <option value="onsite">On site</option>
            </select>
          </Field>
          <Field id="company" label="Current company or college"><input className="field" maxLength={120} {...bind("company")} /></Field>
          <Field id="degree" label="Degree"><input className="field" maxLength={120} placeholder="B.Tech, Computer Science" {...bind("degree")} /></Field>
          <Field id="graduationYear" label="Graduation year"><input className="field" inputMode="numeric" maxLength={10} {...bind("graduationYear")} /></Field>
        </Group>

        <Group title="Skills" icon={ListChecks} tone="mint">
          <Field id="skills" label="Your skills" wide hint="Skills are matched against what each role asks for. Add at least three.">
            <SkillsInput id="edit-skills" value={skills} onChange={(s) => { onDirty(); setSkills(s); }} suggestions={profile?.topLanguages} />
          </Field>
        </Group>

        <Group title="Links" icon={Link2} tone="sun">
          {LINKS.map(([key, label, placeholder]) => (
            <Field key={key} id={key} label={label}>
              <input className="field" inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={290} placeholder={placeholder} {...bind(key)} />
            </Field>
          ))}
          {profile?.githubUsername && (
            <p className="hint mt-0 sm:col-span-2">GitHub is linked to @{profile.githubUsername}, the account you sign in with.</p>
          )}
        </Group>
      </div>

      <div className="border-t border-[var(--border)] px-5 pb-[calc(16px+env(safe-area-inset-bottom,0px))] pt-4 sm:px-7">
        {error && <p role="alert" className="form-error mb-3">{error}</p>}
        <div className="flex gap-2 sm:justify-end">
          <DialogClose className="btn btn-ghost flex-1 sm:flex-none" disabled={saving}>Cancel</DialogClose>
          <Button type="submit" loading={saving} className="flex-1 sm:flex-none">Save</Button>
        </div>
      </div>
    </form>
  );
}

function Group({ title, icon, tone, children }: { title: string; icon: LucideIcon; tone: Tone; children: ReactNode }) {
  return (
    <section>
      <div className="mb-4 flex items-center gap-3"><IconTile icon={icon} tone={tone} className="h-10 w-10 rounded-[13px]" /><h3 className="section-title">{title}</h3></div>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

function Field({ id, label, hint, wide, children }: { id: string; label: string; hint?: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={wide ? "sm:col-span-2" : undefined}>
      <label htmlFor={`edit-${id}`} className="label">{label}</label>
      {children}
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
}
