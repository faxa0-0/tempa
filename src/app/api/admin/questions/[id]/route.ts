import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { Prisma } from "@/generated/prisma/client";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const body = await req.json();
    const { track, type = "mcq", text } = body;

    if (type === "mcq") {
      const { options, correctIdx } = body;
      const q = await prisma.question.update({
        where: { id },
        data: {
          track, type: "mcq", text, options, correctIdx,
          targetUrl: null, expectedMethod: null, expectedStatus: null,
          requiredHeaders: Prisma.JsonNull, requiredBody: Prisma.JsonNull, responseBodyMatch: Prisma.JsonNull,
        },
      });
      return NextResponse.json({ ok: true, id: q.id });
    }

    const { targetUrl, expectedMethod, expectedStatus, requiredHeaders, requiredBody, responseBodyMatch } = body;
    const q = await prisma.question.update({
      where: { id },
      data: {
        track,
        type: "request_builder",
        text,
        options: [],
        correctIdx: null,
        targetUrl,
        expectedMethod: expectedMethod?.toUpperCase(),
        expectedStatus: Number(expectedStatus),
        requiredHeaders: requiredHeaders ?? Prisma.JsonNull,
        requiredBody: requiredBody ?? Prisma.JsonNull,
        responseBodyMatch: responseBodyMatch ?? Prisma.JsonNull,
      },
    });
    return NextResponse.json({ ok: true, id: q.id });
  } catch {
    return NextResponse.json({ error: "Ошибка" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;
    await prisma.question.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Ошибка" }, { status: 500 });
  }
}
