import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { JobForm } from "@/components/hr/job-form";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "Post a role", robots: { index: false, follow: false } };

export default async function NewJobPage() {
  const session = await auth();
  if (!session?.user || (session.user.role !== "hr" && session.user.role !== "admin")) redirect("/");

  return (
    <div className="page page-narrow">
      <PageHeader title="Post a role" how="jobForm" />
      <JobForm isAdmin={session.user.role === "admin"} />
    </div>
  );
}
