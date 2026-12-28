import { prisma } from "@/lib/db";
import { normalizeSkill } from "@/lib/scoring";

/** Skills asked for most on roles that have been published, for suggesting while one is written. */
export async function commonJobSkills(limit = 40): Promise<string[]> {
  const rows = await prisma.$queryRaw<{ skill: string }[]>`
    SELECT s AS skill FROM "Job", unnest("skills") AS s
    WHERE "publishedAt" IS NOT NULL AND length(s) BETWEEN 1 AND 40
    GROUP BY s ORDER BY count(*) DESC, s LIMIT ${limit * 2}`;
  // The same skill spelled two ways is suggested once, in its commoner spelling.
  const seen = new Set<string>();
  return rows.map((r) => r.skill).filter((s) => { const k = normalizeSkill(s); return !seen.has(k) && !!seen.add(k); }).slice(0, limit);
}
