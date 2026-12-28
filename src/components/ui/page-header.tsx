import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { HowItWorks, type HowItWorksTopic } from "@/components/how-it-works";

/** Title block for every signed-in screen, with the screen's "How it works" dialog. */
export function PageHeader({
  title,
  sub,
  how,
  children,
}: {
  title: ReactNode;
  sub?: ReactNode;
  how?: HowItWorksTopic;
  /** Buttons on the right. */
  children?: ReactNode;
}) {
  return (
    <header className={cn("page-header", !children && "flex-nowrap items-start")}>
      <div className="min-w-0">
        <h1 className="page-title">{title}</h1>
        {sub && <p className="page-sub">{sub}</p>}
      </div>
      <div className={cn("flex flex-wrap items-center gap-2 sm:shrink-0", !children && "shrink-0")}>
        {how && <HowItWorks topic={how} />}
        {children}
      </div>
    </header>
  );
}
