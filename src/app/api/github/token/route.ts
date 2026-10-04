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
    await prisma.candidateProfile.upsert({
      where: { userId: session.user.id },
      create: { userId: session.user.id, githubToken: token.trim() },
      update: { githubToken: token.trim() },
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
    const [profile, account] = await Promise.all([
      prisma.candidateProfile.findUnique({
        where: { userId: session.user.id },
        select: { githubToken: true },
      }),
      prisma.account.findFirst({
        where: { userId: session.user.id, provider: "github" },
        select: { access_token: true },
      }),
    ]);

    const hasToken = !!(profile?.githubToken || account?.access_token || process.env.GITHUB_TOKEN);
    return NextResponse.json({ hasToken });
  } catch (error: any) {
    console.error("GitHub token check error:", error);
    return NextResponse.json({ hasToken: false });
  }
}
