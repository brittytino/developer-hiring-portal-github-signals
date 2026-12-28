import type { ReactNode } from "react";
import type { PipPose } from "@/components/art/pip";
import type { SceneMood } from "@/components/art/scene";
import { SceneGround } from "./scene-ground";

/** A whole screen with one thing to say, used when a page can't be shown. */
export function SceneMessage({ title, text, mood, pose, children, note }: { title: string; text: string; mood: SceneMood; pose: PipPose; children: ReactNode; note?: ReactNode }) {
  return (
    <div className="page">
      <section className="relative isolate overflow-hidden rounded-[28px] text-white">
        <SceneGround mood={mood} pose={pose} />
        <div className="min-h-[640px] px-6 pb-[300px] pt-12 sm:px-12 sm:pt-16 lg:max-w-[62%] lg:pb-40">
          <h1 className="display text-[2.75rem] leading-[0.98] text-white sm:text-7xl">{title}</h1>
          <p className="mt-5 max-w-[44ch] text-lg text-white/90 sm:text-xl">{text}</p>
          <div className="mt-7 flex flex-wrap gap-2.5">{children}</div>
          {note}
        </div>
      </section>
    </div>
  );
}
