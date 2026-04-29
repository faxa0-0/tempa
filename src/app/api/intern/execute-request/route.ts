import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireIntern } from "@/lib/auth";

function normalizePath(url: string): string {
  try { return new URL(url).pathname; } catch { /* relative */ }
  return url.startsWith("/") ? url : `/${url}`;
}

function deepMatch(expected: Record<string, unknown>, actual: unknown): boolean {
  if (typeof actual !== "object" || actual === null) return false;
  const obj = actual as Record<string, unknown>;
  for (const [k, v] of Object.entries(expected)) {
    if (!(k in obj)) return false;
    if (v !== "*" && String(obj[k]) !== String(v)) return false;
  }
  return true;
}

export async function POST(req: NextRequest) {
  try {
    const intern = await requireIntern();
    const { questionId, sessionId, method, url, headers = {}, body } = await req.json();

    // Verify session belongs to intern and is active
    const session = await prisma.testSession.findFirst({
      where: { id: sessionId, internId: intern.id, status: "in_progress" },
    });
    if (!session) return NextResponse.json({ error: "Сессия не найдена" }, { status: 404 });
    if (session.expiresAt && new Date() > session.expiresAt) {
      return NextResponse.json({ error: "Время вышло" }, { status: 410 });
    }

    const question = await prisma.question.findUnique({ where: { id: questionId } });
    if (!question || question.type !== "request_builder") {
      return NextResponse.json({ error: "Вопрос не найден" }, { status: 404 });
    }

    const sessionQuestion = await prisma.sessionQuestion.findFirst({
      where: { sessionId, questionId },
    });
    if (!sessionQuestion) {
      return NextResponse.json({ error: "Вопрос не входит в текущую сессию" }, { status: 404 });
    }

    const errors: string[] = [];

    // 1. Method check
    if (question.expectedMethod && method.toUpperCase() !== question.expectedMethod.toUpperCase()) {
      errors.push(`Неверный метод. Ожидается: ${question.expectedMethod}, получено: ${method.toUpperCase()}`);
    }

    // 2. URL path check
    const inputPath = normalizePath(url);
    const expectedPath = question.targetUrl ? normalizePath(question.targetUrl) : null;
    if (expectedPath && inputPath !== expectedPath) {
      errors.push(`Неверный URL. Ожидается: ${expectedPath}, получено: ${inputPath}`);
    }

    // 3. Required headers check (case-insensitive keys)
    if (question.requiredHeaders) {
      const rh = question.requiredHeaders as Record<string, string>;
      const lowerHeaders: Record<string, string> = {};
      for (const [k, v] of Object.entries(headers)) lowerHeaders[k.toLowerCase()] = String(v);
      for (const [k, v] of Object.entries(rh)) {
        if (!(k.toLowerCase() in lowerHeaders)) {
          errors.push(`Отсутствует заголовок: ${k}`);
        } else if (v !== "*" && lowerHeaders[k.toLowerCase()] !== v) {
          errors.push(`Заголовок ${k}: ожидается "${v}", получено "${lowerHeaders[k.toLowerCase()]}"`);
        }
      }
    }

    // 4. Required body check
    if (question.requiredBody) {
      const rb = question.requiredBody as Record<string, unknown>;
      if (!deepMatch(rb, body)) {
        const keys = Object.keys(rb).join(", ");
        errors.push(`Тело запроса не соответствует ожиданиям. Обязательные поля: ${keys}`);
      }
    }

    // Increment attempt count regardless
    const existing = await prisma.answer.findUnique({
      where: { sessionId_questionId: { sessionId, questionId } },
    });
    const nextAttempt = (existing?.attempts ?? 0) + 1;

    let responseStatus: number | null = null;
    let responseBody: unknown = null;
    let isCorrect = false;

    if (errors.length === 0) {
      // Execute the actual request server-side
      const base = new URL(req.url).origin;
      const fullUrl = `${base}${inputPath}`;
      try {
        const fetchHeaders: Record<string, string> = { ...headers };
        const fetchOpts: RequestInit = { method: method.toUpperCase(), headers: fetchHeaders };
        if (body !== undefined && method.toUpperCase() !== "GET" && method.toUpperCase() !== "DELETE") {
          fetchOpts.body = JSON.stringify(body);
          if (!fetchHeaders["content-type"] && !fetchHeaders["Content-Type"]) {
            fetchHeaders["Content-Type"] = "application/json";
          }
        }
        const resp = await fetch(fullUrl, fetchOpts);
        responseStatus = resp.status;
        try { responseBody = await resp.json(); } catch { responseBody = null; }

        // 5. Status check
        if (question.expectedStatus && responseStatus !== question.expectedStatus) {
          errors.push(`Неверный статус ответа. Ожидается: ${question.expectedStatus}, получено: ${responseStatus}`);
        }

        // 6. Response body match
        if (errors.length === 0 && question.responseBodyMatch) {
          const match = question.responseBodyMatch as Record<string, unknown>;
          if (!deepMatch(match, responseBody)) {
            errors.push("Тело ответа не содержит ожидаемых полей");
          }
        }

        isCorrect = errors.length === 0;
      } catch {
        errors.push("Не удалось выполнить запрос. Проверьте URL.");
      }
    }

    // Upsert answer
    await prisma.answer.upsert({
      where: { sessionId_questionId: { sessionId, questionId } },
      update: {
        attempts: nextAttempt,
        isCorrect: isCorrect ? true : (existing?.isCorrect ?? null),
      },
      create: {
        sessionId,
        questionId,
        attempts: nextAttempt,
        isCorrect: isCorrect ? true : null,
        timeSpentSec: 0,
      },
    });

    // Record attempt detail
    await prisma.requestAttempt.create({
      data: {
        sessionId,
        questionId,
        attemptNumber: nextAttempt,
        method: method.toUpperCase(),
        url: inputPath,
        headers: Object.keys(headers).length > 0 ? headers : undefined,
        body: body !== undefined ? body : undefined,
        responseStatus,
        responseBody: responseBody !== null ? (responseBody as object) : undefined,
        isCorrect,
        errorDetails: errors.length > 0 ? errors.join("; ") : null,
      },
    });

    return NextResponse.json({
      isCorrect,
      attempts: nextAttempt,
      errors,
      response: responseStatus !== null ? { status: responseStatus, body: responseBody } : null,
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Ошибка сервера" }, { status: 500 });
  }
}
