import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireIntern } from "@/lib/auth";

export async function GET() {
  try {
    await requireIntern();
    const cfg = await prisma.testConfig.findUnique({ where: { id: 1 } }) ??
      await prisma.testConfig.create({ data: { id: 1 } });

    const totalQuestions = cfg.poolApi + cfg.poolGrpc + cfg.poolMobile + cfg.poolWeb;

    return NextResponse.json({
      timeLimitMinutes: cfg.timeLimitMinutes,
      totalQuestions,
    });
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
}
