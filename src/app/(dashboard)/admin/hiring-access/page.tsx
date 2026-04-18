import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { getHiringAccessRequests, reviewHiringAccessRequest } from "@/actions/hiring-access-actions";
import { Building2, Mail, Globe, UserRound, CheckCircle2, XCircle } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Hiring Access Requests",
  robots: { index: false, follow: false },
};

function statusVariant(status: "pending" | "approved" | "rejected"): "warning" | "success" | "danger" {
  if (status === "pending") return "warning";
  if (status === "approved") return "success";
  return "danger";
}

export default async function AdminHiringAccessPage() {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "admin") redirect("/");

  let requests: Awaited<ReturnType<typeof getHiringAccessRequests>> = null;
  try {
    requests = await getHiringAccessRequests();
  } catch (err) {
    console.error("[admin] hiring access load failed", err);
  }
  if (!requests) {
    return (
      <div className="panel p-6">
        <h1 className="text-xl font-bold" style={{ color: "var(--text)" }}>
          Hiring access is still initializing
        </h1>
        <p className="mt-2 text-sm" style={{ color: "var(--muted-2)" }}>
          If you just deployed, apply the latest Prisma migration and reload this page.
        </p>
      </div>
    );
  }

  const pendingCount = requests.filter((r: { status: string }) => r.status === "pending").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="page-title">Hiring Access Requests</h1>
          <p className="page-sub">
            Manual verification queue for company hiring access.
          </p>
        </div>
        <div className="panel px-4 py-3">
          <p className="text-xs uppercase tracking-wider" style={{ color: "var(--muted)" }}>Pending</p>
          <p className="text-2xl font-bold" style={{ color: "var(--text)" }}>{pendingCount}</p>
        </div>
      </div>

      {requests.length === 0 ? (
        <div className="panel p-8 text-center">
          <h3 className="text-lg font-semibold" style={{ color: "var(--text)" }}>No requests yet</h3>
          <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
            New hiring-access submissions will appear here for review.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((req: any) => (
            <div key={req.id} className="panel p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4" style={{ color: "var(--blue)" }} />
                    <h2 className="text-lg font-bold" style={{ color: "var(--text)" }}>{req.companyName}</h2>
                    <Badge variant={statusVariant(req.status)}>{req.status}</Badge>
                  </div>
                  <p className="text-sm mt-1" style={{ color: "var(--muted-2)" }}>
                    Submitted {new Date(req.createdAt).toLocaleDateString()} by {req.user.name ?? "Unknown"}
                  </p>
                </div>
                <Link href={`/admin/users`} className="btn btn-ghost btn-sm">Open User Directory</Link>
              </div>

              <div className="grid sm:grid-cols-2 gap-3 text-sm">
                <p className="flex items-center gap-2" style={{ color: "var(--muted-2)" }}>
                  <Mail className="h-4 w-4" /> {req.workEmail}
                </p>
                <p className="flex items-center gap-2" style={{ color: "var(--muted-2)" }}>
                  <UserRound className="h-4 w-4" /> @{req.user.profile?.githubUsername ?? req.user.slug ?? "unknown"}
                </p>
                <p className="flex items-center gap-2" style={{ color: "var(--muted-2)" }}>
                  <Globe className="h-4 w-4" /> {req.companyWebsite ?? "No website provided"}
                </p>
                <p className="flex items-center gap-2" style={{ color: "var(--muted-2)" }}>
                  LinkedIn: {req.linkedinUrl ?? "Not provided"}
                </p>
              </div>

              <div className="rounded-xl border px-4 py-3" style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}>
                <p className="text-xs uppercase tracking-wider mb-1" style={{ color: "var(--muted)" }}>Request Reason</p>
                <p className="text-sm whitespace-pre-wrap" style={{ color: "var(--text-2)" }}>{req.reason}</p>
              </div>

              {req.status === "pending" ? (
                <div className="grid lg:grid-cols-2 gap-3">
                  <form action={reviewHiringAccessRequest} className="rounded-xl border p-4 space-y-3" style={{ borderColor: "rgba(34,197,94,0.25)", background: "rgba(34,197,94,0.06)" }}>
                    <input type="hidden" name="requestId" value={req.id} />
                    <input type="hidden" name="decision" value="approved" />
                    <p className="text-sm font-semibold" style={{ color: "var(--text)" }}>Approve and grant HR access</p>
                    <textarea
                      name="adminNotes"
                      rows={3}
                      className="field-area"
                      placeholder="Optional internal note"
                    />
                    <button type="submit" className="btn btn-primary w-full">
                      <CheckCircle2 className="h-4 w-4" /> Approve Request
                    </button>
                  </form>

                  <form action={reviewHiringAccessRequest} className="rounded-xl border p-4 space-y-3" style={{ borderColor: "rgba(239,68,68,0.25)", background: "rgba(239,68,68,0.06)" }}>
                    <input type="hidden" name="requestId" value={req.id} />
                    <input type="hidden" name="decision" value="rejected" />
                    <p className="text-sm font-semibold" style={{ color: "var(--text)" }}>Reject request and keep candidate role</p>
                    <textarea
                      name="adminNotes"
                      rows={3}
                      className="field-area"
                      placeholder="Reason for rejection"
                    />
                    <button type="submit" className="btn btn-danger w-full">
                      <XCircle className="h-4 w-4" /> Reject Request
                    </button>
                  </form>
                </div>
              ) : (
                <div className="rounded-xl border px-4 py-3 text-sm" style={{ borderColor: "var(--border)", color: "var(--muted-2)" }}>
                  Reviewed {req.reviewedAt ? new Date(req.reviewedAt).toLocaleDateString() : "-"}
                  {req.reviewedBy?.name ? ` by ${req.reviewedBy.name}` : ""}.
                  {req.adminNotes ? ` Note: ${req.adminNotes}` : ""}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
