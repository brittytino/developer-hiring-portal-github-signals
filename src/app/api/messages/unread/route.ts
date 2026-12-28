import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { unreadWhere } from "@/lib/conversations";
import { prisma } from "@/lib/db";

/** Unread message count for the navigation. */
export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ count: await prisma.message.count({ where: unreadWhere(session.user) }) }, { headers: { "Cache-Control": "private, no-store" } });
}
