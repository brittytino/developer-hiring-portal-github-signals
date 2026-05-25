import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { calculateProfileCompletion } from "@/lib/profile";
import { NextResponse } from "next/server";

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ score: 0 }, { status: 401 });
  }

  try {
    const profile = await prisma.candidateProfile.findUnique({
      where: { userId: session.user.id },
    });

    const { score } = calculateProfileCompletion({
      ...profile,
      name: session.user.name ?? null,
      email: session.user.email ?? null,
    });

    return NextResponse.json({ score });
  } catch (error) {
    console.error("Error fetching profile score:", error);
    return NextResponse.json({ score: 0 }, { status: 500 });
  }
}
