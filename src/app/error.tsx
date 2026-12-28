"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  const digest = error instanceof Error ? (error as Error & { digest?: string }).digest : undefined;

  return (
    <div className="mx-auto w-full max-w-[34rem] px-5 py-16 sm:py-28">
      <h1 className="font-serif text-[2.75rem] font-normal leading-[1.05] tracking-tight sm:text-6xl">This page didn&apos;t load</h1>
      <p className="mt-4 text-lg text-[var(--muted)]">Something failed on our side. Trying again often fixes it.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <button type="button" onClick={() => retry()} className="btn btn-primary">Try again</button>
        <Link href="/help" className="btn btn-ghost">Get help</Link>
      </div>
      {digest && <p className="mt-8 text-sm text-[var(--muted)]">If you contact us, include this code: <span className="font-mono">{digest}</span></p>}
    </div>
  );
}
