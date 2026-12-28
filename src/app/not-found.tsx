import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found | Crew" };

export default function NotFound() {
  return (
    <div className="mx-auto w-full max-w-[34rem] px-5 py-16 sm:py-28">
      <h1 className="font-serif text-[2.75rem] font-normal leading-[1.05] tracking-tight sm:text-6xl">This page isn&apos;t here</h1>
      <p className="mt-4 text-lg text-[var(--muted)]">
        The link may be old, or it may point to a role that has closed or a page your account can&apos;t open.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/" className="btn btn-primary">Go home</Link>
        <Link href="/jobs" className="btn btn-ghost">See open roles</Link>
      </div>
    </div>
  );
}
