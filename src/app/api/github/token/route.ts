import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { token } = body;

    if (!token) {
      return NextResponse.json({ error: "Missing GitHub token" }, { status: 400 });
    }

    // Store the GitHub token in CandidateProfile
    const profile = await prisma.candidateProfile.update({
      where: { userId: session.user.id },
      data: { githubToken: token },
    });

    return NextResponse.json({ success: true, message: "GitHub token stored securely" });
  } catch (error: any) {
    console.error("GitHub token storage error:", error);
    return NextResponse.json({ error: error.message || "Failed to store token" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
  }

  try {
    const profile = await prisma.candidateProfile.findUnique({
      where: { userId: session.user.id },
      select: { githubToken: true },
    });

    const hasToken = !!profile?.githubToken;
    return NextResponse.json({ hasToken });
  } catch (error: any) {
    console.error("GitHub token check error:", error);
    return NextResponse.json({ hasToken: false });
  }
}
