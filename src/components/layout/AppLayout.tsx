"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import { Navbar } from "./Navbar";
import { Sidebar } from "./sidebar";

export function AppLayout({ children, session }: { children: React.ReactNode, session: any }) {
  const pathname = usePathname();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  
  // Marketing / Public routes
  const isPublicRoute = pathname === "/" || 
                        pathname === "/login" || 
                        pathname === "/developers" || 
                        pathname === "/hiring-teams" || 
                        pathname === "/how-it-works" || 
                        pathname === "/privacy" || 
                        pathname === "/terms" ||
                        pathname.startsWith("/dev/") || // Public dev profiles
                        pathname === "/jobs"; // Assuming public jobs board is /jobs but logged-in candidates also use it. Wait, if a logged-in user goes to /jobs, they should see the sidebar!

  // Let's refine the logic. If there is NO session, it's always a public layout.
  // If there IS a session, but they are on a purely marketing page (like /), maybe we redirect them anyway (page.tsx redirects).
  // But for public profiles like `/dev/[slug]`, we shouldn't show the sidebar if they are not logged in.
  // If they ARE logged in, should they see the sidebar on `/dev/[slug]`? Yes, it's a platform feature.
  
  // Actually, if we use a specific set of routes where sidebar is EXPLICITLY HIDDEN:
  const hideSidebarRoutes = ["/", "/login", "/developers", "/hiring-teams", "/how-it-works", "/privacy", "/terms"];
  
  const showSidebar = session?.user && !hideSidebarRoutes.includes(pathname);

  if (!showSidebar) {
    return (
      <div className="flex flex-col h-[100dvh] overflow-hidden bg-[var(--bg)]">
        <Navbar session={session} onMenuClick={() => {}} isDashboard={false} />
        <main className="flex-1 overflow-y-auto mt-16 relative">
          {children}
        </main>
      </div>
    );
  }

  // Authenticated Dashboard Layout
  return (
    <div className="flex h-[100dvh] overflow-hidden bg-[var(--surface-50)] dark:bg-[#060a14]">
      {/* Sidebar */}
      <Sidebar 
        session={session} 
        mobileOpen={mobileSidebarOpen} 
        setMobileOpen={setMobileSidebarOpen} 
      />
      
      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative bg-[var(--bg)] lg:rounded-l-3xl lg:border-l border-[var(--border)] shadow-2xl">
        <Navbar 
          session={session} 
          onMenuClick={() => setMobileSidebarOpen(true)} 
          isDashboard={true} 
        />
        
        <main className="flex-1 overflow-y-auto p-4 md:p-8 mt-16">
          <div className="max-w-6xl mx-auto w-full">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
