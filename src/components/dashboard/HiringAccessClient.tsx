"use client";

import { useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CircleCheck, CircleX, Hourglass } from "lucide-react";
import { submitHiringAccessRequest, type getMyHiringAccessRequest } from "@/actions/hiring-access-actions";
import { Button } from "@/components/ui/button";
import { IconTile } from "@/components/ui/stat-tile";
import { webUrl, withProtocol } from "@/lib/profile-links";
import { formatDate } from "@/lib/utils";

type Request = NonNullable<Awaited<ReturnType<typeof getMyHiringAccessRequest>>>;
const MIN_REASON = 40;

export default function HiringAccessClient({ request }: { request: Request | null }) {
  const [editing, setEditing] = useState(!request);
  return (
    <div className="space-y-6">
      {request && <RequestStatus request={request} editing={editing} onEdit={() => setEditing(true)} />}
      {editing && <RequestForm request={request} onCancel={request ? () => setEditing(false) : undefined} />}
      <p className="text-[var(--muted)]">Looking for a job instead? <Link href="/jobs" className="link">Browse roles</Link>. For anything else, see <Link href="/help" className="link">help</Link>.</p>
    </div>
  );
}

function RequestStatus({ request, editing, onEdit }: { request: Request; editing: boolean; onEdit: () => void }) {
  const reviewed = request.reviewedAt && ` on ${formatDate(request.reviewedAt)}`;
  const website = webUrl(request.companyWebsite);
  const linkedin = webUrl(request.linkedinUrl);
  return (
    <section className="panel p-5 sm:p-6">
      <IconTile icon={request.status === "pending" ? Hourglass : request.status === "approved" ? CircleCheck : CircleX} tone={request.status === "pending" ? "sun" : request.status === "approved" ? "mint" : "coral"} className="mb-4 h-14 w-14 rounded-[18px]" />
      <h2 className="text-xl font-bold tracking-tight">
        {request.status === "pending" ? "Your request is waiting for review" : request.status === "approved" ? "Your request was approved" : "Your request wasn't approved"}
      </h2>
      <p className="mt-1 text-[var(--muted)]">
        {request.status === "pending"
          ? `Sent ${formatDate(request.updatedAt)}. The decision will appear on this page.`
          : request.status === "approved"
            ? `Approved${reviewed ?? ""}, but this account can't post jobs right now. Send the request again if you need access back.`
            : `Reviewed${reviewed ?? ""}. You can change the details and send it again.`}
      </p>
      {request.adminNotes && (
        <div className="tone-sun mt-4 rounded-2xl p-4">
          <p className="text-sm font-bold">Note from the reviewer</p>
          <p className="mt-1 whitespace-pre-line break-words text-[var(--text-2)]">{request.adminNotes}</p>
        </div>
      )}
      {!editing && (
        <>
          <dl className="facts mt-4 border-t border-[var(--border)] pt-2">
            <div><dt>Company</dt><dd>{request.companyName}</dd></div>
            <div><dt>Work email</dt><dd>{request.workEmail}</dd></div>
            {website && <div><dt>Website</dt><dd><a href={website} target="_blank" rel="noopener noreferrer" className="link">{website.replace(/^https?:\/\//, "")}</a></dd></div>}
            {linkedin && <div><dt>LinkedIn</dt><dd><a href={linkedin} target="_blank" rel="noopener noreferrer" className="link">{linkedin.replace(/^https?:\/\/(www\.)?/, "")}</a></dd></div>}
          </dl>
          <p className="border-t border-[var(--border)] pt-3 text-[var(--muted)]">What you&apos;re hiring for</p>
          <p className="mt-1 whitespace-pre-line break-words">{request.reason}</p>
          <Button variant={request.status === "pending" ? "ghost" : "primary"} className="mt-5" onClick={onEdit}>
            {request.status === "pending" ? "Edit request" : "Change and send again"}
          </Button>
        </>
      )}
    </section>
  );
}

function RequestForm({ request, onCancel }: { request: Request | null; onCancel?: () => void }) {
  const router = useRouter();
  const [sending, startSending] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [reason, setReason] = useState(request?.reason ?? "");
  const short = MIN_REASON - reason.trim().length;

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (short > 0) return setError(`Tell us a little more about what you're hiring for: ${short} more ${short === 1 ? "character" : "characters"}.`);
    const data = new FormData(e.currentTarget);
    for (const key of ["companyWebsite", "linkedinUrl"]) data.set(key, withProtocol(String(data.get(key) ?? "")));
    setError(null);
    startSending(async () => {
      try {
        const result = await submitHiringAccessRequest(data);
        if ("error" in result) return setError(result.error);
        toast.success("Request sent");
        router.refresh();
        window.scrollTo({ top: 0 });
      } catch {
        setError("Your request couldn't be sent. Check your connection and try again.");
      }
    });
  };

  return (
    <form onSubmit={submit} className="panel space-y-5 p-5 sm:p-7">
      <h2 className="text-xl font-bold tracking-tight">{request ? "Change your request" : "Who are you hiring for?"}</h2>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="ha-company" className="label">Company</label>
          <input id="ha-company" name="companyName" className="field" required minLength={2} maxLength={120} autoComplete="organization" defaultValue={request?.companyName} />
        </div>
        <div>
          <label htmlFor="ha-email" className="label">Work email</label>
          <input id="ha-email" name="workEmail" type="email" className="field" required maxLength={200} autoComplete="email" placeholder="you@company.com" defaultValue={request?.workEmail} />
        </div>
        <div>
          <label htmlFor="ha-website" className="label">Company website (optional)</label>
          <input id="ha-website" name="companyWebsite" className="field" inputMode="url" autoCapitalize="none" maxLength={290} placeholder="company.com" defaultValue={request?.companyWebsite ?? ""} />
        </div>
        <div>
          <label htmlFor="ha-linkedin" className="label">LinkedIn page (optional)</label>
          <input id="ha-linkedin" name="linkedinUrl" className="field" inputMode="url" autoCapitalize="none" maxLength={290} placeholder="linkedin.com/company/name" defaultValue={request?.linkedinUrl ?? ""} />
        </div>
      </div>
      <div>
        <label htmlFor="ha-reason" className="label">What are you hiring for?</label>
        <textarea id="ha-reason" name="reason" className="field-area" rows={6} required maxLength={3000} aria-describedby="ha-reason-hint" value={reason} onChange={(e) => setReason(e.target.value)} />
        <p id="ha-reason-hint" className="hint">The roles, how many people, and your part in hiring. At least {MIN_REASON} characters.</p>
      </div>
      {request?.status === "pending" && <p className="text-sm text-[var(--muted)]">Sending again replaces the request you already have.</p>}
      {error && <p role="alert" className="form-error">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" loading={sending}>{request ? "Send again" : "Send request"}</Button>
        {onCancel && <Button type="button" variant="ghost" disabled={sending} onClick={onCancel}>Cancel</Button>}
      </div>
    </form>
  );
}
