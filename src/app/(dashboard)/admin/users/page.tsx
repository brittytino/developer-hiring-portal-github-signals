import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Briefcase, Code2, ShieldCheck, Users, type LucideIcon } from "lucide-react";
import type { UserRole } from "@prisma/client";
import { getUsers } from "@/actions/admin-actions";
import { auth } from "@/lib/auth";
import { cn, formatDate } from "@/lib/utils";
import { RoleSelector } from "@/components/admin/RoleSelector";
import { ListFilters } from "@/components/hr/list-filters";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHero } from "@/components/ui/page-hero";
import { Pagination } from "@/components/ui/pagination";
import { StatTile, type Tone } from "@/components/ui/stat-tile";

export const metadata: Metadata = { title: "Users", robots: { index: false, follow: false } };

const ROLES: [UserRole, string, LucideIcon, Tone][] = [["candidate", "Candidates", Code2, "mint"], ["hr", "Recruiters", Briefcase, "violet"], ["admin", "Admins", ShieldCheck, "sun"]];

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
  const everyone = counts.candidate + counts.hr + counts.admin;
  const tiles: [string, number, LucideIcon, Tone, UserRole | undefined][] = [["Everyone", everyone, Users, "blue", undefined], ...ROLES.map(([r, label, icon, tone]): [string, number, LucideIcon, Tone, UserRole] => [label, counts[r], icon, tone, r])];
  const did = (u: (typeof users)[number]) => {
    const { applications, postedJobs, managedJobs } = u._count;
    if (u.role === "candidate") return applications ? `${n(applications)} ${applications === 1 ? "application" : "applications"}` : "Hasn't applied yet";
    return [postedJobs && `${n(postedJobs)} ${postedJobs === 1 ? "role" : "roles"} posted`, managedJobs && `helps on ${n(managedJobs)}`].filter(Boolean).join(", ") || "No roles posted";
  };

  return (
    <div className="page">
      <PageHero title="Users" sub="Find anyone on Crew and decide what they can do." how="adminUsers" pose="search" mood="dawn" />
      <nav aria-label="Filter by role" className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map(([label, value, icon, tone, r]) => (
          // The chosen tile is outlined, and said aloud through the heading below.
          <div key={label} className={cn("rounded-[22px]", role === r && "outline outline-[2.5px] outline-offset-2 outline-[var(--blue)]")}><StatTile icon={icon} label={label} value={n(value)} tone={tone} href={href(r)} /></div>
        ))}
      </nav>
      <ListFilters placeholder="Name, email or GitHub username" label="Search users" />
      <h2 className="section-title mb-3">{role ? tiles.find((t) => t[4] === role)![0] : "Everyone"}{params.q?.trim() && ` matching "${params.q.trim()}"`}</h2>

      {users.length === 0 ? (
        <EmptyState pose="lost" title="No one matches">Try a different search or role.</EmptyState>
      ) : (
        <ul className="rows">
          {users.map((u) => {
            const github = u.profile?.githubUsername;
            return (
              <li key={u.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4 sm:px-6">
                <Avatar src={u.image} name={u.name} size={48} />
                <div className="min-w-0 flex-1 basis-52">
                  <p className="text-base font-bold tracking-tight">
                    {u.role === "candidate" && u.slug ? <Link href={`/hr/candidates/${u.slug}`} className="hover:text-[var(--blue)]">{u.name ?? "Unnamed"}</Link> : u.name ?? "Unnamed"}
                    {u.id === session.user.id && <span className="font-normal text-[var(--muted)]"> (you)</span>}
                  </p>
                  {u.email && <p className="text-[var(--text-2)] [overflow-wrap:anywhere]">{u.email}</p>}
                  {github && <p className="text-sm text-[var(--muted)]"><a href={`https://github.com/${encodeURIComponent(github)}`} target="_blank" rel="noopener noreferrer" className="hover:underline">@{github}</a>{u.profile?.location && `, ${u.profile.location}`}</p>}
                </div>
                <div className="text-sm max-lg:basis-full max-lg:pl-16 lg:w-52">
                  <p className="font-semibold">{did(u)}</p>
                  <p className="text-[var(--muted)]">Joined {formatDate(u.createdAt)}</p>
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
