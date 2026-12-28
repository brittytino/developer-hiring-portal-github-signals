"use client";

import { useEffect, useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { saveJobAlert } from "@/actions/alert-actions";
import { countAlertMatches } from "@/actions/alert-preview";
import { hasRules, LEVELS, MAX_ALERT_SKILLS, NO_RULES, suggestName, WORK_TYPES, type AlertRules } from "@/components/alerts/rules";
import { SkillsInput } from "@/components/profile/skills-input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { difficultyLabel, workTypeLabel } from "@/lib/utils";

/** The dialog lives in the address (?new=1 or ?edit=id), so other screens can link to it and Back closes it. */
export function openAlertDialog(target: { edit: string } | "new") {
  window.history.pushState(null, "", target === "new" ? "/alerts?new=1" : `/alerts?edit=${encodeURIComponent(target.edit)}`);
}

export function NewAlertButton({ className, children }: { className?: string; children: ReactNode }) {
  return <button type="button" className={className} onClick={() => openAlertDialog("new")}>{children}</button>;
}

export function AlertDialog({ alerts, prefill, suggestions }: { alerts: (AlertRules & { id: string })[]; prefill: AlertRules; suggestions: string[] }) {
  const params = useSearchParams();
  const editing = alerts.find((a) => a.id === params.get("edit"));
  const isNew = params.get("new") === "1";
  // Only an address that arrived with filters is prefilled; the button on this page starts empty.
  const fromBoard = isNew && params.size > 1;
  const dirty = useRef(false);
  const close = () => {
    dirty.current = false;
    window.history.replaceState(null, "", "/alerts");
  };
  return (
    <Dialog open={isNew || !!editing} onOpenChange={(open) => !open && close()}>
      <DialogContent
        className="gap-0 overflow-hidden p-0 sm:max-w-[36rem] sm:p-0"
        onInteractOutside={(e) => dirty.current && e.preventDefault()}
        onOpenAutoFocus={(e) => { e.preventDefault(); (e.currentTarget as HTMLElement).focus(); }}
      >
        <DialogHeader className="border-b border-[var(--border)] px-5 py-5 pr-14 sm:px-7">
          <DialogTitle>{editing ? "Edit alert" : "New job alert"}</DialogTitle>
          <DialogDescription>A role has to meet every rule you set. Leave out what doesn&apos;t matter.</DialogDescription>
        </DialogHeader>
        <AlertForm key={editing?.id ?? "new"} id={editing?.id} initial={editing ?? (fromBoard ? prefill : NO_RULES)} suggestions={suggestions} onDirty={() => { dirty.current = true; }} onDone={close} />
      </DialogContent>
    </Dialog>
  );
}

function AlertForm({ id, initial, suggestions, onDirty, onDone }: { id?: string; initial: AlertRules; suggestions: string[]; onDirty: () => void; onDone: () => void }) {
  const router = useRouter();
  const [rules, setRules] = useState<AlertRules>({ ...initial });
  const [error, setError] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();
  const auto = suggestName(rules);
  const ready = hasRules(rules);
  const set = (patch: Partial<AlertRules>) => { onDirty(); setError(null); setRules((r) => ({ ...r, ...patch })); };
  const { query, skills, difficulty, workType, remoteOnly } = rules;
  const payload = { query, skills, difficulty: (difficulty || null) as "mid" | null, workType: (workType || null) as "contract" | null, remoteOnly };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!ready) return setError("Choose at least one rule, or you'd be told about every role.");
    startSaving(async () => {
      try {
        const result = await saveJobAlert({ name: rules.name.trim() || auto, ...payload }, id);
        if ("error" in result) return setError(result.error);
        toast.success(id ? "Alert saved" : "Alert is on");
        onDone();
        router.refresh();
      } catch {
        setError("The alert couldn't be saved. Check your connection and try again.");
      }
    });
  };

  return (
    <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 space-y-7 overflow-y-auto overscroll-contain px-5 py-6 sm:px-7">
        <div>
          <label htmlFor="alert-skills" className="label">Skills</label>
          <SkillsInput id="alert-skills" value={skills} max={MAX_ALERT_SKILLS} suggestions={suggestions} onChange={(s) => set({ skills: s.map((x) => x.slice(0, 40)) })} />
          <p className="hint">A role needs at least one of these.</p>
        </div>
        <Choice label="Level" options={LEVELS} name={difficultyLabel} value={difficulty} onChange={(v) => set({ difficulty: v })} />
        <Choice label="Kind of work" options={WORK_TYPES} name={workTypeLabel} value={workType} onChange={(v) => set({ workType: v })} />
        <label className="flex items-center justify-between gap-4 rounded-2xl bg-[var(--surface-2)] p-4 font-semibold">
          Remote roles only
          <input type="checkbox" className="h-5 w-5 shrink-0" checked={remoteOnly} onChange={(e) => set({ remoteOnly: e.target.checked })} />
        </label>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="alert-query" className="label">Must mention (optional)</label>
            <input id="alert-query" className="field" maxLength={80} value={query} onChange={(e) => set({ query: e.target.value })} placeholder="payments" />
            <p className="hint">A company, title or word from the description.</p>
          </div>
          <div>
            <label htmlFor="alert-name" className="label">Name (optional)</label>
            <input id="alert-name" className="field" maxLength={60} value={rules.name} onChange={(e) => set({ name: e.target.value })} placeholder={auto || "Dream job"} />
          </div>
        </div>
      </div>
      <div className="border-t border-[var(--border)] px-5 pb-[calc(16px+env(safe-area-inset-bottom,0px))] pt-4 sm:px-7">
        {error
          ? <p role="alert" className="form-error mb-3">{error}</p>
          : <p className="mb-3 text-[0.9375rem] font-medium text-[var(--text-2)]" aria-live="polite">{ready ? <LiveCount payload={payload} /> : "Choose at least one rule."}</p>}
        <div className="flex gap-2 sm:justify-end">
          <DialogClose className="btn btn-ghost flex-1 sm:flex-none" disabled={saving}>Cancel</DialogClose>
          <Button type="submit" loading={saving} className="flex-1 sm:flex-none">{id ? "Save" : "Create alert"}</Button>
        </div>
      </div>
    </form>
  );
}

/** Counts open roles a moment after the rules stop changing. */
function LiveCount({ payload }: { payload: Parameters<typeof countAlertMatches>[0] }) {
  const key = JSON.stringify(payload);
  const [result, setResult] = useState<{ key: string; count: number | null } | null>(null);
  useEffect(() => {
    let stale = false;
    const timer = setTimeout(async () => {
      const count = await countAlertMatches(JSON.parse(key)).catch(() => null);
      if (!stale) setResult({ key, count });
    }, 350);
    return () => { stale = true; clearTimeout(timer); };
  }, [key]);
  if (result?.key !== key) return <>Counting open roles</>;
  if (result.count === null) return <>You&apos;ll hear when a matching role goes live.</>;
  return <>{result.count === 0 ? "No open role matches yet. You'll hear when one does." : `${result.count} open ${result.count === 1 ? "role matches" : "roles match"} this now.`}</>;
}

/** Pick one, or tap it again to clear it. */
function Choice({ label, options, name, value, onChange }: { label: string; options: string[]; name: (v: string) => string; value: string; onChange: (v: string) => void }) {
  return (
    <fieldset>
      <legend className="label">{label}</legend>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="chip" aria-pressed={!value} onClick={() => onChange("")}>Any</button>
        {options.map((o) => <button key={o} type="button" className="chip" aria-pressed={value === o} onClick={() => onChange(value === o ? "" : o)}>{name(o)}</button>)}
      </div>
    </fieldset>
  );
}
