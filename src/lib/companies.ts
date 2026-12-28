import slugify from "slugify";
import { normalizeSkill } from "@/lib/scoring";

/** Companies have no table of their own: they are the names on live roles, grouped by slug. */

export function companySlug(name: string): string {
  const slug = slugify(name, { lower: true, strict: true });
  if (slug) return slug;
  // Names with no Latin letters still need an address that stays the same.
  return `company-${[...name.trim()].reduce((n, c) => (n * 31 + c.codePointAt(0)!) >>> 0, 7).toString(36)}`;
}

export const companyPath = (name: string) => `/companies/${companySlug(name)}`;

const MOODS = ["day", "aurora", "dusk", "dawn"] as const;
/** The scene a company's pages use. It comes from the slug, so it never changes. */
export const companyMood = (name: string) => MOODS[[...companySlug(name)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 3) % MOODS.length]!;

/** The most common value, and the earliest one on a tie. */
function mostCommon<T>(values: T[]): T | undefined {
  const counts = new Map<T, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0];
}

/** Skills by how many roles ask for them. Spellings of one skill are counted together. */
export function skillCounts(jobs: { skills: string[] }[]): { label: string; value: number }[] {
  const names = new Map<string, string[]>();
  for (const { skills } of jobs) {
    const seen = new Set<string>();
    for (const s of skills) {
      const key = normalizeSkill(s);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      const spellings = names.get(key);
      if (spellings) spellings.push(s);
      else names.set(key, [s]);
    }
  }
  return [...names.values()].map((n) => ({ label: mostCommon(n)!, value: n.length })).sort((a, b) => b.value - a.value || a.label.localeCompare(b.label));
}

type CompanyJob = { company: string; logoUrl: string | null; location: string | null; isRemote: boolean; skills: string[] };
export type Company = { slug: string; name: string; logoUrl: string | null; roles: number; remote: number; locations: string[]; skills: string[] };

/** One entry per company, most open roles first. Give it the newest roles first. */
export function groupCompanies(jobs: CompanyJob[]): Company[] {
  const groups = new Map<string, CompanyJob[]>();
  for (const job of jobs) {
    const slug = companySlug(job.company);
    const group = groups.get(slug);
    if (group) group.push(job);
    else groups.set(slug, [job]);
  }
  return [...groups]
    .map(([slug, list]) => ({
      slug,
      name: mostCommon(list.map((j) => j.company.trim()))!,
      logoUrl: list.find((j) => j.logoUrl)?.logoUrl ?? null,
      roles: list.length,
      remote: list.filter((j) => j.isRemote).length,
      locations: jobLocations(list),
      skills: skillCounts(list).map((s) => s.label),
    }))
    .sort((a, b) => b.roles - a.roles || a.name.localeCompare(b.name));
}

/** Named places, without "Remote" and repeats. */
export function jobLocations(jobs: { location: string | null }[]): string[] {
  const places = jobs.map((j) => j.location?.trim()).filter((l): l is string => !!l && !/^remote\b/i.test(l));
  return [...new Map(places.map((p) => [p.toLowerCase(), p])).values()];
}
