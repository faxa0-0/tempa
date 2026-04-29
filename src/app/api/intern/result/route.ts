import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireIntern } from "@/lib/auth";

export async function GET() {
  try {
    const user = await requireIntern();
    const session = await prisma.testSession.findFirst({
      where: { internId: user.id, status: "completed" },
      orderBy: { completedAt: "desc" },
      include: {
        intern: { select: { name: true, track: true } },
        sessionQuestions: { include: { question: { select: { id: true, track: true } } } },
        answers: { select: { questionId: true, isCorrect: true } },
      },
    });
    return NextResponse.json({ session });
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
}
