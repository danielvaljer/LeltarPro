import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "@/auth";

export async function proxy(request: NextRequest) {
  const session = await auth();
  const { pathname } = request.nextUrl;

  const isProtectedRoute = pathname.startsWith("/dashboard");
  const isAuthPage = pathname === "/" || pathname === "/register";

  if (pathname === "/undefined") {
    return NextResponse.redirect(new URL("/", request.url));
  }

  // Ha a felhasználó a dashboardra próbál menni, de nincs bejelentkezve
  if (isProtectedRoute && !session) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  // Ha a felhasználó be van jelentkezve, ne maradjon a login/regisztráció oldalon
  if (isAuthPage && session) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};