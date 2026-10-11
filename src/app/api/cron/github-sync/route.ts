import { NextResponse, type NextRequest } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { syncCandidatesBatch } from "@/lib/github-sync";

// Called by the daily GitHub Actions workflow (.github/workflows/github-sync.yml).
// Each call syncs a small batch and returns `nextCursor`; the workflow keeps calling until
// it is null, so the job never hits the serverless time limit.
export const maxDuration = 60;
export const dynamic = "force-dynamic";

function authorized(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const header = req.headers.get("authorization") ?? "";
  const expected = Buffer.from(`Bearer ${secret}`);
  const given = Buffer.from(header);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

async function handle(req: NextRequest) {
  if (!process.env.CRON_SECRET) {
    return NextResponse.json({ error: "CRON_SECRET is not configured" }, { status: 500 });
  }
  if (!authorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const params = req.nextUrl.searchParams;
  const cursor = params.get("cursor") || null;
  const limit = Math.min(Math.max(Number(params.get("limit")) || 5, 1), 20);

  const { results, nextCursor } = await syncCandidatesBatch({
    cursor,
    limit,
    timeBudgetMs: 40_000,
  });

  const summary = {
    synced: results.filter((r) => r.status === "synced").length,
    skipped: results.filter((r) => r.status === "skipped").length,
    failed: results.filter((r) => r.status === "failed").length,
  };
  for (const r of results) {
    if (r.status !== "synced") console.warn(`[github-sync] ${r.status} ${r.username ?? r.userId}: ${r.error}`);
  }

  return NextResponse.json({
    ...summary,
    nextCursor,
    results: results.map((r) => ({
      username: r.username ?? null,
      status: r.status,
      token: r.token,
      repos: r.repos,
      privateRepos: r.privateRepos,
      error: r.error,
    })),
  });
}

export const GET = handle;
export const POST = handle;
