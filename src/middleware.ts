import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth";

function getDashboardForRole(role?: string | null) {
  if (role === "admin") return "/admin/users";
  if (role === "hr") return "/hr/dashboard";
  return "/dev";
}

export async function middleware(request: NextRequest) {
  const session = await auth();
  const { pathname } = request.nextUrl;

  if (!session?.user) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  const role = session.user.role;
  const target = getDashboardForRole(role);

  if (pathname.startsWith("/admin")) {
    if (role !== "admin") return NextResponse.redirect(new URL(target, request.url));
    return NextResponse.next();
  }

  if (pathname.startsWith("/hr")) {
    if (role !== "hr" && role !== "admin") return NextResponse.redirect(new URL(target, request.url));
    return NextResponse.next();
  }

  if (pathname.startsWith("/dashboard")) {
    if (role !== "candidate") return NextResponse.redirect(new URL(target, request.url));
    return NextResponse.redirect(new URL("/dev", request.url));
  }

  if (
    pathname.startsWith("/dev") ||
    pathname.startsWith("/applications") ||
    pathname.startsWith("/profile") ||
    pathname.startsWith("/hiring")
  ) {
    if (role !== "candidate") return NextResponse.redirect(new URL(target, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/hr/:path*",
    "/dashboard/:path*",
    "/dev/:path*",
    "/applications/:path*",
    "/profile/:path*",
    "/hiring/:path*",
  ],
};
