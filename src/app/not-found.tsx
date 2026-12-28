import type { Metadata } from "next";
import Link from "next/link";
import { SceneMessage } from "@/components/marketing/scene-message";

export const metadata: Metadata = { title: "Page not found | Crew" };

export default function NotFound() {
  return (
    <SceneMessage
      mood="dusk" pose="lost" title="This page isn't here"
      text="The link may be old, or it may point to a role that has closed or a page your account can't open."
    >
      <Link href="/" className="btn btn-scene btn-lg">Go home</Link>
      <Link href="/jobs" className="btn btn-scene-line btn-lg">See open roles</Link>
    </SceneMessage>
  );
}
