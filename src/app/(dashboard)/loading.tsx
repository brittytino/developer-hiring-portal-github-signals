"use client";

import { usePathname } from "next/navigation";
import { DashboardSkeleton, ListSkeleton } from "@/components/marketing/skeletons";

export default function DashboardLoading() {
  const pathname = usePathname();
  return pathname === "/dev" || pathname === "/hr/dashboard" ? <DashboardSkeleton /> : <ListSkeleton />;
}
