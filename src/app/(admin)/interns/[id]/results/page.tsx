"use client";

import { useEffect, useState, useRef } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Topbar } from "@/components/admin/Topbar";
import { Icon } from "@/components/ui/Icon";

type Answer = { questionId: string; isCorrect: boolean | null; timeSpentSec: number; selectedIdx: number | null; isFlagged: boolean; attempts?: number };
type SessionQuestion = {
  position: number;
  question: {
    id: string;
    track: string;
    type: "mcq" | "request_builder";
    text: string;
    options: string[];
    correctIdx: number | null;
    targetUrl?: string | null;
    expectedMethod?: string | null;
    expectedStatus?: number | null;
  };
};
type CursorEvent = { questionId: string; eventType: string; x: number; y: number };
type RequestAttempt = {
  questionId: string;
  attemptNumber: number;
  method: string;
  url: string;
  responseStatus: number | null;
  responseBody: unknown;
  isCorrect: boolean;
  errorDetails: string | null;
};
type Session = {
  id: string; status: string; scorePct: number | null; correctAnswers: number | null;
  totalQuestions: number | null; totalTimeSec: number | null; mouseClicks: number | null;
  questionReturns: number | null; startedAt: string | null; completedAt: string | null;
  intern: { id: string; name: string; login: string; track: string | null };
  sessionQuestions: SessionQuestion[];
  answers: Answer[];
  requestAttempts: RequestAttempt[];
};

const TRACK_PALETTE: Record<string, { bg: string; fg: string }> = {
  API:    { bg: "rgba(0,119,255,0.12)",  fg: "#0077FF" },
  gRPC:   { bg: "rgba(170,67,196,0.12)", fg: "#AA43C4" },
  Mobile: { bg: "rgba(0,204,82,0.12)",   fg: "#00CC52" },
  Web:    { bg: "rgba(224,165,0,0.14)",  fg: "#E0A500" },
};

function fmtSec(s: number | null) {
  if (!s) return "—";
  const m = Math.floor(s / 60), sec = s % 60;
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

function Heatmap({ events, width = 760, height = 480 }: { events: CursorEvent[]; width?: number; height?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || events.length === 0) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, width, height);

    // Draw heat blobs
    const moves = events.filter((e) => e.eventType === "move");
    for (const ev of moves) {
      const grad = ctx.createRadialGradient(ev.x, ev.y, 0, ev.x, ev.y, 40);
      grad.addColorStop(0, "rgba(255,68,0,0.06)");
      grad.addColorStop(0.5, "rgba(255,136,0,0.03)");
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(ev.x, ev.y, 40, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw mouse path
    if (moves.length > 1) {
      ctx.beginPath();
      ctx.moveTo(moves[0].x, moves[0].y);
      for (let i = 1; i < moves.length; i++) {
        ctx.lineTo(moves[i].x, moves[i].y);
      }
      ctx.strokeStyle = "rgba(0,119,255,0.35)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Draw clicks
    const clicks = events.filter((e) => e.eventType === "click");
    for (const ev of clicks) {
      ctx.beginPath();
      ctx.arc(ev.x, ev.y, 12, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(0,119,255,0.15)";
      ctx.fill();

      ctx.beginPath();
      ctx.arc(ev.x, ev.y, 6, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(0,119,255,0.9)";
      ctx.fill();
    }
  }, [events, width, height]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}
    />
  );
}

export default function ResultsPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<{ session: Session; cursorEvents: CursorEvent[] } | null>(null);
  const [selectedQ, setSelectedQ] = useState(0);
  const [loading, setLoading] = useState(true);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    fetch(`/api/admin/sessions/${id}`)
      .then((r) => r.json())
      .then((d) => { setData(d); setLoading(false); });
  }, [id]);

  if (loading) return (
    <>
      <Topbar title="Загрузка…" />
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--c-g48)" }}>
        Загружаем результаты…
      </div>
    </>
  );

  if (!data?.session) return (
    <>
      <Topbar title="Ошибка" />
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--c-red)" }}>
        Результаты не найдены.
      </div>
    </>
  );

  const { session, cursorEvents } = data;
  const sq = session.sessionQuestions;
  const answers = session.answers;
  const intern = session.intern;

  const dateStr = session.completedAt
    ? new Intl.DateTimeFormat("ru", { day: "numeric", month: "long", year: "numeric" }).format(new Date(session.completedAt))
    : "—";

  const score = session.scorePct ?? 0;
  const passed = score >= 100;
  const circumference = 2 * Math.PI * 68;
  const dashOffset = circumference - (circumference * score) / 100;

  const currentSQ = sq[selectedQ];
  const currentAnswer = currentSQ ? answers.find((a) => a.questionId === currentSQ.question.id) : null;
  const currentEvents = currentSQ ? cursorEvents.filter((e) => e.questionId === currentSQ.question.id) : [];
  const currentAttempts = currentSQ ? session.requestAttempts.filter((a) => a.questionId === currentSQ.question.id) : [];
  const clickCount = currentEvents.filter((e) => e.eventType === "click").length;

  async function handleReset() {
    if (!confirm("Сбросить попытку? Стажёр сможет пройти тест заново.")) return;
    setResetting(true);
    await fetch(`/api/admin/sessions/${intern.id}`, { method: "DELETE" });
    setResetting(false);
    window.location.href = "/dashboard";
  }

  // Build track breakdown
  const trackBreakdown = Object.entries(
    sq.reduce((acc, s) => {
      const t = s.question.track;
      if (!acc[t]) acc[t] = { total: 0, correct: 0 };
      acc[t].total++;
      const ans = answers.find((a) => a.questionId === s.question.id);
      if (ans?.isCorrect) acc[t].correct++;
      return acc;
    }, {} as Record<string, { total: number; correct: number }>)
  );

  return (
    <>
      <Topbar
        title={
          <span style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <Link href="/dashboard" style={{ display: "flex" }}><Icon name="arrow-left" size={18} /></Link>
            {intern.name}
          </span>
        }
        subtitle={`@${intern.login} · ${intern.track ?? "—"} · ${dateStr}`}
        right={
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn btn-secondary" onClick={handleReset} disabled={resetting} style={{ color: "var(--c-red)" }}>
              {resetting ? "Сброс…" : "Сбросить попытку"}
            </button>
          </div>
        }
      />

      <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>
        {/* Left summary */}
        <div style={{ width: 300, borderRight: "1px solid var(--bg-divider)", background: "#fff", padding: 24, overflow: "auto", flexShrink: 0 }}>
          {/* Score ring */}
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 20 }}>
            <div style={{ position: "relative", width: 160, height: 160 }}>
              <svg width="160" height="160" viewBox="0 0 160 160">
                <circle cx="80" cy="80" r="68" fill="none" stroke="var(--c-g96)" strokeWidth="14" />
                <circle cx="80" cy="80" r="68" fill="none"
                  stroke={passed ? "var(--c-green)" : score >= 85 ? "var(--c-orange)" : "var(--c-red)"}
                  strokeWidth="14"
                  strokeDasharray={`${circumference - dashOffset} ${circumference}`}
                  strokeLinecap="round"
                  transform="rotate(-90 80 80)"
                />
              </svg>
              <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
                <div style={{ fontSize: 36, fontWeight: 600, letterSpacing: "-0.02em" }}>{score.toFixed(0)}%</div>
                <div className="t-body2 muted">{session.correctAnswers} из {session.totalQuestions} верно</div>
              </div>
            </div>
          </div>

          <div style={{ textAlign: "center", marginBottom: 24 }}>
            {passed
              ? <span className="chip chip-green"><Icon name="check" size={12} />Принят</span>
              : <span className="chip chip-red"><Icon name="x" size={12} />Не прошёл — нужен 100%</span>}
          </div>

          {/* Stats */}
          {[
            { l: "Общее время", v: fmtSec(session.totalTimeSec), i: "clock" as const },
            { l: "Кликов мышью", v: String(session.mouseClicks ?? "—"), i: "mouse" as const },
            { l: "Возвратов к вопросам", v: String(session.questionReturns ?? "—"), i: "refresh" as const },
          ].map((s, i) => (
            <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 0", borderBottom: "1px solid var(--bg-divider)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Icon name={s.i} size={16} color="var(--c-g48)" />
                <span className="t-body2 muted">{s.l}</span>
              </div>
              <span className="t-body1-m" style={{ fontVariantNumeric: "tabular-nums" }}>{s.v}</span>
            </div>
          ))}

          {/* Track breakdown */}
          <div className="t-menu muted" style={{ margin: "20px 0 10px" }}>По трекам</div>
          {trackBreakdown.map(([track, { total, correct }]) => {
            const p = TRACK_PALETTE[track] ?? { bg: "#eee", fg: "#888" };
            return (
              <div key={track} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0" }}>
                <span className="chip" style={{ background: p.bg, color: p.fg }}>{track}</span>
                <span className="t-body1-m" style={{ color: correct === total ? "var(--c-green)" : "var(--c-red)" }}>{correct}/{total}</span>
              </div>
            );
          })}

          {/* Question grid */}
          <div className="t-menu muted" style={{ margin: "20px 0 10px" }}>Вопросы</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {sq.map((s, i) => {
              const ans = answers.find((a) => a.questionId === s.question.id);
              const correct = ans?.isCorrect;
              const isCurrent = i === selectedQ;
              return (
                <button key={i} onClick={() => setSelectedQ(i)} style={{
                  width: 36, height: 36, borderRadius: 8, border: isCurrent ? "2px solid var(--c-blue)" : "none",
                  background: correct === true ? "rgba(0,204,82,0.12)" : correct === false ? "rgba(255,68,0,0.12)" : "var(--c-g96)",
                  color: correct === true ? "var(--c-green)" : correct === false ? "var(--c-red)" : "var(--c-g48)",
                  fontSize: 13, fontWeight: 600, cursor: "pointer",
                }}>{s.position}</button>
              );
            })}
          </div>
        </div>

        {/* Right: heatmap viewer */}
        <div style={{ flex: 1, padding: 24, background: "var(--bg-app)", overflow: "auto" }}>
          {currentSQ ? (
            <>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                <div>
                  <div className="t-h2">Вопрос #{currentSQ.position} · {currentSQ.question.track}</div>
                  <div className="t-body2 muted">
                    Heatmap курсора · {fmtSec(currentAnswer?.timeSpentSec ?? null)} на вопросе ·{" "}
                    {currentAnswer?.isCorrect === true ? "ответ верный" : currentAnswer?.isCorrect === false ? "ответ неверный" : "не отвечен"}
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button className="btn btn-secondary" onClick={() => setSelectedQ(Math.max(0, selectedQ - 1))} disabled={selectedQ === 0}>
                    <Icon name="arrow-left" size={16} />
                  </button>
                  <button className="btn btn-secondary" onClick={() => setSelectedQ(Math.min(sq.length - 1, selectedQ + 1))} disabled={selectedQ === sq.length - 1}>
                    <Icon name="arrow-right" size={16} />
                  </button>
                </div>
              </div>

              {/* Question preview + heatmap */}
              <div style={{ position: "relative", background: "#fff", border: "1px solid var(--bg-divider)", borderRadius: 16, overflow: "hidden", minHeight: 480 }}>
                {/* Question content */}
                <div style={{ padding: 40 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
                    {(() => { const p = TRACK_PALETTE[currentSQ.question.track]; return <span className="chip" style={{ background: p?.bg, color: p?.fg }}>{currentSQ.question.track}</span>; })()}
                    <span className="t-body2 muted">Вопрос {currentSQ.position} из {sq.length}</span>
                  </div>
                  <div style={{ fontSize: 20, fontWeight: 600, lineHeight: 1.35, marginBottom: 24, maxWidth: 680 }}>
                    {currentSQ.question.text}
                  </div>
                  {currentSQ.question.type === "request_builder" ? (
                    <div style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 760 }}>
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        <span style={{ fontFamily: "monospace", fontSize: 13, background: "var(--c-g96)", padding: "4px 10px", borderRadius: 6, color: "var(--c-blue)", fontWeight: 600 }}>{currentSQ.question.expectedMethod}</span>
                        <span style={{ fontFamily: "monospace", fontSize: 13, background: "var(--c-g96)", padding: "4px 10px", borderRadius: 6 }}>{currentSQ.question.targetUrl}</span>
                        <span style={{ fontFamily: "monospace", fontSize: 13, background: "var(--c-g96)", padding: "4px 10px", borderRadius: 6, color: "var(--c-green)" }}>{currentSQ.question.expectedStatus}</span>
                      </div>
                      <div className="t-body2 muted">Попыток: {currentAttempts.length}</div>
                      {currentAttempts.slice(-3).map((attempt) => (
                        <div key={attempt.attemptNumber} style={{ border: "1px solid var(--bg-divider)", borderRadius: 10, padding: 12, background: attempt.isCorrect ? "rgba(0,204,82,0.06)" : "#fff" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                            <span style={{ fontFamily: "monospace", fontSize: 13 }}>{attempt.attemptNumber}. {attempt.method} {attempt.url}</span>
                            <span style={{ color: attempt.isCorrect ? "var(--c-green)" : "var(--c-red)", fontWeight: 600 }}>{attempt.responseStatus ?? "error"}</span>
                          </div>
                          <pre style={{ margin: 0, fontSize: 12, maxHeight: 120, overflow: "auto", color: attempt.isCorrect ? "var(--c-black)" : "var(--c-red)" }}>
                            {attempt.errorDetails || JSON.stringify(attempt.responseBody, null, 2)}
                          </pre>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: 12, maxWidth: 680 }}>
                      {currentSQ.question.options.map((opt, oi) => {
                        const isSelected = currentAnswer?.selectedIdx === oi;
                        const isCorrect = oi === currentSQ.question.correctIdx;
                        let borderColor = "var(--c-g96)";
                        let bg = "#fff";
                        if (isCorrect) { borderColor = "rgba(0,204,82,0.5)"; bg = "rgba(0,204,82,0.06)"; }
                        if (isSelected && !isCorrect) { borderColor = "rgba(255,68,0,0.5)"; bg = "rgba(255,68,0,0.04)"; }
                        return (
                          <div key={oi} style={{ padding: "16px 18px", borderRadius: 12, border: `1.5px solid ${borderColor}`, background: bg, display: "flex", alignItems: "center", gap: 12 }}>
                            <div style={{
                              width: 20, height: 20, borderRadius: "50%", flexShrink: 0,
                              border: `2px solid ${isCorrect ? "var(--c-green)" : isSelected ? "var(--c-red)" : "var(--c-g80)"}`,
                              background: isCorrect ? "var(--c-green)" : isSelected ? "var(--c-red)" : "transparent",
                              display: "flex", alignItems: "center", justifyContent: "center",
                            }}>
                              {(isCorrect || isSelected) && <div style={{ width: 7, height: 7, borderRadius: "50%", background: "#fff" }} />}
                            </div>
                            <span style={{ fontSize: 14 }}>{opt}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Heatmap overlay */}
                {currentEvents.length > 0 && <Heatmap events={currentEvents} />}

                {/* Legend */}
                <div style={{ position: "absolute", bottom: 16, left: 16, background: "#fff", borderRadius: 10, padding: "10px 14px", boxShadow: "0 4px 16px rgba(20,20,20,0.08)", display: "flex", alignItems: "center", gap: 14, fontSize: 12 }}>
                  <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ width: 10, height: 10, borderRadius: "50%", background: "#0077FF" }} />Клик
                  </span>
                  <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ width: 24, height: 6, borderRadius: 3, background: "linear-gradient(90deg,#0077FF22,#FF8800,#FF4400)" }} />Активность
                  </span>
                  <span className="muted">{clickCount} кликов · {currentEvents.length} событий</span>
                </div>
              </div>
            </>
          ) : (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", color: "var(--c-g48)" }}>
              Выберите вопрос
            </div>
          )}
        </div>
      </div>
    </>
  );
}
