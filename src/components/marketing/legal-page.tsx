import type { ReactNode } from "react";

/** Long-form page for the legal texts. */
export function LegalPage({ title, updated, intro, sections }: { title: string; updated: string; intro: ReactNode; sections: { title: string; body: ReactNode }[] }) {
  return (
    <div className="band py-12 sm:py-20">
      <article className="mx-auto max-w-[42rem]">
        <h1 className="font-serif text-[2.75rem] font-normal leading-[1.05] tracking-tight sm:text-6xl">{title}</h1>
        <p className="mt-3 text-[var(--muted)]">Last updated {updated}</p>
        <p className="mt-6 text-lg text-[var(--text-2)]">{intro}</p>
        {sections.map((s, i) => (
          <section key={s.title} className="mt-10">
            <h2 className="mb-3 text-xl">{i + 1}. {s.title}</h2>
            <div className="prose-crew">{s.body}</div>
          </section>
        ))}
      </article>
    </div>
  );
}
