import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Briefcase, Home, MapPin, Search } from "lucide-react";
import { prisma } from "@/lib/db";
import { expireJobsIfNeeded, liveJobsWhere } from "@/lib/jobs";
import { groupCompanies } from "@/lib/companies";
import { normalizeSkill } from "@/lib/scoring";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHero } from "@/components/ui/page-hero";
import { Pagination } from "@/components/ui/pagination";

const URL = "https://crew.tinobritty.in/companies";
const TITLE = "Companies hiring developers";
const DESCRIPTION = "Every company with an open developer role on Crew, with the skills they ask for and where they work.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: { title: `${TITLE} | Crew`, description: DESCRIPTION, url: URL },
  twitter: { title: `${TITLE} | Crew`, description: DESCRIPTION },
  alternates: { canonical: URL },
};

const PER_PAGE = 24;

export default async function CompaniesPage({ searchParams }: { searchParams: Promise<{ q?: string | string[]; page?: string | string[] }> }) {
  const params = await searchParams;
  const q = [params.q].flat()[0]?.trim() ?? "";
  await expireJobsIfNeeded();
  const jobs = await prisma.job.findMany({
    where: liveJobsWhere(),
    orderBy: { createdAt: "desc" },
    select: { company: true, logoUrl: true, location: true, isRemote: true, skills: true },
  });

  const all = groupCompanies(jobs);
  const text = q.toLowerCase(), skill = normalizeSkill(q);
  const found = q
    ? all.filter((c) => c.name.toLowerCase().includes(text) || c.locations.some((l) => l.toLowerCase().includes(text)) || c.skills.some((s) => normalizeSkill(s) === skill || s.toLowerCase().includes(text)))
    : all;
  const totalPages = Math.max(1, Math.ceil(found.length / PER_PAGE));
  const page = Math.min(Math.max(1, Number.parseInt([params.page].flat()[0] ?? "1", 10) || 1), totalPages);

  return (
    <div className="page">
      <PageHero search title="Who's hiring" sub="The companies with a role open right now, and what they build with." how="companies" pose="celebrate" mood="aurora">
        <Form action="/companies" role="search" className="relative w-full max-w-[26rem]">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#5C6186]" strokeWidth={2.2} />
          <input
            key={q} type="search" name="q" defaultValue={q} enterKeyHint="search" placeholder="Company, place or skill" aria-label="Search companies"
            className="h-[50px] w-full rounded-full bg-white pl-12 pr-4 text-base font-medium text-[#14163A] placeholder:font-normal placeholder:text-[#5C6186] focus-visible:outline-white"
          />
        </Form>
      </PageHero>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 className="section-title">{found.length.toLocaleString("en-IN")} {found.length === 1 ? "company" : "companies"}{q && ` for “${q}”`}</h2>
        {q ? <Link href="/companies" className="link">Show all</Link> : <Link href="/jobs" className="link">See every role</Link>}
      </div>

      {found.length > 0 ? (
        <ul className="job-grid">
          {found.slice((page - 1) * PER_PAGE, page * PER_PAGE).map((c) => (
            <li key={c.slug} className="panel card-link relative flex min-w-0 flex-col p-5">
              <div className="flex items-center gap-4">
                <Avatar square src={c.logoUrl} name={c.name} size={64} />
                <h3 className="min-w-0 text-xl font-bold leading-tight tracking-tight">
                  <Link href={`/companies/${c.slug}`} className="after:absolute after:inset-0 after:rounded-[22px]">{c.name}</Link>
                </h3>
              </div>
              <ul className="mt-4 space-y-1.5 text-[0.9375rem] font-medium text-[var(--text-2)]">
                <li className="flex items-center gap-2"><Briefcase className="h-[18px] w-[18px] shrink-0 text-[var(--muted-2)]" />{c.roles} open {c.roles === 1 ? "role" : "roles"}</li>
                {c.remote > 0 && <li className="flex items-center gap-2"><Home className="h-[18px] w-[18px] shrink-0 text-[var(--muted-2)]" />{c.remote === c.roles ? (c.roles === 1 ? "Can be done remotely" : "All open to remote") : `${c.remote} open to remote`}</li>}
                {c.locations.length > 0 && <li className="flex items-center gap-2"><MapPin className="h-[18px] w-[18px] shrink-0 text-[var(--muted-2)]" /><span className="min-w-0 truncate">{c.locations.slice(0, 2).join(" and ")}{c.locations.length > 2 && `, ${c.locations.length - 2} more`}</span></li>}
              </ul>
              {c.skills.length > 0 && (
                <ul className="mt-auto flex flex-wrap gap-1.5 pt-4" aria-label="Skills they ask for">
                  {c.skills.slice(0, 4).map((s) => <li key={s} className="tag">{s}</li>)}
                  {c.skills.length > 4 && <li className="self-center text-sm text-[var(--muted)]">and {c.skills.length - 4} more</li>}
                </ul>
              )}
            </li>
          ))}
        </ul>
      ) : q ? (
        <EmptyState pose="search" title={`No company matches “${q}”`} action={<Link href="/companies" className="btn btn-primary">Show all companies</Link>}>Only companies with a role open right now are listed.</EmptyState>
      ) : (
        <EmptyState title="No one is hiring right now">Companies appear here as soon as their first role is approved.</EmptyState>
      )}
      <Pagination page={page} totalPages={totalPages} path="/companies" params={{ q }} />
    </div>
  );
}
