import { NextResponse, type NextRequest } from "next/server";

// Quick gate: no session cookie, no portal. The API still checks the session itself on every call.
export function proxy(request: NextRequest) {
  if (!request.cookies.has("dkm_session")) {
    return NextResponse.redirect(new URL("/sign-in", request.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/portal", "/portal/:path*"] };
