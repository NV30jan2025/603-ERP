import { NextRequest, NextResponse } from "next/server";
import { decrypt } from "@/lib/auth/session";

export async function middleware(request: NextRequest) {
  const session = request.cookies.get("session")?.value;
  const path = request.nextUrl.pathname;

  // Define public routes
  const isPublicRoute = path === "/login" || path.startsWith("/public") || path.startsWith("/api/public");
  
  // If no session and route is not public, redirect to login
  if (!session && !isPublicRoute) {
    return NextResponse.redirect(new URL("/login", request.nextUrl));
  }

  // If session exists, verify it
  if (session) {
    const parsed = await decrypt(session);
    
    // If session is invalid and route is not public, redirect to login
    if (!parsed && !isPublicRoute) {
      const response = NextResponse.redirect(new URL("/login", request.nextUrl));
      response.cookies.delete("session");
      return response;
    }
    
    // If session is valid and user is on login page, redirect to dashboard
    if (parsed && path === "/login") {
      return NextResponse.redirect(new URL("/dashboard", request.nextUrl));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - logo (logo directory)
     * - public (public assets)
     */
    "/((?!_next/static|_next/image|favicon.ico|logo|public).*)",
  ],
};
