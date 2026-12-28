"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { addJobManager, removeJobManager } from "@/actions/hr-actions";
import { Avatar } from "@/components/ui/avatar";
import { Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { IconTile } from "@/components/ui/stat-tile";

type Person = { id: string; name: string | null; email: string | null; image: string | null };

export function JobManagersPanel({ jobId, managers, candidates }: { jobId: string; managers: Person[]; /** Hiring accounts that can still be added. */ candidates: Person[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState("");
  const [pending, startTransition] = useTransition();

  const run = (action: () => Promise<{ error?: string; success?: boolean }>, message: string) =>
    startTransition(async () => {
      const res = await action();
      if (res?.error) return void toast.error(res.error);
      toast.success(message);
      setSelected("");
      router.refresh();
    });

  return (
    <section id="managers" className="panel mt-8 p-5 sm:p-6">
      <div className="flex items-start gap-4">
        <IconTile icon={Users} tone="sun" className="h-12 w-12" />
        <div>
          <h2 className="section-title">Job managers</h2>
          <p className="mt-0.5 max-w-[60ch] text-[var(--muted)]">
            Recruiters who help with this role. They can see applicants and resumes and move people through the stages. They can&apos;t edit or delete the role.
          </p>
        </div>
      </div>
      {managers.length > 0 && (
        <ul className="divide-theme mt-3">
          {managers.map((m) => (
            <li key={m.id} className="flex items-center gap-3 py-3">
              <Avatar src={m.image} name={m.name} size={42} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{m.name ?? "Unnamed"}</p>
                {m.email && <p className="truncate text-sm text-[var(--muted)]">{m.email}</p>}
              </div>
              <Button size="sm" variant="ghost" disabled={pending} aria-label={`Remove ${m.name ?? "manager"}`} onClick={() => run(() => removeJobManager(jobId, m.id), "Manager removed.")}>Remove</Button>
            </li>
          ))}
        </ul>
      )}

      {candidates.length === 0 ? (
        <p className="mt-4 text-sm text-[var(--muted)]">{managers.length ? "Every other hiring account has been added." : "There are no other hiring accounts to add yet."}</p>
      ) : (
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <select className="field sm:max-w-sm" value={selected} onChange={(e) => setSelected(e.target.value)} disabled={pending} aria-label="Hiring account to add">
            <option value="">Choose a recruiter</option>
            {candidates.map((c) => <option key={c.id} value={c.id}>{c.name ?? "Unnamed"}{c.email ? ` (${c.email})` : ""}</option>)}
          </select>
          <Button disabled={!selected || pending} onClick={() => run(() => addJobManager(jobId, selected), "Manager added.")}>Add manager</Button>
        </div>
      )}
    </section>
  );
}
