import { NextResponse, type NextRequest } from "next/server";

/**
 * Sends visitors without a session to the sign-in page before anything
 * renders. This is only for convenience: the API checks every request.
 */
export function proxy(request: NextRequest) {
  if (request.cookies.has("plms_session")) return NextResponse.next();
  return NextResponse.redirect(new URL("/login", request.url));
}

// A browser asks for the manifest, the icons, and the worker without a session.
export const config = {
  matcher: [
    "/((?!api/|_next/|icons/|(?:login|sw\\.js|manifest\\.webmanifest|favicon\\.ico|icon\\.svg|apple-icon\\.png)$).*)",
  ],
};
