"use client";

import { useTransition, useState } from "react";
import { updateUserRole } from "@/actions/admin-actions";

const ROLES = ["candidate", "hr", "admin"] as const;
type Role = (typeof ROLES)[number];

const roleColors: Record<Role, string> = {
  candidate: "text-[#60A5FA] bg-[#60A5FA]/10 border-[#60A5FA]/20",
  hr: "text-purple-400 bg-purple-500/10 border-purple-500/20",
  admin: "text-amber-400 bg-amber-500/10 border-amber-500/20",
};

interface Props {
  userId: string;
  currentRole: Role;
  selfId: string;
}

export function RoleSelector({ userId, currentRole, selfId }: Props) {
  const [role, setRole] = useState<Role>(currentRole);
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<"idle" | "ok" | "err">("idle");

  const isSelf = userId === selfId;

  function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const next = e.target.value as Role;
    setRole(next);
    setStatus("idle");
    startTransition(async () => {
      const res = await updateUserRole(userId, next);
      setStatus(res.success ? "ok" : "err");
      if (res.error) setRole(currentRole); // revert on error
    });
  }

  return (
    <div className="flex items-center gap-2">
      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${roleColors[role]}`}>
        {role}
      </span>
      <select
        value={role}
        onChange={handleChange}
        disabled={isPending || isSelf}
        title={isSelf ? "You cannot change your own role" : "Change role"}
        className="text-xs bg-[#0F1623] border border-white/[0.08] text-white/70 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#2563EB]/50 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
      >
        {ROLES.map((r) => (
          <option key={r} value={r}>{r}</option>
        ))}
      </select>
      {isPending && (
        <div className="h-3.5 w-3.5 rounded-full border-2 border-[#2563EB] border-t-transparent animate-spin" />
      )}
      {status === "ok" && !isPending && (
        <span className="text-[10px] text-emerald-400">✓ saved</span>
      )}
      {status === "err" && !isPending && (
        <span className="text-[10px] text-red-400">failed</span>
      )}
    </div>
  );
}
