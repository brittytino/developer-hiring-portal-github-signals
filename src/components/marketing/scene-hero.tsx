import type { ReactNode } from "react";
import type { PipPose } from "@/components/art/pip";
import type { SceneMood } from "@/components/art/scene";
import { cn } from "@/lib/utils";
import { SceneGround } from "./scene-ground";

/** Opens a public page. The scene runs up behind the floating top bar. */
export function SceneHero({ title, sub, mood, pose, children, className }: { title: ReactNode; sub: ReactNode; mood: SceneMood; pose: PipPose; children?: ReactNode; className?: string }) {
  return (
    <section className={cn("band relative isolate -mt-[calc(76px+env(safe-area-inset-top,0px))] overflow-hidden text-white", className)}>
      <SceneGround mood={mood} pose={pose} />
      <div className="inner pb-[290px] pt-[calc(120px+env(safe-area-inset-top,0px))] sm:pt-40 lg:min-h-[660px] lg:pb-40">
        <div className="lg:max-w-[56%]">
          <h1 className="display text-[3.25rem] leading-[0.95] text-white sm:text-7xl lg:text-[5.5rem]">{title}</h1>
          <p className="mt-6 max-w-[46ch] text-lg text-white/90 sm:text-xl">{sub}</p>
          {children && <div className="mt-8 flex flex-wrap gap-2.5">{children}</div>}
        </div>
      </div>
    </section>
  );
}

/** Closes a public page. */
export function SceneCta({ title, sub, mood, pose, children }: { title: ReactNode; sub: ReactNode; mood: SceneMood; pose: PipPose; children: ReactNode }) {
  return (
    <section className="band relative isolate overflow-hidden text-white">
      <SceneGround mood={mood} pose={pose} />
      <div className="inner pb-[290px] pt-16 sm:pt-24 lg:pb-28">
        <div className="lg:max-w-[54%]">
          <h2 className="display text-[2.75rem] leading-[0.98] text-white sm:text-6xl">{title}</h2>
          <p className="mt-4 max-w-[46ch] text-lg text-white/90">{sub}</p>
          <div className="mt-7 flex flex-wrap gap-2.5">{children}</div>
        </div>
      </div>
    </section>
  );
}
