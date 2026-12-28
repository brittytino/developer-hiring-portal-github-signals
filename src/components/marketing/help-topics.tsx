"use client";

import Link from "next/link";
import { useState } from "react";
import { Briefcase, ChevronDown, KeyRound, LockKeyhole, Search, Send, UserRound, type LucideIcon } from "lucide-react";
import { PageHero } from "@/components/ui/page-hero";
import { IconTile, type Tone } from "@/components/ui/stat-tile";

export type HelpItem = { q: string; a: string; link?: { href: string; label: string } };
export type HelpTopic = { id: string; title: string; items: HelpItem[] };

const LOOK: Record<string, { icon: LucideIcon; tone: Tone }> = {
  "signing-in": { icon: KeyRound, tone: "blue" }, profile: { icon: UserRound, tone: "violet" }, applying: { icon: Send, tone: "mint" },
  hiring: { icon: Briefcase, tone: "coral" }, "your-data": { icon: LockKeyhole, tone: "sun" },
};

/** Questions grouped by topic, with a filter. Uses native <details>, so it works before scripts load. */
export function HelpTopics({ topics }: { topics: HelpTopic[] }) {
  const [query, setQuery] = useState("");
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = topics
    .map((t) => ({ ...t, items: t.items.filter((i) => words.every((w) => `${t.title} ${i.q} ${i.a}`.toLowerCase().includes(w))) }))
    .filter((t) => t.items.length > 0);

  return (
    <>
      <PageHero search title="How can we help?" sub="Answers about your account, applying and hiring." pose="chat" mood="dusk">
        <div role="search" className="relative w-full max-w-[26rem]">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#5C6186]" strokeWidth={2.2} />
          <input
            type="search" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search help" placeholder="Try: resume"
            className="h-[50px] w-full rounded-full bg-white pl-12 pr-4 text-base font-medium text-[#14163A] placeholder:font-normal placeholder:text-[#5C6186] focus-visible:outline-white"
          />
        </div>
      </PageHero>
      {words.length === 0 && (
        <nav aria-label="Help topics" className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
          {topics.map((t) => (
            <a key={t.id} href={`#${t.id}`} className="panel card-link flex flex-col gap-4 p-4 last:max-md:col-span-2 sm:p-5">
              <IconTile icon={LOOK[t.id]?.icon ?? Search} tone={LOOK[t.id]?.tone} />
              <span><span className="block font-bold leading-snug">{t.title}</span><span className="block text-sm text-[var(--muted)]">{t.items.length} answers</span></span>
            </a>
          ))}
        </nav>
      )}
      <p className="sr-only" aria-live="polite">{words.length ? `${shown.reduce((n, t) => n + t.items.length, 0)} answers` : ""}</p>

      {shown.length === 0 && (
        <div className="panel mt-8 p-8 text-center">
          <p className="font-semibold">No answers for “{query.trim()}”</p>
          <p className="mt-1 text-[var(--muted)]">Try one word, or email us below.</p>
        </div>
      )}
      {shown.map((t) => (
        <section key={t.id} id={t.id} className="mt-10 grid scroll-mt-24 gap-x-10 gap-y-4 lg:mt-14 lg:grid-cols-[15rem_minmax(0,1fr)]">
          <div className="flex items-center gap-3 lg:flex-col lg:items-start">
            <IconTile icon={LOOK[t.id]?.icon ?? Search} tone={LOOK[t.id]?.tone} />
            <h2 className="display text-2xl sm:text-[1.75rem]">{t.title}</h2>
          </div>
          <div className="rows self-start">
            {t.items.map((i) => (
              // Remount when a search with one clear answer starts, so it opens by itself.
              <details key={`${i.q}-${words.length > 0 && shown.length === 1 && t.items.length <= 2}`} open={words.length > 0 && shown.length === 1 && t.items.length <= 2} className="group">
                <summary className="row-link flex list-none items-center justify-between gap-4 px-4 py-4 text-[1.0625rem] font-semibold sm:px-6 [&::-webkit-details-marker]:hidden">
                  {i.q}
                  <ChevronDown className="h-5 w-5 shrink-0 text-[var(--muted)] transition-transform group-open:rotate-180" />
                </summary>
                <div className="max-w-[62ch] px-4 pb-5 text-[1.0625rem] text-[var(--text-2)] sm:px-6">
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
