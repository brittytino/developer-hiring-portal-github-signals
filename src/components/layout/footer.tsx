import Link from "next/link";
import { Logo } from "./logo";

const groups = [
  { title: "Developers", links: [["/developers", "Why Crew"], ["/jobs", "Open roles"], ["/how-it-works", "How it works"]] },
  { title: "Hiring teams", links: [["/hiring-teams", "Hire on Crew"], ["/hiring-access", "Request access"]] },
  { title: "Crew", links: [["/help", "Help"], ["/privacy", "Privacy"], ["/terms", "Terms"]] },
];

export function Footer() {
  return (
    <footer className="band border-t border-[var(--border)] pt-14 pb-[calc(40px+var(--tabbar))]">
      <div className="inner grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-3 max-w-[30ch] text-[var(--muted)]">Hiring that starts with the code you&apos;ve already written.</p>
        </div>
        <div className="grid grid-cols-2 gap-8 md:contents sm:grid-cols-3">
          {groups.map((g) => (
            <div key={g.title}>
              <h2 className="text-[0.9375rem] font-semibold">{g.title}</h2>
              <ul className="mt-2">
                {g.links.map(([href, label]) => (
                  <li key={href}><Link href={href} className="inline-block py-1.5 text-[var(--muted)] hover:text-[var(--text)]">{label}</Link></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </footer>
  );
}
