"use client";

import { usePathname } from "next/navigation";
import { BoardSkeleton, JobSkeleton } from "@/components/marketing/skeletons";

export default function Loading() {
  const pathname = usePathname();
  if (pathname === "/jobs" || pathname === "/companies") return <BoardSkeleton />;
  if (pathname.startsWith("/jobs/") || pathname.startsWith("/companies/")) return <JobSkeleton />;
  // The landing hero is black; hold its space so the page doesn't flash white first.
  if (pathname === "/") return <div className="h-dvh bg-black" role="status" aria-label="Loading" />;
  return <div className="min-h-[70dvh]" role="status" aria-label="Loading" />;
}
