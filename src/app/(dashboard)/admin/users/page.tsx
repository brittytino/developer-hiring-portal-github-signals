import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { UserRole } from "@prisma/client";
import { getUsers } from "@/actions/admin-actions";
import { auth } from "@/lib/auth";
import { formatDate } from "@/lib/utils";
import { RoleSelector } from "@/components/admin/RoleSelector";
import { ListFilters } from "@/components/hr/list-filters";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";

export const metadata: Metadata = { title: "Users", robots: { index: false, follow: false } };

const ROLES: [UserRole, string][] = [["candidate", "Candidates"], ["hr", "Recruiters"], ["admin", "Admins"]];

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<{ q?: string; role?: string; page?: string }> }) {
  const [session, params] = await Promise.all([auth(), searchParams]);
  if (!session?.user?.id || session.user.role !== "admin") redirect("/");
  const result = await getUsers({ q: params.q, role: params.role, page: Number(params.page) || 1 });
  if (!result) redirect("/");
  const { users, counts, page, totalPages } = result;

  const role = ROLES.find(([r]) => r === params.role)?.[0];
  const href = (r?: UserRole) => {
    const next = new URLSearchParams(Object.entries({ q: params.q, role: r }).filter((e): e is [string, string] => !!e[1]));
    return `/admin/users${next.size ? `?${next}` : ""}`;
  };
  const n = (v: number) => v.toLocaleString("en-IN");

  return (
    <div className="page max-w-[60rem]">
      <PageHeader title="Users" how="adminUsers" />
      <nav aria-label="Filter by role" className="scroller -mx-4 mb-3 px-4 lg:mx-0 lg:px-0">
        <Link href={href()} className="chip" aria-current={role ? undefined : "page"}>Everyone {n(counts.candidate + counts.hr + counts.admin)}</Link>
        {ROLES.map(([r, label]) => <Link key={r} href={href(r)} className="chip" aria-current={role === r ? "page" : undefined}>{label} {n(counts[r])}</Link>)}
      </nav>
      <ListFilters placeholder="Name, email or GitHub username" label="Search users" />

      {users.length === 0 ? (
        <EmptyState title="No one matches">Try a different search or role.</EmptyState>
      ) : (
        <ul className="rows">
          {users.map((u) => {
            const github = u.profile?.githubUsername;
            return (
              <li key={u.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4 sm:px-5">
                <Avatar src={u.image} name={u.name} size={42} />
                <div className="min-w-0 flex-1 basis-52">
                  <p className="font-semibold">
                    {u.role === "candidate" && u.slug ? <Link href={`/hr/candidates/${u.slug}`} className="hover:underline">{u.name ?? "Unnamed"}</Link> : u.name ?? "Unnamed"}
                    {u.id === session.user.id && <span className="font-normal text-[var(--muted)]"> (you)</span>}
                  </p>
                  {u.email && <p className="text-[var(--text-2)] [overflow-wrap:anywhere]">{u.email}</p>}
                  <p className="text-sm text-[var(--muted)]">
                    {github && <><a href={`https://github.com/${encodeURIComponent(github)}`} target="_blank" rel="noopener noreferrer" className="hover:underline">@{github}</a>, </>}
                    {github ? "joined" : "Joined"} {formatDate(u.createdAt)}
                  </p>
                </div>
                <RoleSelector userId={u.id} name={u.name ?? u.email ?? "this account"} currentRole={u.role} isSelf={u.id === session.user.id} />
              </li>
            );
          })}
        </ul>
      )}
      <Pagination page={page} totalPages={totalPages} path="/admin/users" params={params} />
      <p className="mt-6 text-sm text-[var(--muted)]">
        GitHub accounts listed in the server&apos;s <code>ADMIN_GITHUB_USERNAMES</code> setting become admins each time they sign in, whatever is chosen here.
      </p>
    </div>
  );
}
