import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireIntern } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const user = await requireIntern();
    const { sessionId, questionReturns } = await req.json();

    const session = await prisma.testSession.findFirst({
      where: { id: sessionId, internId: user.id, status: "in_progress" },
      include: {
        sessionQuestions: true,
        answers: true,
      },
    });
    if (!session) {
      return NextResponse.json({ error: "Сессия не найдена" }, { status: 404 });
    }

    const total = session.sessionQuestions.length;
    const correct = session.answers.filter((a) => a.isCorrect).length;
    const scorePct = total > 0 ? (correct / total) * 100 : 0;
    const now = new Date();
    const totalTimeSec = Math.round(
      (now.getTime() - (session.startedAt?.getTime() ?? now.getTime())) / 1000
    );

    const clickCount = await prisma.cursorEvent.count({
      where: { sessionId, eventType: "click" },
    });

    await prisma.testSession.update({
      where: { id: sessionId },
      data: {
        status: "completed",
        completedAt: now,
        totalQuestions: total,
        correctAnswers: correct,
        scorePct,
        totalTimeSec,
        mouseClicks: clickCount,
        questionReturns: questionReturns ?? 0,
      },
    });

    return NextResponse.json({ ok: true, scorePct, correct, total });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Ошибка сервера" }, { status: 500 });
  }
}
