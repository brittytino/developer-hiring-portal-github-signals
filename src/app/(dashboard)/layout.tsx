import { Sidebar } from "@/components/layout/sidebar";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  return (
    <div style={{ height: "100dvh", background: "var(--bg)" }} className="overflow-hidden">
      <Sidebar
        role={session.user.role}
        user={{
          name: session.user.name,
          image: session.user.image,
          slug: session.user.slug,
        }}
      />
      <main className="lg:pl-56 h-full overflow-y-auto">
        <div className="page-root py-8">{children}</div>
      </main>
    </div>
  );
}
