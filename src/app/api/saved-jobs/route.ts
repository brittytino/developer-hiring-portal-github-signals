import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });

  const saved = await prisma.savedJob.findMany({ where: { userId: session.user.id }, include: { job: true } });
  return NextResponse.json(saved);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });

  const body = await req.json();
  const jobId = body?.jobId;
  if (!jobId) return NextResponse.json({ error: "Missing jobId" }, { status: 400 });

  try {
    const created = await prisma.savedJob.create({ data: { userId: session.user.id, jobId } });
    return NextResponse.json(created, { status: 201 });
  } catch (err: any) {
    if ((err?.code) === "P2002") {
      // unique constraint — already saved
      return NextResponse.json({ message: "Already saved" }, { status: 200 });
    }
    console.error(err);
    return NextResponse.json({ error: "Could not save job" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });

  const url = new URL(req.url);
  const jobId = url.searchParams.get("jobId");
  if (!jobId) return NextResponse.json({ error: "Missing jobId" }, { status: 400 });

  try {
    await prisma.savedJob.deleteMany({ where: { userId: session.user.id, jobId } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to remove" }, { status: 500 });
  }
}
