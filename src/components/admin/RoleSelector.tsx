"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { UserRole } from "@prisma/client";
import { updateUserRole } from "@/actions/admin-actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const ROLES: Record<UserRole, { label: string; means: string }> = {
  candidate: { label: "Candidate", means: "They can apply to roles. They lose access to hiring screens and applicants." },
  hr: { label: "Recruiter", means: "They can post roles and see applicants for the ones they own or manage, including contact details and resumes. They can't apply to roles." },
  admin: { label: "Admin", means: "They can publish roles, change anyone's role, and see every candidate and application." },
};

/** Changing a role changes what someone can see, so it is confirmed before it is saved. */
export function RoleSelector({ userId, name, currentRole, isSelf }: { userId: string; name: string; currentRole: UserRole; isSelf: boolean }) {
  const router = useRouter();
  const [next, setNext] = useState<UserRole | null>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const close = () => {
    setNext(null);
    setError("");
  };
  const save = (role: UserRole) =>
    startTransition(async () => {
      setError("");
      const res = await updateUserRole(userId, role);
      if (res.error) return setError(res.error);
      toast.success(`${name} is now ${role === "admin" ? "an" : "a"} ${ROLES[role].label.toLowerCase()}.`);
      close();
      router.refresh();
    });

  if (isSelf) return <p className="font-medium max-sm:ml-[58px]">{ROLES[currentRole].label}</p>;
  return (
    <>
      <select aria-label={`Role for ${name}`} value={currentRole} onChange={(e) => setNext(e.target.value as UserRole)} className="field w-40 max-sm:ml-[58px]">
        {Object.entries(ROLES).map(([value, { label }]) => <option key={value} value={value}>{label}</option>)}
      </select>
      <Dialog open={!!next} onOpenChange={(o) => !o && !pending && close()}>
        <DialogContent>
          {next && (
            <>
              <DialogHeader>
                <DialogTitle>Make {name} {next === "admin" ? "an" : "a"} {ROLES[next].label.toLowerCase()}?</DialogTitle>
                <DialogDescription>{ROLES[next].means}</DialogDescription>
              </DialogHeader>
              {error && <p role="alert" className="form-error">{error}</p>}
              <DialogFooter>
                <Button variant="ghost" onClick={close} disabled={pending}>Cancel</Button>
                <Button onClick={() => save(next)} loading={pending}>Change role</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
