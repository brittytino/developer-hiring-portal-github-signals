import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getJobAccess } from "@/lib/job-access";
import { STAGE_LABEL } from "@/lib/pipeline";
import { formatDate } from "@/lib/utils";
import { loadApplicants } from "@/components/hr/applicants";
import { toCsv } from "@/components/hr/csv";

/** Applicants as a spreadsheet, with the same filters and order as the page. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user || (session.user.role !== "hr" && session.user.role !== "admin")) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const { id } = await params;
  const job = await prisma.job.findUnique({ where: { id }, select: { id: true, slug: true, skills: true, difficulty: true } });
  if (!job) return new NextResponse("Not found", { status: 404 });
  const access = await getJobAccess(job.id, session.user);
  if (!access.canManageApplicants) return new NextResponse("Forbidden", { status: 403 });

  const search = new URL(request.url).searchParams;
  const { list } = await loadApplicants(job, {
    status: search.get("status") ?? undefined, q: search.get("q") ?? undefined, sort: search.get("sort") ?? undefined,
  });

  const csv = toCsv([
    ["Name", "Email", "Stage", "Match", "GitHub Signal", "Skills they have", "Close skills", "Missing skills", "Location", "Task score", "Team rating", "Applied"],
    ...list.map(({ user, status, match, task, rating, createdAt }) => [
      user.name ?? "Unnamed", user.email, STAGE_LABEL[status], match.score, match.signal,
      match.matchedSkills.join("; "), match.relatedSkills.join("; "), match.missingSkills.join("; "),
      user.profile?.location, task?.totalScore, rating, formatDate(createdAt),
    ]),
  ]);

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${job.slug}-applicants.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
