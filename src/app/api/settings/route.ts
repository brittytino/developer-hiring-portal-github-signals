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
    const { preferences } = body;

    if (!preferences) {
      return NextResponse.json({ error: "Missing preferences data" }, { status: 400 });
    }

    // Merge new preferences with existing ones
    const currentProfile = await prisma.candidateProfile.findUnique({
      where: { userId: session.user.id },
      select: { preferences: true },
    });
    
    let existingPreferences = {};
    if (currentProfile?.preferences) {
       existingPreferences = typeof currentProfile.preferences === 'string' 
         ? JSON.parse(currentProfile.preferences) 
         : currentProfile.preferences;
    }

    const updatedPreferences = {
      ...existingPreferences,
      ...preferences
    };

    // Store the preferences in CandidateProfile
    await prisma.candidateProfile.update({
      where: { userId: session.user.id },
      data: { preferences: updatedPreferences },
    });

    return NextResponse.json({ success: true, message: "Settings saved securely" });
  } catch (error: any) {
    console.error("Settings storage error:", error);
    return NextResponse.json({ error: error.message || "Failed to save settings" }, { status: 500 });
  }
}
