import type { ReactNode } from "react";
import { Pip, type PipPose } from "@/components/art/pip";
import { Scene, type SceneMood } from "@/components/art/scene";
import { HowItWorks, type HowItWorksTopic } from "@/components/how-it-works";
import { cn } from "@/lib/utils";

/**
 * Illustrated banner that opens a screen. Pip's pose says what the screen is for.
 * Buttons inside use .btn-scene (main) and .btn-scene-line.
 */
export function PageHero({
  title, sub, how, pose = "wave", mood = "day", search, children, className,
}: {
  title: ReactNode; sub?: ReactNode; how?: HowItWorksTopic; pose?: PipPose; mood?: SceneMood;
  /** Buttons, or a search field. */
  children?: ReactNode; className?: string;
  /** The banner holds a search field: on phones Pip moves up so the field can use the full width. */
  search?: boolean;
}) {
  return (
    <header className={cn("relative isolate mb-6 overflow-hidden rounded-[26px] text-white sm:rounded-[30px]", className)}>
      <Scene mood={mood} className="-z-10" />
      <div className="relative flex min-h-[188px] flex-col justify-center p-5 sm:min-h-[212px] sm:p-8 lg:min-h-[236px] lg:p-10">
        <div className="max-w-[68%] sm:max-w-[56%]">
          <h1 className="display text-[1.75rem] text-white sm:text-[2.5rem]">{title}</h1>
          {sub && <p className="mt-2 max-w-[46ch] text-[0.9375rem] leading-snug text-white/90 sm:mt-3 sm:text-[1.0625rem]">{sub}</p>}
        </div>
        {(children || how) && (
          <div className={cn("relative z-10 mt-4 flex flex-wrap items-center gap-2 sm:mt-5 sm:max-w-[62%]", search ? "max-w-full" : "max-w-[78%]")}>
            {children}
            {how && <HowItWorks topic={how} className="btn-scene-line" />}
          </div>
        )}
        <Pip pose={pose} className={cn("absolute sm:bottom-2 sm:right-[5%] sm:top-auto sm:w-[186px] lg:w-[212px]", search ? "right-3 top-3 w-[104px]" : "bottom-1 right-1 w-[124px]")} size={undefined} />
      </div>
    </header>
  );
}
