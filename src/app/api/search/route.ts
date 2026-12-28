import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { accessibleJobsWhere } from "@/lib/job-access";
import { liveJobsWhere } from "@/lib/jobs";
import { apiRatelimit } from "@/lib/rate-limit";

export type SearchHit = { href: string; title: string; sub: string; kind: "Roles" | "Your postings" | "Candidates" };

/** Search behind the ⌘K dialog. Recruiters find only their own postings and applicants. */
export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const q = new URL(req.url).searchParams.get("q")?.trim().slice(0, 80) ?? "";
  if (q.length < 2) return NextResponse.json({ hits: [] });
  const { success } = await apiRatelimit.limit(`search:${session.user.id}`);
  if (!success) return NextResponse.json({ error: "Too many searches" }, { status: 429 });

  const like = { contains: q, mode: "insensitive" as const };
  const hiring = session.user.role === "hr" || session.user.role === "admin";
  const jobs = accessibleJobsWhere(session.user);
  const [roles, postings, people] = await Promise.all([
    prisma.job.findMany({ where: { AND: [liveJobsWhere(), { OR: [{ title: like }, { company: like }, { skills: { has: q } }] }] }, orderBy: { createdAt: "desc" }, take: 5, select: { slug: true, title: true, company: true } }),
    hiring ? prisma.job.findMany({ where: { AND: [jobs, { OR: [{ title: like }, { company: like }] }] }, orderBy: { createdAt: "desc" }, take: 5, select: { id: true, title: true, company: true } }) : [],
    hiring ? prisma.user.findMany({ where: { slug: { not: null }, applications: { some: { job: jobs } }, OR: [{ name: like }, { email: like }, { profile: { primaryRole: like } }] }, take: 5, select: { slug: true, name: true, profile: { select: { primaryRole: true } } } }) : [],
  ]);
  const hits: SearchHit[] = [
    ...postings.map((j) => ({ kind: "Your postings" as const, href: `/hr/jobs/${j.id}`, title: j.title, sub: j.company })),
    ...people.map((p) => ({ kind: "Candidates" as const, href: `/hr/candidates/${p.slug}`, title: p.name ?? "Developer", sub: p.profile?.primaryRole ?? "Developer" })),
    ...roles.map((j) => ({ kind: "Roles" as const, href: `/jobs/${j.slug}`, title: j.title, sub: j.company })),
  ];
  return NextResponse.json({ hits });
}
