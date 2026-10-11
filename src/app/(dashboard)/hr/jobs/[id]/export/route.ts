import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { NextResponse } from "next/server";
import { getJobAccess } from "@/lib/job-access";

function escapeCsv(value: string) {
  if (value.includes("\"") || value.includes(",") || value.includes("\n")) {
    return `"${value.replace(/\"/g, "\"\"")}"`;
  }
  return value;
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user || (session.user.role !== "hr" && session.user.role !== "admin")) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const { id } = await params;

  const job = await prisma.job.findUnique({
    where: { id },
    select: { id: true, slug: true, title: true, postedById: true },
  });

  if (!job) return new NextResponse("Not found", { status: 404 });

  const access = await getJobAccess(job.id, session.user);
  if (!access.canManageApplicants) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  const applications = await prisma.application.findMany({
    where: { jobId: id },
    orderBy: { createdAt: "desc" },
    select: {
      status: true,
      createdAt: true,
      user: { select: { name: true, email: true } },
    },
  });

  const headers = ["Name", "Email", "Status", "Applied At"];
  const rows = applications.map((app) => [
    escapeCsv(app.user.name ?? "Unknown"),
    escapeCsv(app.user.email ?? ""),
    escapeCsv(app.status),
    escapeCsv(app.createdAt.toISOString()),
  ]);

  const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename=\"job-${job.slug}-applicants.csv\"`,
    },
  });
}
