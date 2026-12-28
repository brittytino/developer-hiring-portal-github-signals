import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getMyHiringAccessRequest } from "@/actions/hiring-access-actions";
import { auth } from "@/lib/auth";
import HiringAccessClient from "@/components/dashboard/HiringAccessClient";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "Hiring access | Crew" };

export default async function HiringAccessPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role === "hr" || session.user.role === "admin") redirect("/hr/dashboard");

  const request = await getMyHiringAccessRequest();

  return (
    <div className="page page-narrow">
      <PageHeader title="Hiring access" sub="Ask to post roles and review applicants. An admin reads every request." how="hiringAccess" />
      {/* A new submission remounts this, so it shows the saved request instead of the form. */}
      <HiringAccessClient key={request?.updatedAt.toISOString()} request={request} />
    </div>
  );
}
