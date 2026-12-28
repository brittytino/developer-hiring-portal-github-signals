import Link from "next/link";
import { Logo } from "./logo";

const groups = [
  { title: "Developers", links: [["/developers", "Why Crew"], ["/jobs", "Open roles"], ["/companies", "Companies"], ["/how-it-works", "How it works"]] },
  { title: "Hiring teams", links: [["/hiring-teams", "Hire on Crew"], ["/hiring-access", "Request access"]] },
  { title: "Crew", links: [["/help", "Help"], ["/privacy", "Privacy"], ["/terms", "Terms"]] },
];

/** Night-blue in both themes, so it closes every page the same way. */
export function Footer() {
  return (
    <footer className="dark band overflow-hidden bg-[#0F1130] pt-14 pb-[calc(32px+var(--tabbar))] text-[var(--text)] sm:pt-20">
      <div className="inner">
        <div className="grid gap-10 md:grid-cols-[1.6fr_1fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-4 max-w-[22ch] text-xl font-bold leading-snug tracking-tight">Hiring that starts with the code you&apos;ve already written.</p>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:contents">
            {groups.map((g) => (
              <div key={g.title}>
                <h2 className="text-[0.9375rem] font-bold">{g.title}</h2>
                <ul className="mt-2">
                  {g.links.map(([href, label]) => (
                    <li key={href}><Link href={href} className="inline-block py-1.5 text-[1.0625rem] text-[var(--text-2)] hover:text-white">{label}</Link></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <p className="mt-10 text-[var(--text-2)]">Made by <a href="https://tinobritty.in" className="underline underline-offset-4 hover:text-white">Tino Britty</a></p>
        <p aria-hidden className="display -mb-[0.2em] mt-10 select-none text-[34vw] leading-[0.85] text-[#1D2150] md:text-[17rem] lg:text-[21rem]">Crew</p>
      </div>
    </footer>
  );
}
