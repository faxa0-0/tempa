import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireIntern } from "@/lib/auth";
import type { Track } from "@/generated/prisma/enums";

// GET: get or create current session for the intern
export async function GET() {
  try {
    const user = await requireIntern();

    // Find existing active or pending session
    let session = await prisma.testSession.findFirst({
      where: {
        internId: user.id,
        status: { in: ["pending", "in_progress"] },
      },
      include: {
        sessionQuestions: {
          include: { question: true },
          orderBy: { position: "asc" },
        },
        answers: true,
      },
    });

    // Check expiry
    if (session?.status === "in_progress" && session.expiresAt && new Date() > session.expiresAt) {
      // Auto-complete expired session
      const answers = session.answers;
      const correct = answers.filter((a) => a.isCorrect).length;
      const total = session.sessionQuestions.length;
      await prisma.testSession.update({
        where: { id: session.id },
        data: {
          status: "completed",
          completedAt: new Date(),
          totalQuestions: total,
          correctAnswers: correct,
          scorePct: total > 0 ? (correct / total) * 100 : 0,
          totalTimeSec: Math.round(
            (new Date().getTime() - (session.startedAt?.getTime() ?? 0)) / 1000
          ),
        },
      });
      // Re-fetch
      session = null;
    }

    if (!session) {
      return NextResponse.json({ session: null });
    }

    return NextResponse.json({ session });
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
}

// POST: start session (draw questions from pool)
export async function POST() {
  try {
    const user = await requireIntern();

    const active = await prisma.testSession.findFirst({
      where: { internId: user.id, status: "in_progress" },
    });
    if (active) {
      return NextResponse.json({ error: "Сессия уже запущена", sessionId: active.id }, { status: 409 });
    }

    const pending = await prisma.testSession.findFirst({
      where: { internId: user.id, status: "pending" },
      orderBy: { createdAt: "desc" },
    });

    const config = await prisma.testConfig.findUnique({ where: { id: 1 } }) ??
      await prisma.testConfig.create({ data: { id: 1 } });

    // Draw questions per track
    const pools: { track: Track; count: number }[] = [
      { track: "API",    count: config.poolApi },
      { track: "gRPC",   count: config.poolGrpc },
      { track: "Mobile", count: config.poolMobile },
      { track: "Web",    count: config.poolWeb },
    ];

    const drawn: { id: string }[] = [];
    for (const { track, count } of pools) {
      const qs = await prisma.question.findMany({
        where: { track },
        select: { id: true },
      });
      const shuffled = qs.sort(() => Math.random() - 0.5).slice(0, count);
      drawn.push(...shuffled);
    }

    if (drawn.length === 0) {
      return NextResponse.json({ error: "Вопросов нет в базе. Попросите администратора добавить вопросы." }, { status: 422 });
    }

    // Shuffle final list
    const finalQuestions = drawn.sort(() => Math.random() - 0.5);

    const now = new Date();
    const expiresAt = new Date(now.getTime() + config.timeLimitMinutes * 60 * 1000);

    const questionLinks = finalQuestions.map((q, i) => ({
      questionId: q.id,
      position: i + 1,
    }));

    const session = pending
      ? await prisma.$transaction(async (tx) => {
          await tx.sessionQuestion.deleteMany({ where: { sessionId: pending.id } });
          await tx.answer.deleteMany({ where: { sessionId: pending.id } });
          await tx.requestAttempt.deleteMany({ where: { sessionId: pending.id } });
          await tx.cursorEvent.deleteMany({ where: { sessionId: pending.id } });
          return tx.testSession.update({
            where: { id: pending.id },
            data: {
              status: "in_progress",
              startedAt: now,
              completedAt: null,
              expiresAt,
              totalQuestions: null,
              correctAnswers: null,
              scorePct: null,
              totalTimeSec: null,
              mouseClicks: null,
              questionReturns: null,
              sessionQuestions: { create: questionLinks },
            },
            include: {
              sessionQuestions: {
                include: { question: true },
                orderBy: { position: "asc" },
              },
              answers: true,
            },
          });
        })
      : await prisma.testSession.create({
          data: {
            internId: user.id,
            status: "in_progress",
            startedAt: now,
            expiresAt,
            sessionQuestions: { create: questionLinks },
          },
          include: {
            sessionQuestions: {
              include: { question: true },
              orderBy: { position: "asc" },
            },
            answers: true,
          },
        });

    return NextResponse.json({ session });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Ошибка сервера" }, { status: 500 });
  }
}
