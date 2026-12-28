"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDown, Search } from "lucide-react";

export type HelpItem = { q: string; a: string; link?: { href: string; label: string } };
export type HelpTopic = { id: string; title: string; items: HelpItem[] };

/** Questions grouped by topic, with a filter. Uses native <details>, so it works before scripts load. */
export function HelpTopics({ topics }: { topics: HelpTopic[] }) {
  const [query, setQuery] = useState("");
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = topics
    .map((t) => ({ ...t, items: t.items.filter((i) => words.every((w) => `${t.title} ${i.q} ${i.a}`.toLowerCase().includes(w))) }))
    .filter((t) => t.items.length > 0);

  return (
    <>
      <div role="search" className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--muted)]" strokeWidth={1.8} />
        <input
          type="search" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search help"
          placeholder="Search, for example: resume" className="field h-[50px] rounded-full pl-12"
        />
      </div>
      <p className="sr-only" aria-live="polite">{words.length ? `${shown.reduce((n, t) => n + t.items.length, 0)} answers` : ""}</p>

      {shown.length === 0 && (
        <div className="panel mt-8 p-8 text-center">
          <p className="font-semibold">No answers for “{query.trim()}”</p>
          <p className="mt-1 text-[var(--muted)]">Try one word, or email us below.</p>
        </div>
      )}
      {shown.map((t) => (
        <section key={t.id} id={t.id} className="mt-10 scroll-mt-24">
          <h2 className="section-title mb-3">{t.title}</h2>
          <div className="rows">
            {t.items.map((i) => (
              // Remount when a search with one clear answer starts, so it opens by itself.
              <details key={`${i.q}-${words.length > 0 && shown.length === 1 && t.items.length <= 2}`} open={words.length > 0 && shown.length === 1 && t.items.length <= 2} className="group">
                <summary className="row-link flex list-none items-center justify-between gap-4 px-4 py-4 font-medium sm:px-5 [&::-webkit-details-marker]:hidden">
                  {i.q}
                  <ChevronDown className="h-5 w-5 shrink-0 text-[var(--muted)] transition-transform group-open:rotate-180" />
                </summary>
                <div className="max-w-[62ch] px-4 pb-5 text-[var(--text-2)] sm:px-5">
                  <p>{i.a}</p>
                  {i.link && <Link href={i.link.href} className="link mt-2 inline-block">{i.link.label}</Link>}
                </div>
              </details>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
