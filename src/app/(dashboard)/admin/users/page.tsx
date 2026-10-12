import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getUsers } from "@/actions/admin-actions";
import { RoleSelector } from "@/components/admin/RoleSelector";
import type { Metadata } from "next";
import { HelpTip } from "@/components/ui/help-tip";

export const metadata: Metadata = {
  title: "User Management",
  robots: { index: false, follow: false },
};

export default async function AdminUsersPage() {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "admin") redirect("/");

  const users = await getUsers();
  if (!users) redirect("/");

  const counts = {
    total: users.length,
    candidates: users.filter((u) => u.role === "candidate").length,
    hr: users.filter((u) => u.role === "hr").length,
    admins: users.filter((u) => u.role === "admin").length,
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="page-title flex items-center gap-2">
          User Management
          <HelpTip title="Roles" size={16}>
            <ul className="space-y-1">
              <li><b>Candidate</b> — default for everyone who signs in with GitHub.</li>
              <li><b>Recruiter (HR)</b> — can post jobs and review their applicants. Grant only after approving a hiring access request.</li>
              <li><b>Admin</b> — full access, approves jobs and requests. Usernames in <code>ADMIN_GITHUB_USERNAMES</code> are promoted automatically.</li>
            </ul>
            <p className="text-[var(--muted)]">Role changes apply the next time the user loads a page.</p>
          </HelpTip>
        </h1>
        <p className="page-sub">
          Manage roles after verification. HR access is approved manually from the hiring request queue.
        </p>
      </div>

      <div className="flex justify-end">
        <Link href="/admin/hiring-access" className="btn btn-primary btn-sm">
          Review Hiring Requests
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: "Total", value: counts.total, color: "" },
          { label: "Candidates", value: counts.candidates, color: "text-blue-500" },
          { label: "HR", value: counts.hr, color: "text-purple-500" },
          { label: "Admins", value: counts.admins, color: "text-amber-500" },
        ].map(({ label, value, color }) => (
          <div key={label} className="panel px-5 py-4">
            <p className={`text-2xl font-bold ${color}`}>{value}</p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>{label}</p>
          </div>
        ))}
      </div>

      {/* How it works callout */}
      <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 px-5 py-4 text-sm text-amber-300/80">
        <span className="font-semibold text-amber-300">How it works: </span>
        GitHub login is the only sign-in method. Roles are stored in the database.
        Admin GitHub usernames in{" "}
        <code className="text-amber-400 bg-amber-500/10 rounded px-1">ADMIN_GITHUB_USERNAMES</code>{" "}
        env var are auto-promoted to admin on every login.
        All other users start as <span className="text-[#60A5FA]">candidate</span>. Hiring team
        promotion should follow a reviewed request from the hiring queue.
      </div>

      {/* User table */}
      <div className="panel overflow-hidden">
        <div className="px-5 py-4 border-b" style={{ borderColor: 'var(--border)', background: 'var(--surface-2)' }}>
          <p className="text-sm font-medium" style={{ color: 'var(--text)' }}>
            {users.length} users
          </p>
        </div>

        <div className="divide-theme">
          {users.map((user) => {
            const githubUsername =
              user.profile?.githubUsername ?? user.email?.split("@")[0] ?? "—";

            return (
              <div
                key={user.id}
                className="flex items-center gap-4 px-5 py-4 hover:bg-[var(--surface-2)] transition-colors"
              >
                {/* Avatar */}
                <div className="flex-shrink-0">
                  {user.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={user.image}
                      alt={user.name ?? "user"}
                      className="h-9 w-9 rounded-full object-cover ring-1 ring-[var(--border-2)]"
                    />
                  ) : (
                      <div className="h-9 w-9 rounded-full flex items-center justify-center text-sm font-bold" style={{ background: 'var(--surface-3)', color: 'var(--muted-2)' }}>
                      {(user.name ?? "?")[0]?.toUpperCase()}
                    </div>
                  )}
                </div>

                {/* Name + email + GitHub */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium truncate" style={{ color: 'var(--text)' }}>
                      {user.name ?? "Unnamed"}
                    </span>
                    {session.user.id === user.id && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded" style={{ color: 'var(--muted)', background: 'var(--surface-2)', border: '1px solid var(--border)' }}>
                        you
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs truncate" style={{ color: 'var(--muted)' }}>{user.email}</span>
                    <span style={{ color: 'var(--muted)' }}>·</span>
                    <a
                      href={`https://github.com/${githubUsername}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs transition-colors hover:text-[#2563eb]" style={{ color: 'var(--muted)' }}
                    >
                      @{githubUsername}
                    </a>
                  </div>
                </div>

                {/* Joined */}
                <div className="hidden md:block text-xs w-24 text-right flex-shrink-0" style={{ color: 'var(--muted)' }}>
                  {new Date(user.createdAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "2-digit",
                  })}
                </div>

                {/* Role selector */}
                <div className="flex-shrink-0">
                  <RoleSelector
                    userId={user.id}
                    currentRole={user.role as "candidate" | "hr" | "admin"}
                    selfId={session.user.id}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
