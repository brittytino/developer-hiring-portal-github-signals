import { auth } from "@/lib/auth";
import { applicationSide } from "@/lib/conversations";
import { prisma } from "@/lib/db";
import { toIcs } from "@/lib/ics";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return new Response("Unauthorized", { status: 401 });
  const interview = await prisma.interview.findUnique({ where: { id: (await params).id } });
  const found = interview && (await applicationSide(interview.applicationId, session.user));
  if (!interview || !found) return new Response("Not found", { status: 404 });
  const { app, side } = found;
  const ics = toIcs({
    ...interview,
    title: `${interview.title}: ${side === "team" ? app.user.name ?? "Candidate" : app.job.company}`,
    description: [`${app.job.title} at ${app.job.company}`, interview.note].filter(Boolean).join("\n\n"),
    status: interview.status === "confirmed" ? "CONFIRMED" : interview.status === "proposed" ? "TENTATIVE" : "CANCELLED",
  });
  return new Response(ics, { headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'attachment; filename="interview.ics"', "Cache-Control": "private, no-store" } });
}
