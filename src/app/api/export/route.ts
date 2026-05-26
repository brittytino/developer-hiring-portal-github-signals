import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { NextResponse } from "next/server";
import { apiRatelimit } from "@/lib/rate-limit";

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const { success } = await apiRatelimit.limit(session.user.id);
  if (!success) {
    return new NextResponse("Too Many Requests", { status: 429 });
  }

  try {
    const userData = await prisma.user.findUnique({
      where: { id: session.user.id },
      include: {
        profile: true,
        applications: {
          include: {
            job: { select: { title: true, company: true } }
          }
        },
        savedJobs: {
          include: {
            job: { select: { title: true, company: true } }
          }
        },
        postedJobs: true
      },
    });

    if (!userData) {
      return new NextResponse("User not found", { status: 404 });
    }

    const json = JSON.stringify(userData, null, 2);
    
    return new NextResponse(json, {
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="crew_data_export_${new Date().toISOString().split('T')[0]}.json"`,
      },
    });
  } catch (error) {
    console.error("Export data error:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
