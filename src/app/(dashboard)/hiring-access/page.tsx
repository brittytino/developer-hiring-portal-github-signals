import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getMyHiringAccessRequest } from "@/actions/hiring-access-actions";
import HiringAccessClient from "@/components/dashboard/HiringAccessClient";

export default async function HiringAccessPage() {
  const session = await auth();
  
  if (!session?.user) {
    redirect("/login");
  }

  if (session.user.role === "hr" || session.user.role === "admin") {
    redirect("/hr/dashboard");
  }

  const existing = await getMyHiringAccessRequest();

  return <HiringAccessClient session={session} initialExisting={existing} />;
}
