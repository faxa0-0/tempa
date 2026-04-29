"use client";

import { useEffect, useState } from "react";
import { Logo } from "@/components/ui/Logo";
import { Avatar } from "@/components/ui/Avatar";
import { Icon } from "@/components/ui/Icon";

type Session = {
  scorePct: number | null; correctAnswers: number | null; totalQuestions: number | null;
  totalTimeSec: number | null; startedAt: string | null;
  intern: { name: string; track: string | null };
  answers: { questionId: string; isCorrect: boolean | null }[];
  sessionQuestions: { question: { track: string; id: string } }[];
};

function fmtSec(s: number | null) {
  if (!s) return "—";
  const m = Math.floor(s / 60), sec = s % 60;
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

const TRACK_COLORS: Record<string, string> = {
  API: "#0077FF", gRPC: "#AA43C4", Mobile: "#00CC52", Web: "#E0A500",
};

export default function ResultPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/intern/result").then((r) => r.json()).then((d) => {
      if (d.session) setSession(d.session);
      setLoading(false);
    });
  }, []);

  if (loading) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--c-g48)" }}>
      Загрузка результата…
    </div>
  );

  // Need to fetch last completed session
  const score = session?.scorePct ?? 0;
  const passed = score >= 100;
  const correct = session?.correctAnswers ?? 0;
  const total = session?.totalQuestions ?? 0;
  const circumference = 2 * Math.PI * 86;
  const arc = circumference * (score / 100);
  const name = session?.intern?.name ?? "";
  const avgSec = total > 0 && session?.totalTimeSec ? Math.round(session.totalTimeSec / total) : null;

  // Track breakdown
  const trackBreakdown: Record<string, { correct: number; total: number }> = {};
  if (session) {
    for (const sq of session.sessionQuestions) {
      const t = sq.question.track;
      if (!trackBreakdown[t]) trackBreakdown[t] = { correct: 0, total: 0 };
      trackBreakdown[t].total++;
      const ans = session.answers.find((a) => a.questionId === sq.question.id);
      if (ans?.isCorrect) trackBreakdown[t].correct++;
    }
  }

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      {/* Header */}
      <div style={{ height: 64, padding: "0 32px", display: "flex", alignItems: "center", justifyContent: "space-between", background: "#fff", borderBottom: "1px solid var(--bg-divider)" }}>
        <Logo size="sm" />
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {name && <Avatar name={name} />}
          <div style={{ fontSize: 13, fontWeight: 500 }}>{name}</div>
        </div>
      </div>

      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", background: "var(--bg-app)", padding: 32 }}>
        <div className="card" style={{ width: 680, padding: 48 }}>
          {/* Score ring */}
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 24 }}>
            <div style={{ position: "relative", width: 200, height: 200 }}>
              <svg width="200" height="200" viewBox="0 0 200 200">
                <circle cx="100" cy="100" r="86" fill="none" stroke="var(--c-g96)" strokeWidth="16" />
                <circle cx="100" cy="100" r="86" fill="none"
                  stroke={passed ? "var(--c-green)" : score >= 85 ? "var(--c-orange)" : "var(--c-red)"}
                  strokeWidth="16"
                  strokeDasharray={`${arc} ${circumference}`}
                  strokeLinecap="round"
                  transform="rotate(-90 100 100)"
                />
              </svg>
              <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
                <div style={{ fontSize: 48, fontWeight: 600, letterSpacing: "-0.02em", color: passed ? "var(--c-green)" : "var(--c-red)" }}>
                  {score.toFixed(0)}%
                </div>
                <div className="t-body2 muted">{correct} из {total}</div>
              </div>
            </div>
          </div>

          <div style={{ textAlign: "center", marginBottom: 32 }}>
            <div className="t-h1" style={{ marginBottom: 8 }}>
              {passed ? "Поздравляем, вы прошли!" : "К сожалению, не прошли"}
            </div>
            <div className="t-body1 muted" style={{ maxWidth: 460, margin: "0 auto" }}>
              {passed
                ? "Вы ответили правильно на все вопросы ассессмента. HR-команда свяжется с вами в течение 2–3 рабочих дней."
                : `Для прохождения необходимо набрать 100%. Вы набрали ${score.toFixed(0)}%. Обратитесь к администратору для повторного прохождения.`}
            </div>
          </div>

          {/* Track breakdown */}
          {Object.keys(trackBreakdown).length > 0 && (
            <div style={{ display: "grid", gridTemplateColumns: `repeat(${Object.keys(trackBreakdown).length},1fr)`, gap: 8, marginBottom: 32 }}>
              {Object.entries(trackBreakdown).map(([track, { correct: c, total: t }]) => (
                <div key={track} style={{ background: "var(--c-g96)", borderRadius: 12, padding: "14px 12px", textAlign: "center" }}>
                  <div style={{ fontSize: 12, fontWeight: 500, color: TRACK_COLORS[track] ?? "#888", marginBottom: 4, letterSpacing: "0.02em" }}>{track}</div>
                  <div style={{ fontSize: 18, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{c}/{t}</div>
                </div>
              ))}
            </div>
          )}

          {/* Time stats */}
          <div style={{ display: "flex", justifyContent: "space-between", padding: "14px 18px", background: "var(--c-g96)", borderRadius: 12, marginBottom: 24 }}>
            <div>
              <div className="t-body2 muted">Затрачено времени</div>
              <div className="t-h2" style={{ marginTop: 4, fontVariantNumeric: "tabular-nums" }}>
                {fmtSec(session?.totalTimeSec ?? null)}
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div className="t-body2 muted">Среднее на вопрос</div>
              <div className="t-h2" style={{ marginTop: 4, fontVariantNumeric: "tabular-nums" }}>{fmtSec(avgSec)}</div>
            </div>
          </div>

          <a href="/api/auth/logout" style={{ textDecoration: "none", display: "block" }}>
            <button className="btn btn-secondary btn-lg" style={{ width: "100%" }}>
              <Icon name="logout" size={18} />Выйти из системы
            </button>
          </a>
        </div>
      </div>
    </div>
  );
}
