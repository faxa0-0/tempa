import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { Prisma } from "@/generated/prisma/client";

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    const track = req.nextUrl.searchParams.get("track");
    const questions = await prisma.question.findMany({
      where: track ? { track: track as never } : undefined,
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(questions);
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireAdmin();
    const body = await req.json();
    const { track, type = "mcq", text } = body;

    if (!track || !text) {
      return NextResponse.json({ error: "Неверные данные" }, { status: 400 });
    }

    if (type === "mcq") {
      const { options, correctIdx } = body;
      if (!Array.isArray(options) || options.length < 2 || correctIdx == null) {
        return NextResponse.json({ error: "Для MCQ нужны options и correctIdx" }, { status: 400 });
      }
      const q = await prisma.question.create({
        data: { track, type: "mcq", text, options, correctIdx, createdBy: session.id },
      });
      return NextResponse.json({ ok: true, id: q.id });
    }

    // request_builder
    const { targetUrl, expectedMethod, expectedStatus, requiredHeaders, requiredBody, responseBodyMatch } = body;
    if (!targetUrl || !expectedMethod || !expectedStatus) {
      return NextResponse.json({ error: "Для request_builder нужны targetUrl, expectedMethod, expectedStatus" }, { status: 400 });
    }
    const q = await prisma.question.create({
      data: {
        track,
        type: "request_builder",
        text,
        options: [],
        createdBy: session.id,
        targetUrl,
        expectedMethod: expectedMethod.toUpperCase(),
        expectedStatus: Number(expectedStatus),
        requiredHeaders: requiredHeaders ?? Prisma.JsonNull,
        requiredBody: requiredBody ?? Prisma.JsonNull,
        responseBodyMatch: responseBodyMatch ?? Prisma.JsonNull,
      },
    });
    return NextResponse.json({ ok: true, id: q.id });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Ошибка сервера" }, { status: 500 });
  }
}
