import { Pip, type PipPose } from "@/components/art/pip";
import { Scene, type SceneMood } from "@/components/art/scene";
import { cn } from "@/lib/utils";

/** The deep end of each sky in Scene, carried up behind the text. */
const SKY: Record<SceneMood, string> = { day: "#2A40E0", dawn: "#A83252", aurora: "#0B5F5C", dusk: "#33268C" };

/**
 * A tall illustrated ground: plain sky for the words, sea and ice along the bottom, and Pip on
 * the floe. Sized from its own width, so Pip lands on the ice at any size. The parent must be
 * `relative isolate overflow-hidden`; leave room at the bottom on phones.
 */
export function SceneGround({ mood = "day", pose = "wave", className }: { mood?: SceneMood; pose?: PipPose; className?: string }) {
  return (
    <div aria-hidden className={cn("absolute inset-0 -z-10 [container-type:inline-size]", className)} style={{ background: SKY[mood] }}>
      <div className="absolute inset-x-0 bottom-0 h-[max(280px,26.7cqw)]">
        <Scene mood={mood} className="[mask-image:linear-gradient(transparent,#000_30%)] [&>div]:hidden" />
        <Pip pose={pose} className="absolute bottom-[max(34px,3.4cqw)] right-[calc(max(141px,13.4cqw)-clamp(90px,10.5cqw,170px))] w-[clamp(180px,21cqw,340px)] max-w-none" />
      </div>
    </div>
  );
}
