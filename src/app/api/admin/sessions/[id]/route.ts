import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

// [id] may be either the intern's user ID or a concrete session ID.
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;

    // Prefer a concrete session id, otherwise fall back to latest session for intern id.
    const session = await prisma.testSession.findFirst({
      where: { OR: [{ id }, { internId: id }] },
      orderBy: { createdAt: "desc" },
      include: {
        intern: true,
        sessionQuestions: {
          include: { question: true },
          orderBy: { position: "asc" },
        },
        answers: { include: { question: true } },
      },
    });

    if (!session) {
      return NextResponse.json({ error: "Не найдено" }, { status: 404 });
    }

    const cursorGroups = await prisma.cursorEvent.groupBy({
      by: ["questionId", "eventType"],
      where: { sessionId: session.id },
      _count: true,
    });

    const cursorEvents = await prisma.cursorEvent.findMany({
      where: { sessionId: session.id },
      orderBy: { occurredAt: "asc" },
      take: 5000,
    });

    const requestAttempts = await prisma.requestAttempt.findMany({
      where: { sessionId: session.id },
      orderBy: { attemptedAt: "asc" },
    });

    const payload = JSON.stringify(
      { session: { ...session, requestAttempts }, cursorGroups, cursorEvents },
      (_, v) => (typeof v === "bigint" ? Number(v) : v)
    );
    return new NextResponse(payload, { headers: { "Content-Type": "application/json" } });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Ошибка" }, { status: 500 });
  }
}

// Reset attempt — [id] may be either internId or sessionId
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;

    const session = await prisma.testSession.findFirst({
      where: { OR: [{ id }, { internId: id }] },
      orderBy: { createdAt: "desc" },
    });

    if (!session) {
      return NextResponse.json({ error: "Сессия не найдена" }, { status: 404 });
    }

    await prisma.testSession.update({
      where: { id: session.id },
      data: {
        status: "pending",
        startedAt: null,
        completedAt: null,
        expiresAt: null,
        totalQuestions: null,
        correctAnswers: null,
        scorePct: null,
        totalTimeSec: null,
        mouseClicks: null,
        questionReturns: null,
      },
    });
    await prisma.sessionQuestion.deleteMany({ where: { sessionId: session.id } });
    await prisma.answer.deleteMany({ where: { sessionId: session.id } });
    await prisma.requestAttempt.deleteMany({ where: { sessionId: session.id } });
    await prisma.cursorEvent.deleteMany({ where: { sessionId: session.id } });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Ошибка" }, { status: 500 });
  }
}
