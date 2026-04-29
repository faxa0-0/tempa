import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const secret = new TextEncoder().encode(
  process.env.JWT_SECRET ?? "coin-assessment-secret"
);

const PUBLIC = ["/login", "/api/auth/login"];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (PUBLIC.some((p) => pathname.startsWith(p))) return NextResponse.next();

  const token = req.cookies.get("coin_session")?.value;
  if (!token) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  try {
    const { payload } = await jwtVerify(token, secret);
    const role = payload.role as string;

    if (pathname === "/") {
      return NextResponse.redirect(new URL(role === "admin" ? "/dashboard" : "/start", req.url));
    }

    // Admin trying to access intern routes
    if (pathname.startsWith("/start") || pathname.startsWith("/test") || pathname.startsWith("/result")) {
      if (role !== "intern") return NextResponse.redirect(new URL("/", req.url));
    }

    // Intern trying to access admin routes
    if (
      pathname === "/dashboard" ||
      pathname.startsWith("/interns") ||
      pathname.startsWith("/questions") ||
      pathname.startsWith("/settings")
    ) {
      if (role !== "admin") return NextResponse.redirect(new URL("/start", req.url));
    }

    return NextResponse.next();
  } catch {
    return NextResponse.redirect(new URL("/login", req.url));
  }
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/auth).*)"],
};
