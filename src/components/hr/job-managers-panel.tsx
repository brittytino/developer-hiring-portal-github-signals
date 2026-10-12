"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { toast } from "sonner";
import { UserPlus, X, Users } from "lucide-react";
import { addJobManager, removeJobManager } from "@/actions/hr-actions";
import { HelpTip } from "@/components/ui/help-tip";

type Person = { id: string; name: string | null; email: string | null; image: string | null };

function PersonAvatar({ person }: { person: Person }) {
  return person.image ? (
    <Image src={person.image} alt="" width={32} height={32} className="h-8 w-8 rounded-full object-cover ring-1 ring-[var(--border)]" />
  ) : (
    <div className="h-8 w-8 rounded-full bg-gradient-to-br from-[var(--blue)] to-[var(--accent)] flex items-center justify-center text-white text-xs font-bold">
      {person.name?.[0]?.toUpperCase() ?? "?"}
    </div>
  );
}

export function JobManagersPanel({
  jobId,
  managers,
  candidates,
}: {
  jobId: string;
  managers: Person[];
  /** HR accounts that can still be added. */
  candidates: Person[];
}) {
  const router = useRouter();
  const [selected, setSelected] = useState("");
  const [pending, startTransition] = useTransition();

  const run = (fn: () => Promise<{ error?: string; success?: boolean }>, ok: string) =>
    startTransition(async () => {
      const res = await fn();
      if (res?.error) {
        toast.error(res.error);
        return;
      }
      toast.success(ok);
      setSelected("");
      router.refresh();
    });

  return (
    <section id="managers" className="panel p-5 md:p-6 mt-6 scroll-mt-24">
      <div className="flex items-start justify-between gap-4 mb-1">
        <div>
          <h3 className="text-[15px] font-semibold text-[var(--text)] flex items-center gap-1.5">
            Job managers
            <HelpTip title="Job managers">
              <p>Share this job with teammates. Managers see it in their My Jobs as &ldquo;Shared with you&rdquo;.</p>
              <p><b>They can:</b> view applicants, profiles and resumes, export the list, and move applicants through stages (the candidate gets an email at each step).</p>
              <p><b>They can&apos;t:</b> edit, close or delete the job, or add other managers.</p>
            </HelpTip>
          </h3>
          <p className="text-[13px] text-[var(--muted)] mt-0.5">
            Managers can view applicants, open their profiles and resumes, and update application
            status. They can&apos;t edit or delete this job.
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-col sm:flex-row gap-2">
        <select
          className="field sm:max-w-sm"
          value={selected}
          onChange={(e) => setSelected(e.target.value)}
          disabled={pending || candidates.length === 0}
          aria-label="Choose an HR account"
        >
          <option value="">
            {candidates.length === 0 ? "No other HR accounts available" : "Choose an HR account…"}
          </option>
          {candidates.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name ?? "Unnamed"}{c.email ? ` — ${c.email}` : ""}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="btn btn-primary"
          disabled={!selected || pending}
          onClick={() => run(() => addJobManager(jobId, selected), "Manager added")}
        >
          <UserPlus className="h-4 w-4" />
          Add manager
        </button>
      </div>

      <div className="mt-5">
        {managers.length === 0 ? (
          <div className="flex items-center gap-3 rounded-xl border border-dashed border-[var(--border-2)] px-4 py-3 text-[13px] text-[var(--muted)]">
            <Users className="h-4 w-4 shrink-0" />
            No managers yet. Only the job owner and admins can see this job&apos;s applicants.
          </div>
        ) : (
          <ul className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)]">
            {managers.map((m) => (
              <li key={m.id} className="flex items-center gap-3 px-4 py-3">
                <PersonAvatar person={m} />
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-semibold text-[var(--text)] truncate">{m.name ?? "Unnamed"}</p>
                  {m.email && <p className="text-[12px] text-[var(--muted)] truncate">{m.email}</p>}
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={pending}
                  onClick={() => run(() => removeJobManager(jobId, m.id), "Manager removed")}
                  aria-label={`Remove ${m.name ?? "manager"}`}
                >
                  <X className="h-3.5 w-3.5" />
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
