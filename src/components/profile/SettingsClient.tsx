"use client";

import { useState, useSyncExternalStore, useTransition, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { unstable_rethrow, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { Briefcase, Download, Moon, Palette, Sun, Trash2, UserRound, type LucideIcon } from "lucide-react";
import { updateUserField } from "@/actions/profile-actions";
import { deleteAccount, updateAccountEmail } from "@/actions/update-account";
import { Button } from "@/components/ui/button";
import { IconTile, type Tone } from "@/components/ui/stat-tile";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

type Role = "candidate" | "hr" | "admin";
const ROLE = { candidate: "Developer", hr: "Hiring", admin: "Admin" } as const;
const FAILED = "That couldn't be saved. Check your connection and try again.";

export function SettingsClient({ name, email, role, githubUsername, memberSince, returnTo }: {
  name: string;
  email: string;
  role: Role;
  githubUsername: string | null;
  memberSince: string;
  /** Where the person was before being sent here to add something. */
  returnTo: string | null;
}) {
  return (
    <div className="space-y-6">
      <section className="panel p-5 sm:p-6">
        <div className="mb-5 flex items-center gap-3.5"><IconTile icon={UserRound} tone="blue" /><h2 className="section-title">Account</h2></div>
        <div className="space-y-5">
          <SaveField
            key={`name-${name}`}
            id="name" label="Name" initial={name} returnTo={returnTo} autoComplete="name" maxLength={100}
            save={async (value) => {
              const result = await updateUserField("name", value);
              return result.success ? null : result.error?.replace(/^name: /, "") ?? FAILED;
            }}
          />
          <SaveField
            key={`email-${email}`}
            id="email" label="Contact email" type="email" initial={email} returnTo={returnTo} autoComplete="email" maxLength={320}
            hint={role !== "candidate" ? undefined : email ? "Application updates go here. Hiring teams you apply to can see it." : "You don't have one yet, and you need one to apply. Application updates go here, and hiring teams you apply to can see it."}
            save={async (value) => {
              const data = new FormData();
              data.set("email", value);
              const result = await updateAccountEmail(data);
              return "error" in result ? result.error : null;
            }}
          />
        </div>
        <dl className="facts mt-5 border-t border-[var(--border)] pt-2">
          <div><dt>Account type</dt><dd>{ROLE[role]}</dd></div>
          {githubUsername && <div><dt>Signs in with GitHub</dt><dd>@{githubUsername}</dd></div>}
          <div><dt>Member since</dt><dd>{memberSince}</dd></div>
        </dl>
      </section>

      <section className="panel flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
        <div className="flex items-center gap-3.5"><IconTile icon={Palette} tone="sun" /><h2 className="section-title">Theme</h2></div>
        <ThemeChoice />
      </section>

      {role === "candidate" && (
        <Row icon={Briefcase} tone="violet" title="Hiring for a team?" action={<Link href="/hiring-access" className="btn btn-ghost">Hiring access</Link>}>
          Ask to turn this account into a hiring account.
        </Row>
      )}

      <Row icon={Download} tone="mint" title="Your data" action={<a href="/api/export" download className="btn btn-ghost">Download</a>}>
        {role === "candidate" ? "Your account, profile, applications and saved jobs in one JSON file." : "Your account and the jobs you posted in one JSON file."}
      </Row>

      <Row icon={Trash2} tone="coral" title="Delete account" action={<DeleteAccount role={role} />}>
        {role === "candidate" ? "Removes your profile, resume and applications for good." : "Removes your account for good. Jobs you own have to be transferred first."}
      </Row>
    </div>
  );
}

function Row({ icon, tone, title, action, children }: { icon: LucideIcon; tone: Tone; title: string; action: ReactNode; children: ReactNode }) {
  return (
    <section className="panel flex flex-wrap items-center justify-between gap-4 p-5 sm:flex-nowrap sm:p-6">
      <div className="flex min-w-0 items-start gap-3.5">
        <IconTile icon={icon} tone={tone} />
        <div className="min-w-0">
          <h2 className="section-title">{title}</h2>
          <p className="mt-1 text-[var(--muted)]">{children}</p>
        </div>
      </div>
      <div className="shrink-0 max-sm:pl-[58px]">{action}</div>
    </section>
  );
}

/** One field with its own save button, which appears once the value has changed. */
function SaveField({ id, label, type = "text", initial, hint, returnTo, save, autoComplete, maxLength }: {
  id: string;
  label: string;
  type?: "text" | "email";
  initial: string;
  hint?: string;
  returnTo: string | null;
  save: (value: string) => Promise<string | null>;
  autoComplete: string;
  maxLength: number;
}) {
  const router = useRouter();
  const [value, setValue] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();
  const changed = value.trim() !== initial;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!changed) return;
    setError(null);
    startSaving(async () => {
      try {
        const failure = await save(value.trim());
        if (failure) return setError(failure);
        toast.success(`${label} saved`);
        if (returnTo) router.push(returnTo);
        router.refresh();
      } catch (err) {
        unstable_rethrow(err);
        setError(FAILED);
      }
    });
  };

  return (
    <form onSubmit={submit}>
      <label htmlFor={`settings-${id}`} className="label">{label}</label>
      <div className="flex gap-2">
        <input
          id={`settings-${id}`} type={type} required className="field min-w-0 flex-1" value={value} autoComplete={autoComplete} maxLength={maxLength}
          aria-invalid={!!error} aria-describedby={error ? `settings-${id}-error` : undefined}
          onChange={(e) => { setValue(e.target.value); setError(null); }}
        />
        {changed && <Button type="submit" loading={saving}>Save</Button>}
      </div>
      {error ? <p id={`settings-${id}-error`} role="alert" className="form-error mt-2">{error}</p> : hint && <p className="hint">{hint}</p>}
    </form>
  );
}

const noop = () => () => {};

function ThemeChoice() {
  const { resolvedTheme, setTheme } = useTheme();
  // The theme is only known in the browser, so nothing is marked in the server's HTML.
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  return (
    <div className="flex gap-2" role="group" aria-label="Theme">
      {(["light", "dark"] as const).map((t) => (
        <button key={t} type="button" className="chip" aria-pressed={mounted && resolvedTheme === t} onClick={() => setTheme(t)}>
          {t === "light" ? <><Sun className="h-4 w-4" />Light</> : <><Moon className="h-4 w-4" />Dark</>}
        </button>
      ))}
    </div>
  );
}

function DeleteAccount({ role }: { role: Role }) {
  const [error, setError] = useState<string | null>(null);
  const [deleting, startDeleting] = useTransition();

  const confirm = () => {
    setError(null);
    startDeleting(async () => {
      try {
        const result = await deleteAccount();
        if (result?.error) setError(result.error);
      } catch (err) {
        unstable_rethrow(err); // the redirect after a successful delete
        setError("Your account couldn't be deleted. Check your connection and try again.");
      }
    });
  };

  return (
    <Dialog onOpenChange={() => setError(null)}>
      <DialogTrigger className="btn btn-ghost text-[var(--danger)]">Delete account</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete your account?</DialogTitle>
          <DialogDescription>
            {role === "candidate"
              ? "Your profile, resume, saved jobs and every application are deleted. Hiring teams lose access to them too. This can't be undone."
              : "Your account is deleted and you're signed out. This can't be undone."}
          </DialogDescription>
        </DialogHeader>
        {error && <p role="alert" className="form-error">{error}</p>}
        <DialogFooter>
          <DialogClose className="btn btn-ghost" disabled={deleting}>Keep account</DialogClose>
          <Button variant="danger" loading={deleting} onClick={confirm}>Delete account</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
