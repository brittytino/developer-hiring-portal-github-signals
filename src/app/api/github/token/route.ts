import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { encryptToken } from "@/lib/token-crypto";

// Personal GitHub token (optional) — lets the daily sync include the candidate's private repos.
// A read-only fine-grained token is enough: Repository access "All repositories",
// permission "Metadata: Read-only".

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
  }

  try {
    const { token: raw } = (await req.json()) as { token?: string };
    const token = raw?.trim();
    if (!token) {
      return NextResponse.json({ error: "Missing GitHub token" }, { status: 400 });
    }

    // Verify the token works and belongs to the GitHub account this user signed in with.
    const ghRes = await fetch("https://api.github.com/user", {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "Crew-App/1.0 (https://crew.tinobritty.in)",
      },
      cache: "no-store",
    });
    if (!ghRes.ok) {
      return NextResponse.json(
        { error: "GitHub rejected this token. Check that it's copied correctly and hasn't expired." },
        { status: 400 }
      );
    }
    const ghUser = (await ghRes.json()) as { id: number; login: string };

    const account = await prisma.account.findFirst({
      where: { userId: session.user.id, provider: "github" },
      select: { providerAccountId: true },
    });
    if (account && String(ghUser.id) !== account.providerAccountId) {
      return NextResponse.json(
        { error: `This token belongs to @${ghUser.login}, not the GitHub account you signed in with.` },
        { status: 400 }
      );
    }

    const encrypted = encryptToken(token);
    if (!encrypted) {
      console.error("TOKEN_ENCRYPTION_KEY is missing or invalid");
      return NextResponse.json({ error: "Saving tokens is unavailable right now" }, { status: 503 });
    }

    await prisma.candidateProfile.upsert({
      where: { userId: session.user.id },
      create: { userId: session.user.id, githubToken: encrypted, githubUsername: ghUser.login },
      update: { githubToken: encrypted },
    });

    return NextResponse.json({ success: true, message: "GitHub token saved" });
  } catch (error) {
    console.error("GitHub token storage error:", error);
    return NextResponse.json({ error: "Failed to save token" }, { status: 500 });
  }
}

export async function DELETE() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
  }
  await prisma.candidateProfile.updateMany({
    where: { userId: session.user.id },
    data: { githubToken: null },
  });
  return NextResponse.json({ success: true, message: "GitHub token removed" });
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
  }

  try {
    const profile = await prisma.candidateProfile.findUnique({
      where: { userId: session.user.id },
      select: { githubToken: true },
    });
    return NextResponse.json({ hasToken: !!profile?.githubToken });
  } catch (error) {
    console.error("GitHub token check error:", error);
    return NextResponse.json({ hasToken: false });
  }
}
