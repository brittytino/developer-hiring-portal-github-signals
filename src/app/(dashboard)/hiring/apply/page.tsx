import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { submitHiringAccessRequest, getMyHiringAccessRequest } from "@/actions/hiring-access-actions";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Apply for Hiring Access",
  description: "Request verified hiring-team access to post roles and manage applicants.",
  robots: { index: false, follow: false },
};

function statusText(status: "pending" | "approved" | "rejected") {
  if (status === "pending") return "Under Review";
  if (status === "approved") return "Approved";
  return "Rejected";
}

function statusVariant(status: "pending" | "approved" | "rejected"): "warning" | "success" | "danger" {
  if (status === "pending") return "warning";
  if (status === "approved") return "success";
  return "danger";
}

export default async function HiringAccessPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  if (session.user.role === "hr" || session.user.role === "admin") {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="panel p-7">
          <h1 className="text-2xl font-bold" style={{ color: "var(--text)" }}>
            Hiring access is already enabled
          </h1>
          <p className="mt-2 text-sm" style={{ color: "var(--muted-2)" }}>
            Your account has posting and applicant-management permissions.
          </p>
          <div className="mt-5 flex gap-3">
            <Link href="/hr/jobs" className="btn btn-primary">Manage Jobs</Link>
            <Link href="/hr/dashboard" className="btn btn-ghost">Open Hiring Dashboard</Link>
          </div>
        </div>
      </div>
    );
  }

  let existing: Awaited<ReturnType<typeof getMyHiringAccessRequest>> = null;
  let loadError: string | null = null;

  try {
    existing = await getMyHiringAccessRequest();
  } catch (err) {
    console.error("[hiring] load request failed", err);
    loadError = "Hiring access setup is still initializing. Please refresh in a moment.";
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="page-title">Apply for Hiring Team Access</h1>
        <p className="page-sub">
          One GitHub login powers both candidate and hiring workflows. Hiring access is granted after manual admin verification.
        </p>
      </div>

      {loadError && (
        <div className="rounded-xl border px-4 py-3 text-sm" style={{ borderColor: "var(--border)", background: "var(--surface-2)", color: "var(--muted-2)" }}>
          {loadError}
        </div>
      )}

      {existing && (
        <div className="panel p-5 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider" style={{ color: "var(--muted-2)" }}>
              Current Request Status
            </h2>
            <Badge variant={statusVariant(existing.status)}>{statusText(existing.status)}</Badge>
          </div>
          <p className="text-sm" style={{ color: "var(--muted-2)" }}>
            Submitted for <span style={{ color: "var(--text)" }}>{existing.companyName}</span> on {new Date(existing.createdAt).toLocaleDateString()}.
          </p>
          {existing.adminNotes && (
            <div className="rounded-xl border px-4 py-3 text-sm" style={{ borderColor: "var(--border)", background: "var(--surface-2)", color: "var(--text-2)" }}>
              <p className="font-semibold mb-1" style={{ color: "var(--text)" }}>Admin note</p>
              <p>{existing.adminNotes}</p>
            </div>
          )}
          <p className="text-xs" style={{ color: "var(--muted)" }}>
            You can update and resubmit this form. Each resubmission moves your request back to review.
          </p>
        </div>
      )}

      <div className="panel p-6">
        <h2 className="text-lg font-bold mb-2" style={{ color: "var(--text)" }}>Verification Form</h2>
        <p className="text-sm mb-5" style={{ color: "var(--muted-2)" }}>
          We review every request manually to protect candidate trust and prevent fake job postings.
        </p>

        <form action={submitHiringAccessRequest} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium" style={{ color: "var(--text)" }}>Company Name</label>
              <input
                name="companyName"
                required
                defaultValue={existing?.companyName ?? ""}
                placeholder="Acme Labs"
                className="field mt-1"
              />
            </div>
            <div>
              <label className="text-sm font-medium" style={{ color: "var(--text)" }}>Work Email</label>
              <input
                name="workEmail"
                type="email"
                required
                defaultValue={existing?.workEmail ?? session.user.email ?? ""}
                placeholder="you@company.com"
                className="field mt-1"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium" style={{ color: "var(--text)" }}>Company Website</label>
              <input
                name="companyWebsite"
                type="url"
                defaultValue={existing?.companyWebsite ?? ""}
                placeholder="https://company.com"
                className="field mt-1"
              />
            </div>
            <div>
              <label className="text-sm font-medium" style={{ color: "var(--text)" }}>Company LinkedIn</label>
              <input
                name="linkedinUrl"
                type="url"
                defaultValue={existing?.linkedinUrl ?? ""}
                placeholder="https://linkedin.com/company/..."
                className="field mt-1"
              />
            </div>
          </div>

          <div>
            <label className="text-sm font-medium" style={{ color: "var(--text)" }}>Why do you need hiring access?</label>
            <textarea
              name="reason"
              required
              minLength={40}
              rows={6}
              defaultValue={existing?.reason ?? ""}
              placeholder="Share your hiring context, role volume, team details, and why this portal fits your process."
              className="field-area mt-1"
            />
          </div>

          <div className="rounded-xl border px-4 py-3 text-xs" style={{ borderColor: "var(--border)", background: "var(--surface-2)", color: "var(--muted-2)" }}>
            By submitting, you confirm that posted jobs will be genuine and that candidate data will be handled responsibly.
          </div>

          <div className="flex items-center gap-3">
            <button type="submit" className="btn btn-primary">
              {existing ? "Resubmit for Review" : "Submit Request"}
            </button>
            <Link href="/jobs" className="btn btn-ghost">Back to Jobs</Link>
          </div>
        </form>
      </div>
    </div>
  );
}
