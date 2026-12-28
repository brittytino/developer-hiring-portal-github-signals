import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

function getDashboardForRole(role?: string | null) {
  if (role === "admin") return "/admin/users";
  if (role === "hr") return "/hr/dashboard";
  return "/dev";
}

export default auth((req: NextRequest & { auth: { user?: { role?: string } } | null }) => {
  const { pathname } = req.nextUrl;
  const session = req.auth;

  const isLoggedIn = !!session?.user;
  const role = session?.user?.role;
  const target = getDashboardForRole(role);

  // Public routes
  if (
    pathname === "/" ||
    pathname.startsWith("/jobs") ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/api/auth") ||
    pathname.startsWith("/developers") ||
    pathname.startsWith("/hiring-teams") ||
    pathname.startsWith("/how-it-works") ||
    pathname.startsWith("/help") ||
    pathname.startsWith("/companies") ||
    pathname.startsWith("/privacy") ||
    pathname.startsWith("/terms")
  ) {
    return NextResponse.next();
  }

  if (!isLoggedIn) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (pathname.startsWith("/admin")) {
    if (role !== "admin") return NextResponse.redirect(new URL(target, req.url));
    return NextResponse.next();
  }

  if (pathname.startsWith("/hr")) {
    if (role !== "hr" && role !== "admin") {
      return NextResponse.redirect(new URL(target, req.url));
    }
    return NextResponse.next();
  }

  if (pathname.startsWith("/dashboard")) {
    if (role !== "candidate") return NextResponse.redirect(new URL(target, req.url));
    return NextResponse.redirect(new URL("/dev", req.url));
  }

  if (
    pathname.startsWith("/dev") ||
    pathname.startsWith("/applications") ||
    pathname.startsWith("/profile") ||
    pathname.startsWith("/insights") ||
    pathname.startsWith("/alerts") ||
    pathname.startsWith("/hiring")
  ) {
    if (role !== "candidate") return NextResponse.redirect(new URL(target, req.url));
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/((?!api|_vercel|_next/static|_next/image|favicon.ico|manifest.json|robots.txt|sitemap.xml|HeroCharacter.png|og.png|apple-touch-icon.png|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
