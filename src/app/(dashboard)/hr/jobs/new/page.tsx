import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { JobForm } from "@/components/hr/job-form";
import { PageHero } from "@/components/ui/page-hero";
import { commonJobSkills } from "@/lib/job-skills";

export const metadata: Metadata = { title: "Post a role", robots: { index: false, follow: false } };

export default async function NewJobPage() {
  const session = await auth();
  if (!session?.user || (session.user.role !== "hr" && session.user.role !== "admin")) redirect("/");

  const skillIdeas = await commonJobSkills();
  return (
    <div className="page">
      <PageHero title="Post a role" sub="Say what the work is, what it pays and which skills count. It takes about five minutes." how="jobForm" pose="code" mood="dawn" />
      <JobForm isAdmin={session.user.role === "admin"} skillIdeas={skillIdeas} />
    </div>
  );
}
