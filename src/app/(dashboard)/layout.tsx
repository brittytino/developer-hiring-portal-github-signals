import { Sidebar } from "@/components/layout/sidebar";
import { auth } from "@/lib/auth";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  return (
    <div style={{ height: "100dvh", background: "var(--bg)" }} className="overflow-hidden">
      {session?.user ? (
        <Sidebar
          role={session.user.role}
          user={{
            name: session.user.name,
            image: session.user.image,
            slug: session.user.slug,
          }}
        />
      ) : null}
      <main className={`${session?.user ? "lg:pl-56" : ""} h-full overflow-y-auto`}>
        <div className="page-root py-8">{children}</div>
      </main>
    </div>
  );
}
