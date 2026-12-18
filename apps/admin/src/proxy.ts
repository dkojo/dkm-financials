import { NextResponse, type NextRequest } from "next/server";

// Everything in the admin app needs a staff session, except the sign-in page itself.
// The API still checks the session and the admin role on every call.
export function proxy(request: NextRequest) {
  if (!request.cookies.has("dkm_admin_session")) {
    return NextResponse.redirect(new URL("/sign-in", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!sign-in|_next/static|_next/image|favicon.ico|robots.txt).*)"],
};
