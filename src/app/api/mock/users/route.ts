import { NextRequest, NextResponse } from "next/server";

// Stateless mock user store — resets on every deploy, consistent within a run
const USERS = [
  { id: 1, name: "Alice Johnson", email: "alice@example.com", role: "admin", age: 32 },
  { id: 2, name: "Bob Smith",     email: "bob@example.com",   role: "user",  age: 28 },
  { id: 3, name: "Carol White",   email: "carol@example.com", role: "user",  age: 24 },
];

export async function GET() {
  return NextResponse.json(USERS);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (!body.name || !body.email) {
      return NextResponse.json(
        { error: "Missing required fields: name, email" },
        { status: 400 }
      );
    }
    const created = { id: Math.floor(Math.random() * 9000) + 1000, ...body };
    return NextResponse.json(created, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
}
