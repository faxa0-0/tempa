import { NextResponse } from "next/server";

export async function POST() {
  const res = NextResponse.redirect(new URL("/login", process.env.NEXT_PUBLIC_URL ?? "http://localhost:3000"));
  res.cookies.delete("coin_session");
  return res;
}

export async function GET() {
  const res = NextResponse.redirect(new URL("/login", process.env.NEXT_PUBLIC_URL ?? "http://localhost:3000"));
  res.cookies.delete("coin_session");
  return res;
}
