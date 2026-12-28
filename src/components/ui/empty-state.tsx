import type { ReactNode } from "react";

/** Says what will appear here and offers the action that fills it. */
export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="panel flex flex-col items-center px-6 py-14 text-center">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children && <p className="mt-2 max-w-[42ch] text-[var(--muted)]">{children}</p>}
      {action && <div className="mt-6 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}
