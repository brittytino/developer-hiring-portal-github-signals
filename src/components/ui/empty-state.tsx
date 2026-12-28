import type { ReactNode } from "react";
import { Pip, type PipPose } from "@/components/art/pip";
import { cn } from "@/lib/utils";

/** Says what will appear here and offers the action that fills it. */
export function EmptyState({ title, children, action, pose = "sleep", bare }: { title: string; children?: ReactNode; action?: ReactNode; pose?: PipPose; /** Inside another panel. */ bare?: boolean }) {
  return (
    <div className={cn("flex flex-col items-center px-6 py-10 text-center", !bare && "panel")}>
      <Pip pose={pose} size={bare ? 120 : 164} />
      <h2 className="mt-4 text-xl font-bold tracking-tight">{title}</h2>
      {children && <p className="mt-1.5 max-w-[42ch] text-[var(--muted)]">{children}</p>}
      {action && <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}
