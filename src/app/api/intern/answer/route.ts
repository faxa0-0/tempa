import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireIntern } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const user = await requireIntern();
    const { sessionId, questionId, selectedIdx, timeSpentSec, isFlagged } = await req.json();

    // Verify session belongs to user
    const session = await prisma.testSession.findFirst({
      where: { id: sessionId, internId: user.id, status: "in_progress" },
    });
    if (!session) {
      return NextResponse.json({ error: "Сессия не найдена" }, { status: 404 });
    }

    // Check expiry
    if (session.expiresAt && new Date() > session.expiresAt) {
      return NextResponse.json({ error: "Время вышло" }, { status: 410 });
    }

    // Verify question is in session
    const sq = await prisma.sessionQuestion.findFirst({
      where: { sessionId, questionId },
      include: { question: true },
    });
    if (!sq) {
      return NextResponse.json({ error: "Вопрос не найден" }, { status: 404 });
    }

    const existing = await prisma.answer.findUnique({
      where: { sessionId_questionId: { sessionId, questionId } },
    });
    const isRequestBuilder = sq.question.type === "request_builder";
    const isCorrect = isRequestBuilder
      ? existing?.isCorrect ?? null
      : selectedIdx != null
        ? selectedIdx === sq.question.correctIdx
        : null;

    await prisma.answer.upsert({
      where: { sessionId_questionId: { sessionId, questionId } },
      update: {
        selectedIdx: isRequestBuilder ? existing?.selectedIdx ?? null : selectedIdx ?? null,
        isCorrect,
        timeSpentSec: timeSpentSec ?? 0,
        isFlagged: isFlagged ?? false,
      },
      create: {
        sessionId,
        questionId,
        selectedIdx: selectedIdx ?? null,
        isCorrect,
        timeSpentSec: timeSpentSec ?? 0,
        isFlagged: isFlagged ?? false,
      },
    });

    return NextResponse.json({ ok: true, isCorrect });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Ошибка" }, { status: 500 });
  }
}
