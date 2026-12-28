import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { HiringAccessStatus } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { RequestReviewForm } from "@/components/admin/request-review-form";
import { webUrl } from "@/components/hr/links";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";

export const metadata: Metadata = { title: "Hiring requests", robots: { index: false, follow: false } };

const PER_PAGE = 20;
const STATUSES: [HiringAccessStatus, string][] = [["pending", "Waiting"], ["approved", "Approved"], ["rejected", "Declined"]];

export default async function AdminHiringAccessPage({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  const [session, params] = await Promise.all([auth(), searchParams]);
  if (!session?.user?.id || session.user.role !== "admin") redirect("/");

  const byStatus = await prisma.hiringAccessRequest.groupBy({ by: ["status"], _count: { _all: true } });
  const count = (s: HiringAccessStatus) => byStatus.find((r) => r.status === s)?._count._all ?? 0;
  const status = STATUSES.find(([s]) => s === params.status)?.[0] ?? "pending";
  const totalPages = Math.max(1, Math.ceil(count(status) / PER_PAGE));
  const page = Math.min(Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1), totalPages);

  const requests = await prisma.hiringAccessRequest.findMany({
    where: { status },
    // The longest wait first; decided ones newest first.
    orderBy: status === "pending" ? { updatedAt: "asc" } : { reviewedAt: "desc" },
    skip: (page - 1) * PER_PAGE,
    take: PER_PAGE,
    include: {
      user: { select: { name: true, email: true, slug: true, profile: { select: { githubUsername: true, location: true } } } },
      reviewedBy: { select: { name: true } },
    },
  });

  return (
    <div className="page max-w-[52rem]">
      <PageHeader title="Hiring requests" sub="People asking to post roles on Crew." how="adminRequests" />
      <nav aria-label="Filter by decision" className="scroller -mx-4 mb-5 px-4 lg:mx-0 lg:px-0">
        {STATUSES.map(([s, label]) => (
          <Link key={s} href={s === "pending" ? "/admin/hiring-access" : `/admin/hiring-access?status=${s}`} className="chip" aria-current={status === s ? "page" : undefined}>{label} {count(s)}</Link>
        ))}
      </nav>

      {requests.length === 0 ? (
        <EmptyState title={status === "pending" ? "Nothing to review" : "None yet"}>
          {status === "pending" ? "New requests appear here as soon as they're sent." : `Requests you ${status === "approved" ? "approve" : "decline"} are kept here.`}
        </EmptyState>
      ) : (
        <ul className="space-y-4">
          {requests.map((r) => {
            const github = r.user.profile?.githubUsername;
            const website = webUrl(r.companyWebsite);
            const linkedin = webUrl(r.linkedinUrl);
            return (
              <li key={r.id} className="panel p-5 sm:p-6">
                <h2 className="text-lg font-semibold">{r.companyName}</h2>
                <p className="text-[var(--muted)]">
                  {r.user.name ?? "Unnamed"}{r.user.profile?.location ? `, ${r.user.profile.location}` : ""}. Asked {formatDate(r.createdAt)}
                </p>
                <p className="mt-3 max-w-[65ch] whitespace-pre-wrap text-[var(--text-2)]">{r.reason}</p>
                <dl className="facts mt-3">
                  <div><dt>Work email</dt><dd><a href={`mailto:${r.workEmail}`} className="link">{r.workEmail}</a></dd></div>
                  <div><dt>Website</dt><dd>{website ? <a href={website} target="_blank" rel="noopener noreferrer" className="link">{r.companyWebsite}</a> : r.companyWebsite || "Not given"}</dd></div>
                  <div><dt>LinkedIn</dt><dd>{linkedin ? <a href={linkedin} target="_blank" rel="noopener noreferrer" className="link">{r.linkedinUrl}</a> : r.linkedinUrl || "Not given"}</dd></div>
                  {github && <div><dt>GitHub</dt><dd><a href={`https://github.com/${encodeURIComponent(github)}`} target="_blank" rel="noopener noreferrer" className="link">@{github}</a></dd></div>}
                  {r.user.email && r.user.email !== r.workEmail && <div><dt>Account email</dt><dd>{r.user.email}</dd></div>}
                </dl>
                {r.status === "pending" ? (
                  <RequestReviewForm requestId={r.id} name={r.user.name ?? "They"} />
                ) : (
                  <div className="mt-4 border-t border-[var(--border)] pt-4">
                    <p className="font-medium">
                      {r.status === "approved" ? "Approved" : "Declined"}{r.reviewedAt && ` ${formatDate(r.reviewedAt)}`}{r.reviewedBy?.name && ` by ${r.reviewedBy.name}`}
                    </p>
                    {r.adminNotes && <p className="mt-1 whitespace-pre-wrap text-[var(--muted)]">{r.adminNotes}</p>}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <Pagination page={page} totalPages={totalPages} path="/admin/hiring-access" params={params} />
    </div>
  );
}
