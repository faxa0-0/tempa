import { NextRequest, NextResponse } from "next/server";

const USERS: Record<number, object> = {
  1: { id: 1, name: "Alice Johnson", email: "alice@example.com", role: "admin", age: 32 },
  2: { id: 2, name: "Bob Smith",     email: "bob@example.com",   role: "user",  age: 28 },
  3: { id: 3, name: "Carol White",   email: "carol@example.com", role: "user",  age: 24 },
};

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const user = USERS[Number(id)];
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });
  return NextResponse.json(user);
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const user = USERS[Number(id)];
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });
  try {
    const body = await req.json();
    return NextResponse.json({ ...user, ...body, id: Number(id) });
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!USERS[Number(id)]) return NextResponse.json({ error: "User not found" }, { status: 404 });
  return NextResponse.json({ message: `User ${id} deleted successfully` });
}
