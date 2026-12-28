"use client";

import { usePathname } from "next/navigation";
import { JobSkeleton, ListSkeleton } from "@/components/marketing/skeletons";

export default function Loading() {
  const pathname = usePathname();
  if (pathname === "/jobs") return <ListSkeleton narrow />;
  if (pathname.startsWith("/jobs/")) return <JobSkeleton />;
  // The landing hero is black; hold its space so the page doesn't flash white first.
  if (pathname === "/") return <div className="h-dvh bg-black" role="status" aria-label="Loading" />;
  return <div className="min-h-[70dvh]" role="status" aria-label="Loading" />;
}
