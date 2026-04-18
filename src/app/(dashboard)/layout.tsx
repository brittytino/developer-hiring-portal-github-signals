import { Sidebar } from "@/components/layout/sidebar";
import { auth } from "@/lib/auth";
import { WebGLBackground } from "@/components/ui/webgl-background";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  return (
    <div style={{ minHeight: "100dvh", background: "var(--bg)" }} className="relative overflow-hidden selection:bg-blue-500/30">
      <WebGLBackground />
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
      <main className={`${session?.user ? "lg:pl-64" : ""} h-full overflow-y-auto relative z-10`}>
        <div className="page-root py-8">{children}</div>
      </main>
    </div>
  );
}
