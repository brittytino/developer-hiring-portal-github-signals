import type { ReactNode } from "react";
import { Pip } from "@/components/art/pip";

const anchor = (i: number) => `section-${i + 1}`;

/** Long-form page for the legal texts, with a contents list beside it. */
export function LegalPage({ title, updated, intro, sections }: { title: string; updated: string; intro: ReactNode; sections: { title: string; body: ReactNode }[] }) {
  return (
    <>
      <header className="band tone-blue -mt-[calc(76px+env(safe-area-inset-top,0px))] pt-[calc(110px+env(safe-area-inset-top,0px))] text-[var(--text)] sm:pt-32">
        <div className="inner flex items-end justify-between gap-4">
          <div className="min-w-0 pb-10 sm:pb-14">
            <h1 className="display text-[2.75rem] leading-[1] sm:text-7xl">{title}</h1>
            <p className="mt-4 max-w-[52ch] text-lg text-[var(--text-2)]">{intro}</p>
            <p className="mt-3 text-[var(--muted)]">Last updated {updated}</p>
          </div>
          <Pip pose="shield" shadow={false} className="hidden w-[210px] md:block" />
        </div>
      </header>
      <div className="band py-10 sm:py-16">
        <div className="inner grid gap-x-16 gap-y-8 lg:grid-cols-[17rem_minmax(0,1fr)]">
          <nav aria-label="On this page" className="lg:sticky lg:top-28 lg:self-start">
            <h2 className="mb-2 font-bold">On this page</h2>
            <ol className="grid gap-x-6 sm:grid-cols-2 lg:grid-cols-1">
              {sections.map((s, i) => <li key={s.title}><a href={`#${anchor(i)}`} className="block py-1.5 text-[var(--text-2)] hover:text-[var(--blue)]">{i + 1}. {s.title}</a></li>)}
            </ol>
          </nav>
          <article className="max-w-[44rem] space-y-10">
            {sections.map((s, i) => (
              <section key={s.title} id={anchor(i)} className="scroll-mt-24">
                <h2 className="mb-3 text-2xl font-bold tracking-tight">{i + 1}. {s.title}</h2>
                <div className="prose-crew">{s.body}</div>
              </section>
            ))}
          </article>
        </div>
      </div>
    </>
  );
}
