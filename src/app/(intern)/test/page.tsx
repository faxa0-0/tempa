"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/ui/Logo";
import { Icon } from "@/components/ui/Icon";

function ConfirmCompleteModal({
  answeredCount,
  totalCount,
  onConfirm,
  onCancel,
  completing,
}: {
  answeredCount: number;
  totalCount: number;
  onConfirm: () => void;
  onCancel: () => void;
  completing: boolean;
}) {
  const unanswered = totalCount - answeredCount;

  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 200,
      background: "rgba(20,20,20,0.45)",
      display: "flex", alignItems: "center", justifyContent: "center",
      backdropFilter: "blur(2px)",
    }}>
      <div className="card" style={{ width: 440, padding: 32 }}>
        {/* Icon */}
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 20 }}>
          <div style={{
            width: 56, height: 56, borderRadius: 16,
            background: unanswered > 0 ? "rgba(255,136,0,0.12)" : "rgba(0,119,255,0.10)",
            color: unanswered > 0 ? "var(--c-orange)" : "var(--c-blue)",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <Icon name={unanswered > 0 ? "alert" : "check-circle"} size={28} />
          </div>
        </div>

        {/* Title */}
        <div className="t-h1" style={{ textAlign: "center", marginBottom: 8 }}>
          Завершить ассессмент?
        </div>
        <div className="t-body1 muted" style={{ textAlign: "center", marginBottom: 24 }}>
          После завершения вернуться к вопросам будет невозможно.
        </div>

        {/* Stats */}
        <div style={{
          background: "var(--c-g96)", borderRadius: 12,
          padding: "16px 20px", marginBottom: 24,
          display: "flex", justifyContent: "space-around",
        }}>
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: 24, fontWeight: 600, color: "var(--c-green)", fontVariantNumeric: "tabular-nums" }}>
              {answeredCount}
            </div>
            <div className="t-body2 muted" style={{ marginTop: 2 }}>Отвечено</div>
          </div>
          <div style={{ width: 1, background: "var(--bg-divider)" }} />
          <div style={{ textAlign: "center" }}>
            <div style={{
              fontSize: 24, fontWeight: 600, fontVariantNumeric: "tabular-nums",
              color: unanswered > 0 ? "var(--c-orange)" : "var(--c-g80)",
            }}>
              {unanswered}
            </div>
            <div className="t-body2 muted" style={{ marginTop: 2 }}>Пропущено</div>
          </div>
          <div style={{ width: 1, background: "var(--bg-divider)" }} />
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: 24, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
              {totalCount}
            </div>
            <div className="t-body2 muted" style={{ marginTop: 2 }}>Всего</div>
          </div>
        </div>

        {unanswered > 0 && (
          <div style={{
            display: "flex", gap: 10, padding: "12px 14px",
            background: "rgba(255,136,0,0.08)", borderRadius: 10, marginBottom: 20,
          }}>
            <Icon name="alert" size={16} color="var(--c-orange)" />
            <div className="t-body2" style={{ color: "var(--c-orange)" }}>
              {unanswered} {unanswered === 1 ? "вопрос остался" : "вопроса остались"} без ответа — они получат 0 баллов.
            </div>
          </div>
        )}

        {/* Buttons */}
        <div style={{ display: "flex", gap: 10 }}>
          <button className="btn btn-secondary" style={{ flex: 1, height: 44 }} onClick={onCancel} disabled={completing}>
            Отмена
          </button>
          <button className="btn btn-danger" style={{ flex: 1, height: 44 }} onClick={onConfirm} disabled={completing}>
            {completing ? "Завершаем…" : "Завершить"}
          </button>
        </div>
      </div>
    </div>
  );
}

type Question = {
  id: string;
  track: string;
  type: "mcq" | "request_builder";
  text: string;
  options: string[];
  correctIdx: number | null;
  targetUrl?: string | null;
  expectedMethod?: string | null;
};
type SessionQuestion = { position: number; question: Question };
type Answer = { questionId: string; selectedIdx: number | null; isCorrect: boolean | null; isFlagged: boolean; attempts?: number };
type Session = {
  id: string; status: string; expiresAt: string | null;
  sessionQuestions: SessionQuestion[];
  answers: Answer[];
};

const TRACK_PALETTE: Record<string, { bg: string; fg: string }> = {
  API:    { bg: "rgba(0,119,255,0.12)",  fg: "#0077FF" },
  gRPC:   { bg: "rgba(170,67,196,0.12)", fg: "#AA43C4" },
  Mobile: { bg: "rgba(0,204,82,0.12)",   fg: "#00CC52" },
  Web:    { bg: "rgba(224,165,0,0.14)",  fg: "#E0A500" },
};

type RequestResult = {
  isCorrect: boolean;
  attempts: number;
  errors: string[];
  response: { status: number; body: unknown } | null;
};

function parseJsonObject(input: string, fallback: Record<string, unknown>) {
  const trimmed = input.trim();
  if (!trimmed) return fallback;
  const parsed = JSON.parse(trimmed);
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new Error("JSON должен быть объектом");
  }
  return parsed as Record<string, unknown>;
}

function RequestBuilderQuestion({
  sessionId,
  question,
  answer,
  onAttempt,
}: {
  sessionId: string;
  question: Question;
  answer?: Answer;
  onAttempt: (answer: Answer) => void;
}) {
  const [method, setMethod] = useState(question.expectedMethod ?? "GET");
  const [url, setUrl] = useState(question.targetUrl ?? "/api/mock/users");
  const [headersText, setHeadersText] = useState("{\n  \"Content-Type\": \"application/json\"\n}");
  const [bodyText, setBodyText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<RequestResult | null>(null);

  async function sendRequest() {
    setError("");
    setSending(true);
    try {
      const headers = parseJsonObject(headersText, {});
      const body = method === "GET" || method === "DELETE" ? undefined : parseJsonObject(bodyText, {});
      const res = await fetch("/api/intern/execute-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, questionId: question.id, method, url, headers, body }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Не удалось выполнить запрос");
        return;
      }
      setResult(data);
      onAttempt({
        questionId: question.id,
        selectedIdx: null,
        isCorrect: data.isCorrect ? true : answer?.isCorrect ?? null,
        isFlagged: answer?.isFlagged ?? false,
        attempts: data.attempts,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Проверьте JSON");
    } finally {
      setSending(false);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div className="t-body1 muted">Соберите и отправьте запрос. Попытки считаются автоматически.</div>

      <div style={{ display: "flex", gap: 8 }}>
        <select className="input" value={method} onChange={(e) => setMethod(e.target.value)} style={{ width: 130, height: 44, fontWeight: 600 }}>
          {["GET", "POST", "PUT", "PATCH", "DELETE"].map((m) => <option key={m}>{m}</option>)}
        </select>
        <input className="input" value={url} onChange={(e) => setUrl(e.target.value)} style={{ height: 44, fontFamily: "monospace" }} />
        <button className="btn btn-primary" onClick={sendRequest} disabled={sending} style={{ height: 44, minWidth: 130 }}>
          {sending ? "Отправка…" : <><Icon name="send" size={16} />Send</>}
        </button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <div>
          <label className="input-label">Headers JSON</label>
          <textarea className="input" value={headersText} onChange={(e) => setHeadersText(e.target.value)} rows={5} style={{ height: "auto", resize: "vertical", fontFamily: "monospace", fontSize: 13, paddingTop: 12 }} />
        </div>
        <div>
          <label className="input-label">Body JSON</label>
          <textarea className="input" value={bodyText} onChange={(e) => setBodyText(e.target.value)} rows={5} disabled={method === "GET" || method === "DELETE"} placeholder={method === "GET" || method === "DELETE" ? "Для этого метода body не отправляется" : "{\n  \"name\": \"John\",\n  \"email\": \"john@example.com\"\n}"} style={{ height: "auto", resize: "vertical", fontFamily: "monospace", fontSize: 13, paddingTop: 12 }} />
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <span className="chip" style={{ background: "rgba(0,119,255,0.08)", color: "var(--c-blue)" }}>
          <Icon name="zap" size={12} />Попыток: {result?.attempts ?? answer?.attempts ?? 0}
        </span>
        {(result?.isCorrect || answer?.isCorrect) && <span className="chip chip-green"><Icon name="check" size={12} />Задание выполнено</span>}
      </div>

      {(error || result) && (
        <div style={{ border: "1px solid var(--bg-divider)", borderRadius: 12, background: "#fff", overflow: "hidden" }}>
          <div style={{ padding: "10px 14px", borderBottom: "1px solid var(--bg-divider)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span className="t-body2-m">Response</span>
            {result?.response && <span style={{ fontFamily: "monospace", color: result.response.status < 400 ? "var(--c-green)" : "var(--c-red)", fontWeight: 600 }}>{result.response.status}</span>}
          </div>
          <pre style={{ margin: 0, padding: 14, minHeight: 96, maxHeight: 220, overflow: "auto", fontSize: 13, lineHeight: 1.45, color: error || (result && !result.isCorrect) ? "var(--c-red)" : "var(--c-black)" }}>
            {error || (result?.errors.length ? result.errors.join("\n") : JSON.stringify(result?.response?.body ?? null, null, 2))}
          </pre>
        </div>
      )}
    </div>
  );
}

function fmtCountdown(sec: number) {
  const m = Math.floor(sec / 60), s = sec % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function TestPage() {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [answers, setAnswers] = useState<Map<string, Answer>>(new Map());
  const [currentIdx, setCurrentIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [questionReturns, setQuestionReturns] = useState(0);
  const prevIdxRef = useRef(0);

  // Cursor tracking buffer
  const cursorBuffer = useRef<{ eventType: string; x: number; y: number }[]>([]);
  const flushTimer = useRef<NodeJS.Timeout | null>(null);
  const questionStartTime = useRef<number>(Date.now());

  const sq = session?.sessionQuestions ?? [];
  const currentSQ = sq[currentIdx];

  // Load session
  useEffect(() => {
    fetch("/api/intern/session").then((r) => r.json()).then((d) => {
      if (!d.session || d.session.status === "completed") { router.replace("/result"); return; }
      if (d.session.status === "pending") { router.replace("/start"); return; }
      setSession(d.session);
      const map = new Map<string, Answer>();
      for (const a of d.session.answers) map.set(a.questionId, a);
      setAnswers(map);

      if (d.session.expiresAt) {
        const remaining = Math.max(0, Math.round((new Date(d.session.expiresAt).getTime() - Date.now()) / 1000));
        setTimeLeft(remaining);
      }
      setLoading(false);
    });
  }, [router]);

  // Timer countdown
  useEffect(() => {
    if (!session || timeLeft <= 0) return;
    const t = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) { clearInterval(t); handleComplete(true); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  // Cursor tracking
  useEffect(() => {
    if (!session || !currentSQ) return;

    function onMove(e: MouseEvent) {
      cursorBuffer.current.push({ eventType: "move", x: e.clientX, y: e.clientY });
    }
    function onClick(e: MouseEvent) {
      cursorBuffer.current.push({ eventType: "click", x: e.clientX, y: e.clientY });
    }

    document.addEventListener("mousemove", onMove);
    document.addEventListener("click", onClick);

    flushTimer.current = setInterval(flushCursor, 3000);

    return () => {
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("click", onClick);
      if (flushTimer.current) clearInterval(flushTimer.current);
      flushCursor();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, currentIdx]);

  function flushCursor() {
    if (!session || !currentSQ || cursorBuffer.current.length === 0) return;
    const batch = cursorBuffer.current.splice(0);
    // Sample: send every 5th move event to reduce noise
    const sampled = batch.filter((e, i) => e.eventType === "click" || i % 5 === 0);
    if (sampled.length === 0) return;
    fetch("/api/intern/cursor", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId: session.id, questionId: currentSQ.question.id, events: sampled }),
    }).catch(() => {});
  }

  // Track time spent per question
  useEffect(() => {
    questionStartTime.current = Date.now();
  }, [currentIdx]);

  function getTimeOnQuestion() {
    return Math.round((Date.now() - questionStartTime.current) / 1000);
  }

  async function saveAnswer(qId: string, selectedIdx: number | null, isFlagged = false) {
    if (!session) return;
    setSaving(true);
    const timeSpentSec = getTimeOnQuestion();
    const res = await fetch("/api/intern/answer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId: session.id, questionId: qId, selectedIdx, timeSpentSec, isFlagged }),
    });
    const data = await res.json();
    setSaving(false);
    return data;
  }

  async function handleSelect(selectedIdx: number) {
    if (!currentSQ) return;
    const qId = currentSQ.question.id;
    const prev = answers.get(qId);
    const flagged = prev?.isFlagged ?? false;
    const data = await saveAnswer(qId, selectedIdx, flagged);
    setAnswers((prev) => new Map(prev).set(qId, {
      questionId: qId,
      selectedIdx,
      isCorrect: data?.isCorrect ?? null,
      isFlagged: flagged,
    }));
  }

  async function handleFlag() {
    if (!currentSQ) return;
    const qId = currentSQ.question.id;
    const prev = answers.get(qId);
    const newFlag = !(prev?.isFlagged ?? false);
    await saveAnswer(qId, prev?.selectedIdx ?? null, newFlag);
    setAnswers((m) => {
      const next = new Map(m);
      const cur = next.get(qId);
      next.set(qId, { questionId: qId, selectedIdx: cur?.selectedIdx ?? null, isCorrect: cur?.isCorrect ?? null, isFlagged: newFlag });
      return next;
    });
  }

  function goTo(idx: number) {
    if (idx === currentIdx) return;
    if (idx < currentIdx) setQuestionReturns((p) => p + 1);
    flushCursor();
    prevIdxRef.current = currentIdx;
    setCurrentIdx(idx);
  }

  const doComplete = useCallback(async () => {
    if (!session) return;
    setCompleting(true);
    flushCursor();
    await fetch("/api/intern/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId: session.id, questionReturns }),
    });
    router.push("/result");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, questionReturns, router]);

  const handleComplete = useCallback((auto = false) => {
    if (auto) { doComplete(); return; }
    setShowConfirm(true);
  }, [doComplete]);

  if (loading) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--c-g48)" }}>
      Загрузка теста…
    </div>
  );

  if (!session || sq.length === 0) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 16 }}>
      <div style={{ color: "var(--c-red)" }}>Вопросов нет. Обратитесь к администратору.</div>
      <a href="/api/auth/logout"><button className="btn btn-secondary">Выйти</button></a>
    </div>
  );

  const pct = Math.round((currentIdx + 1) / sq.length * 100);
  const currentAnswer = answers.get(currentSQ?.question.id ?? "");
  const timeWarning = timeLeft < 120; // last 2 min
  const tp = TRACK_PALETTE[currentSQ?.question.track ?? "API"];

  const answeredCount = Array.from(answers.values()).filter((a) => a.selectedIdx != null || (a.attempts ?? 0) > 0).length;
  const flaggedCount = Array.from(answers.values()).filter((a) => a.isFlagged).length;

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      {showConfirm && (
        <ConfirmCompleteModal
          answeredCount={answeredCount}
          totalCount={sq.length}
          completing={completing}
          onConfirm={doComplete}
          onCancel={() => setShowConfirm(false)}
        />
      )}
      {/* Header */}
      <div style={{ height: 64, padding: "0 32px", display: "flex", alignItems: "center", justifyContent: "space-between", background: "#fff", borderBottom: "1px solid var(--bg-divider)", flexShrink: 0 }}>
        <Logo size="sm" />
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div className="t-body2 muted">Вопрос <b style={{ color: "var(--c-black)" }}>{currentIdx + 1}</b> / {sq.length}</div>
          <div style={{ width: 200, height: 6, background: "var(--c-g96)", borderRadius: 999 }}>
            <div style={{ width: `${pct}%`, height: "100%", background: "var(--c-blue)", borderRadius: 999, transition: "width 0.3s" }} />
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 16px", background: timeWarning ? "rgba(255,68,0,0.08)" : "rgba(0,119,255,0.08)", borderRadius: 999 }}>
          <Icon name="clock" size={18} color={timeWarning ? "var(--c-red)" : "var(--c-blue)"} />
          <span style={{ fontSize: 18, fontWeight: 600, color: timeWarning ? "var(--c-red)" : "var(--c-blue)", fontVariantNumeric: "tabular-nums" }}>
            {fmtCountdown(timeLeft)}
          </span>
        </div>
      </div>

      <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>
        {/* Left: question */}
        <div style={{ flex: 1, padding: 48, overflow: "auto", display: "flex", justifyContent: "center", background: "var(--bg-app)" }}>
          <div style={{ width: "100%", maxWidth: 720 }}>
            {currentSQ && (
              <>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
                  <span className="chip" style={{ background: tp?.bg, color: tp?.fg }}>{currentSQ.question.track}</span>
                  <div style={{ flex: 1 }} />
                  <button className="btn btn-ghost" style={{ padding: "6px 10px" }} onClick={handleFlag}>
                    <Icon name="flag" size={16} color={currentAnswer?.isFlagged ? "var(--c-gold)" : "var(--c-g48)"} />
                    <span style={{ color: currentAnswer?.isFlagged ? "var(--c-gold)" : "var(--c-g48)", fontSize: 13, fontWeight: 500 }}>
                      {currentAnswer?.isFlagged ? "Отмечено" : "Отметить"}
                    </span>
                  </button>
                </div>

                <div style={{ fontSize: 24, fontWeight: 600, lineHeight: 1.3, letterSpacing: "-0.015em", marginBottom: 10 }}>
                  {currentSQ.question.text}
                </div>
                {currentSQ.question.type === "request_builder" ? (
                  <RequestBuilderQuestion
                    sessionId={session.id}
                    question={currentSQ.question}
                    answer={currentAnswer}
                    onAttempt={(nextAnswer) => setAnswers((prev) => new Map(prev).set(currentSQ.question.id, nextAnswer))}
                  />
                ) : (
                  <>
                    <div className="t-body1 muted" style={{ marginBottom: 32 }}>Выберите один правильный вариант ответа.</div>

                    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                      {currentSQ.question.options.map((opt, i) => {
                        const selected = currentAnswer?.selectedIdx === i;
                        return (
                          <button key={i} onClick={() => handleSelect(i)} disabled={saving} style={{
                            padding: "18px 20px", borderRadius: 12, textAlign: "left", width: "100%",
                            border: `1.5px solid ${selected ? "var(--c-blue)" : "var(--c-g96)"}`,
                            background: selected ? "rgba(0,119,255,0.04)" : "#fff",
                            display: "flex", alignItems: "center", gap: 14, cursor: "pointer",
                            transition: "border-color 0.15s, background 0.15s",
                          }}>
                            <div style={{
                              width: 24, height: 24, borderRadius: "50%", flexShrink: 0,
                              border: `2px solid ${selected ? "var(--c-blue)" : "var(--c-g80)"}`,
                              background: selected ? "var(--c-blue)" : "transparent",
                              display: "flex", alignItems: "center", justifyContent: "center",
                              transition: "all 0.15s",
                            }}>
                              {selected && <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#fff" }} />}
                            </div>
                            <div style={{ flex: 1 }}>
                              <div style={{ fontSize: 16, fontWeight: 500 }}>{opt}</div>
                            </div>
                            <div style={{ fontSize: 11, color: selected ? "var(--c-blue)" : "var(--c-g80)", fontWeight: 600, letterSpacing: "0.04em" }}>
                              {String.fromCharCode(65 + i)}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}

                <div style={{ display: "flex", justifyContent: "space-between", marginTop: 40 }}>
                  <button className="btn btn-secondary" onClick={() => goTo(currentIdx - 1)} disabled={currentIdx === 0}>
                    <Icon name="arrow-left" size={16} />Назад
                  </button>
                  <div style={{ display: "flex", gap: 8 }}>
                    {currentIdx < sq.length - 1
                      ? <button className="btn btn-primary" onClick={() => goTo(currentIdx + 1)}>
                          Дальше<Icon name="arrow-right" size={16} />
                        </button>
                      : <button className="btn btn-primary" onClick={() => handleComplete()}>
                          Завершить<Icon name="check" size={16} />
                        </button>
                    }
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right: navigator */}
        <div style={{ width: 260, borderLeft: "1px solid var(--bg-divider)", background: "#fff", padding: 24, overflow: "auto", flexShrink: 0 }}>
          <div className="t-menu muted" style={{ marginBottom: 12 }}>Навигация</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 8, marginBottom: 24 }}>
            {sq.map((s, i) => {
              const ans = answers.get(s.question.id);
              const isCurrent = i === currentIdx;
              const hasAnswer = ans?.selectedIdx != null || (ans?.attempts ?? 0) > 0;
              const isFlagged = ans?.isFlagged;

              let bg = "#fff", color = "var(--c-g48)", border = "1.5px solid var(--c-g96)";
              if (isCurrent) { bg = "#fff"; color = "var(--c-blue)"; border = "2px solid var(--c-blue)"; }
              else if (isFlagged) { bg = "rgba(224,165,0,0.16)"; color = "var(--c-gold)"; border = "none"; }
              else if (hasAnswer) { bg = "var(--c-blue)"; color = "#fff"; border = "none"; }

              return (
                <button key={i} onClick={() => goTo(i)} style={{
                  height: 40, borderRadius: 8, background: bg, color, border,
                  fontSize: 13, fontWeight: 600, cursor: "pointer",
                }}>{s.position}</button>
              );
            })}
          </div>

          <div className="divider" style={{ margin: "4px 0 16px" }} />

          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {[
              { c: "var(--c-blue)", l: `Отвечено · ${answeredCount}` },
              { c: "rgba(224,165,0,0.5)", l: `Отмечено · ${flaggedCount}` },
              { c: "var(--c-g96)", l: `Не отвечено · ${sq.length - answeredCount}` },
            ].map((s, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ width: 14, height: 14, borderRadius: 4, background: s.c, flexShrink: 0 }} />
                <span className="t-body2">{s.l}</span>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 24, padding: 14, background: "rgba(255,68,0,0.06)", borderRadius: 10 }}>
            <div className="t-body2-m" style={{ color: "var(--c-red)", marginBottom: 4 }}>Завершить досрочно</div>
            <div className="t-body2 muted">После завершения вернуться к ассессменту нельзя.</div>
            <button className="btn btn-secondary" style={{ width: "100%", marginTop: 10, color: "var(--c-red)" }} onClick={() => handleComplete()}>
              Завершить
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
