import { JobForm } from "@/components/hr/job-form";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function NewJobPage() {
  const session = await auth();
  if (!session?.user || (session.user.role !== "hr" && session.user.role !== "admin")) {
    redirect("/");
  }

  return <JobForm mode="create" viewerRole={session.user.role} />;
}
