import { NextResponse } from "next/server";
import { verifyAuthToken } from "./lib/auth";

// Tutor pages a signed-out tutor has to reach: signing in, signing up and
// resetting a forgotten password (the reset email links to /tutor/reset-password).
const PUBLIC_TUTOR_PATHS = new Set([
  "/tutor/login",
  "/tutor/signup",
  "/tutor/forgot-password",
  "/tutor/reset-password",
]);

export async function proxy(request) {
  const response = NextResponse.next();

  applySecurityHeaders(response);

  const pathname = request.nextUrl.pathname;

  const needsAdmin = pathname.startsWith("/admin") && pathname !== "/admin/login";
  // Match the /tutor section only, not paths that merely start with the same
  // letters (the old public /tutors/* profile URLs used to redirect here).
  const inTutorSection = pathname === "/tutor" || pathname.startsWith("/tutor/");
  const needsTutor = inTutorSection && !PUBLIC_TUTOR_PATHS.has(pathname);

  if (needsAdmin || needsTutor) {
    return await handleProtectedRoute(request, { needsAdmin, needsTutor });
  }

  if (pathname.startsWith("/api/") || pathname.startsWith("/quotes/")) {
    response.headers.set("X-API-Version", "1.0");
  }

  return response;
}

async function handleProtectedRoute(request, { needsAdmin, needsTutor }) {
  const token = request.cookies.get("auth_token")?.value;
  const loginPath = needsAdmin ? "/admin/login" : "/tutor/login";

  if (!token) {
    const redirect = NextResponse.redirect(new URL(loginPath, request.url));
    applySecurityHeaders(redirect);
    return redirect;
  }

  const session = await verifyAuthToken(token);
  if (!session) {
    const redirect = NextResponse.redirect(new URL(loginPath, request.url));
    applySecurityHeaders(redirect);
    return redirect;
  }

  if (
    needsAdmin &&
    (session.type !== "admin" || !session.roles?.includes("admin"))
  ) {
    const redirect = NextResponse.redirect(new URL("/admin/login", request.url));
    applySecurityHeaders(redirect);
    return redirect;
  }

  if (
    needsTutor &&
    (session.type !== "tutor" || !session.roles?.includes("tutor"))
  ) {
    const redirect = NextResponse.redirect(new URL("/tutor/login", request.url));
    applySecurityHeaders(redirect);
    return redirect;
  }

  const response = NextResponse.next();
  applySecurityHeaders(response);
  return response;
}

function applySecurityHeaders(response) {
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("X-Middleware-Executed", "true");
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public files (images, etc.)
     */
    "/((?!_next/static|_next/image|favicon.ico|images|.*\\.svg|.*\\.png|.*\\.jpg).*)",
  ],
};

