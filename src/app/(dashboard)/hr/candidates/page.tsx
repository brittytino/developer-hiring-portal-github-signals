import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import Link from "next/link";
import { CandidateCard } from "@/components/profile/candidate-card";
import { Search, Filter, Users } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Candidates — Crew",
  description: "Browse and evaluate developer candidates using real GitHub signals.",
  robots: { index: false, follow: false },
};

interface SearchParams {
  lang?: string;
  exp?: string;
  stars?: string;
  loc?: string;
  avail?: string;
  q?: string;
}

const languages = [
  "TypeScript", "JavaScript", "Python", "Go", "Rust",
  "Java", "Ruby", "C++", "Kotlin", "Swift",
];

const experienceLevels = [
  { value: "junior", label: "Junior" },
  { value: "mid", label: "Mid-Level" },
  { value: "senior", label: "Senior" },
  { value: "staff", label: "Staff" },
  { value: "principal", label: "Principal" },
];

export default async function HRCandidatesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const session = await auth();
  if (
    !session?.user ||
    (session.user.role !== "hr" && session.user.role !== "admin")
  ) {
    redirect("/");
  }

  const params = await searchParams;

  const where: Record<string, unknown> = { role: "candidate" };
  const profileWhere: Record<string, unknown> = {};

  if (params.lang) profileWhere.topLanguages = { has: params.lang };
  if (params.exp) profileWhere.experienceLevel = params.exp;
  
  if (params.stars) {
    const stars = parseInt(params.stars, 10);
    if (!isNaN(stars)) {
      profileWhere.stars = { gte: stars };
    }
  }

  if (params.loc) profileWhere.location = { contains: params.loc, mode: "insensitive" };
  if (params.avail) profileWhere.availability = { contains: params.avail, mode: "insensitive" };

  if (Object.keys(profileWhere).length > 0) where.profile = profileWhere;

  if (params.q) {
    where.OR = [
      { name: { contains: params.q, mode: "insensitive" } },
      { email: { contains: params.q, mode: "insensitive" } },
    ];
  }

  const candidates = await prisma.user.findMany({
    where: { ...where, slug: { not: null } },
    select: {
      id: true,
      slug: true,
      name: true,
      image: true,
      profile: {
        select: {
          primaryRole: true,
          experienceLevel: true,
          topLanguages: true,
          stars: true,
          repoCount: true,
          followers: true,
          topRepo: true,
          location: true,
          availability: true,
          reputationScore: true,
          skills: true,
        },
      },
    },
    orderBy: [
      { profile: { reputationScore: "desc" } },
      { createdAt: "desc" },
    ],
    take: 60,
  });

  const hasFilters = Object.values(params).some(Boolean);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Candidates</h1>
          <p className="page-sub">
            {candidates.length} developer{candidates.length !== 1 ? "s" : ""} —
            ranked by GitHub reputation
          </p>
        </div>
      </div>

      {/* Filters */}
      <form method="GET" className="space-y-3">
        <div className="flex items-center gap-2">
          <div className="relative flex-1 max-w-sm">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5"
              style={{ color: "var(--muted)" }}
            />
            <input
              name="q"
              defaultValue={params.q}
              type="text"
              placeholder="Search by name or email…"
              className="field pl-9"
            />
          </div>
          <button type="submit" className="btn btn-primary">
            <Filter className="h-3.5 w-3.5" />
            Filter
          </button>
          {hasFilters && (
            <Link href="/hr/candidates" className="btn btn-ghost">
              Clear
            </Link>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            name="lang"
            defaultValue={params.lang ?? ""}
            className="field h-9 w-auto cursor-pointer"
          >
            <option value="">All languages</option>
            {languages.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>

          <select
            name="exp"
            defaultValue={params.exp ?? ""}
            className="field h-9 w-auto cursor-pointer"
          >
            <option value="">All levels</option>
            {experienceLevels.map((e) => (
              <option key={e.value} value={e.value}>
                {e.label}
              </option>
            ))}
          </select>

          <select
            name="stars"
            defaultValue={params.stars ?? ""}
            className="field h-9 w-auto cursor-pointer"
          >
            <option value="">Any stars</option>
            <option value="10">10+ stars</option>
            <option value="50">50+ stars</option>
            <option value="100">100+ stars</option>
            <option value="500">500+ stars</option>
            <option value="1000">1,000+ stars</option>
          </select>
        </div>
      </form>

      {/* Grid */}
      {candidates.length === 0 ? (
        <div className="panel flex flex-col items-center justify-center py-20 text-center">
          <Users
            className="h-10 w-10 mb-3"
            style={{ color: "var(--muted)" }}
          />
          <p className="text-sm font-medium" style={{ color: "var(--text-2)" }}>
            No candidates match your filters
          </p>
          {hasFilters && (
            <Link
              href="/hr/candidates"
              className="mt-3 text-sm"
              style={{ color: "var(--blue-light)" }}
            >
              Clear filters
            </Link>
          )}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {candidates.map((c) => (
            <CandidateCard
              key={c.id}
              candidate={{ ...c, slug: c.slug! }}
              href={`/hr/candidates/${c.slug}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
