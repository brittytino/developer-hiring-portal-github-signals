"use client";

import { useEffect } from "react";
import Link from "next/link";
import { SceneMessage } from "@/components/marketing/scene-message";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  const digest = error instanceof Error ? (error as Error & { digest?: string }).digest : undefined;

  return (
    <SceneMessage
      mood="dawn" pose="sleep" title="This page didn't load" text="Something failed on our side. Trying again often fixes it."
      note={digest && <p className="mt-6 text-white/90">If you contact us, include this code: <span className="font-mono">{digest}</span></p>}
    >
      <button type="button" onClick={() => retry()} className="btn btn-scene btn-lg">Try again</button>
      <Link href="/help" className="btn btn-scene-line btn-lg">Get help</Link>
    </SceneMessage>
  );
}
