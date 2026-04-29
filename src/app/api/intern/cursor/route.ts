import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireIntern } from "@/lib/auth";
import type { CursorEventType } from "@/generated/prisma/enums";

// Batch insert cursor events
export async function POST(req: NextRequest) {
  try {
    const user = await requireIntern();
    const { sessionId, questionId, events } = await req.json();
    // events: Array<{ eventType: "move"|"click", x: number, y: number }>

    const session = await prisma.testSession.findFirst({
      where: { id: sessionId, internId: user.id, status: "in_progress" },
    });
    if (!session) return NextResponse.json({ ok: false });

    if (!Array.isArray(events) || events.length === 0) {
      return NextResponse.json({ ok: true });
    }

    const validEvents = events.filter((e: { eventType: string; x: number; y: number }) =>
      e.eventType === "move" || e.eventType === "click"
    );

    await prisma.cursorEvent.createMany({
      data: validEvents.map((e: { eventType: CursorEventType; x: number; y: number }) => ({
        sessionId,
        questionId,
        eventType: e.eventType,
        x: Math.round(e.x),
        y: Math.round(e.y),
      })),
    });

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Ошибка" }, { status: 500 });
  }
}
