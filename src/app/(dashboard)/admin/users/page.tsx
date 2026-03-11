import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUsers } from "@/actions/admin-actions";
import { RoleSelector } from "@/components/admin/RoleSelector";
import type { Metadata } from "next";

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
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">User Management</h1>
        <p className="text-sm text-gray-500 mt-1">
          Promote GitHub users to HR or Admin. Changes take effect on next sign-in.
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: "Total", value: counts.total, color: "text-white" },
          { label: "Candidates", value: counts.candidates, color: "text-[#60A5FA]" },
          { label: "HR", value: counts.hr, color: "text-purple-400" },
          { label: "Admins", value: counts.admins, color: "text-amber-400" },
        ].map(({ label, value, color }) => (
          <div
            key={label}
            className="rounded-xl bg-[#0F1623] border border-white/[0.06] px-5 py-4"
          >
            <p className={`text-2xl font-bold ${color}`}>{value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{label}</p>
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
        All other users start as <span className="text-[#60A5FA]">candidate</span> and can be
        promoted here.
      </div>

      {/* User table */}
      <div className="rounded-2xl border border-white/[0.06] overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.06] bg-[#0F1623]">
          <p className="text-sm font-medium text-white">
            {users.length} users
          </p>
        </div>

        <div className="divide-y divide-white/[0.04]">
          {users.map((user) => {
            const githubUsername =
              user.profile?.githubUsername ?? user.email?.split("@")[0] ?? "—";

            return (
              <div
                key={user.id}
                className="flex items-center gap-4 px-5 py-4 hover:bg-white/[0.02] transition-colors"
              >
                {/* Avatar */}
                <div className="flex-shrink-0">
                  {user.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={user.image}
                      alt={user.name ?? "user"}
                      className="h-9 w-9 rounded-full object-cover ring-1 ring-white/10"
                    />
                  ) : (
                    <div className="h-9 w-9 rounded-full bg-[#1E2A3B] flex items-center justify-center text-sm font-bold text-gray-400">
                      {(user.name ?? "?")[0]?.toUpperCase()}
                    </div>
                  )}
                </div>

                {/* Name + email + GitHub */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-white truncate">
                      {user.name ?? "Unnamed"}
                    </span>
                    {session.user.id === user.id && (
                      <span className="text-[10px] text-gray-500 bg-white/5 px-1.5 py-0.5 rounded">
                        you
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs text-gray-500 truncate">{user.email}</span>
                    <span className="text-gray-700">·</span>
                    <a
                      href={`https://github.com/${githubUsername}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-gray-500 hover:text-[#60A5FA] transition-colors"
                    >
                      @{githubUsername}
                    </a>
                  </div>
                </div>

                {/* Joined */}
                <div className="hidden md:block text-xs text-gray-600 w-24 text-right flex-shrink-0">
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
