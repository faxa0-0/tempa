import Link from "next/link";
import { prisma } from "@/lib/db";
import { Topbar } from "@/components/admin/Topbar";
import { Avatar } from "@/components/ui/Avatar";
import { Icon } from "@/components/ui/Icon";

const TRACK_COLORS: Record<string, string> = {
  API: "#0077FF", gRPC: "#AA43C4", Mobile: "#00CC52", Web: "#E0A500", QA: "#00B8D9",
};

function StatusChip({ status, score }: { status: string; score: number | null }) {
  if (status === "completed") {
    if (score === 100) return <span className="chip chip-green"><Icon name="check" size={12} />Принят</span>;
    return <span className="chip chip-red"><Icon name="x" size={12} />Не прошёл</span>;
  }
  if (status === "in_progress") return <span className="chip chip-blue"><Icon name="clock" size={12} />Проходит</span>;
  return <span className="chip chip-grey">Ожидает</span>;
}

function formatTime(sec: number | null) {
  if (!sec) return "—";
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default async function DashboardPage() {
  const interns = await prisma.user.findMany({
    where: { role: "intern" },
    orderBy: { createdAt: "desc" },
    include: {
      sessions: {
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  });

  const total = interns.length;
  const passed = interns.filter((i) => i.sessions[0]?.scorePct === 100).length;
  const inProgress = interns.filter((i) => i.sessions[0]?.status === "in_progress").length;
  const failed = interns.filter((i) => i.sessions[0]?.status === "completed" && (i.sessions[0]?.scorePct ?? 0) < 100).length;

  return (
    <>
      <Topbar
        title="Стажёры"
        subtitle="Управление кандидатами и их результатами"
        right={
          <Link href="/interns/create">
            <button className="btn btn-primary"><Icon name="plus" size={16} />Создать стажёра</button>
          </Link>
        }
      />

      <div style={{ flex: 1, padding: 32, overflow: "auto", background: "var(--bg-app)" }}>
        {/* Stats */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 16, marginBottom: 24 }}>
          {[
            { label: "Всего кандидатов", value: total, sub: "за всё время" },
            { label: "Прошли успешно", value: passed, accent: "var(--c-green)", sub: "100%" },
            { label: "В процессе", value: inProgress, accent: "var(--c-blue)" },
            { label: "Не прошли", value: failed, accent: "var(--c-red)" },
          ].map((s, i) => (
            <div key={i} className="card" style={{ padding: 20 }}>
              <div className="t-body2 muted" style={{ marginBottom: 12 }}>{s.label}</div>
              <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                <div style={{ fontSize: 28, fontWeight: 600, letterSpacing: "-0.02em", color: s.accent ?? "var(--c-black)" }}>{s.value}</div>
                {s.sub && <div className="t-body2 muted">{s.sub}</div>}
              </div>
            </div>
          ))}
        </div>

        {/* Table */}
        <div className="card-flat" style={{ overflow: "hidden" }}>
          <table className="tbl">
            <thead>
              <tr>
                <th>Кандидат</th>
                <th>Трек</th>
                <th>Статус</th>
                <th style={{ textAlign: "right" }}>Балл</th>
                <th>Время</th>
                <th>Дата</th>
                <th style={{ width: 60 }}></th>
              </tr>
            </thead>
            <tbody>
              {interns.map((intern) => {
                const session = intern.sessions[0];
                const status = session?.status ?? "pending";
                const score = session?.scorePct ?? null;
                const date = session?.completedAt
                  ? new Intl.DateTimeFormat("ru", { day: "numeric", month: "short" }).format(session.completedAt)
                  : "не начат";

                return (
                  <tr key={intern.id}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <Avatar name={intern.name} />
                        <div>
                          <div style={{ fontWeight: 500 }}>{intern.name}</div>
                          <div className="t-body2 muted">@{intern.login}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      {intern.track && (
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                          <span style={{ width: 8, height: 8, borderRadius: "50%", background: TRACK_COLORS[intern.track] ?? "#ccc" }} />
                          <span className="muted">{intern.track}</span>
                        </span>
                      )}
                    </td>
                    <td><StatusChip status={status} score={score} /></td>
                    <td style={{
                      textAlign: "right", fontVariantNumeric: "tabular-nums", fontWeight: 500,
                      color: score == null ? "var(--c-g80)" : score === 100 ? "var(--c-green)" : score >= 85 ? "var(--c-orange)" : "var(--c-red)",
                    }}>
                      {score == null ? "—" : `${score.toFixed(0)}%`}
                    </td>
                    <td className="muted" style={{ fontVariantNumeric: "tabular-nums" }}>{formatTime(session?.totalTimeSec ?? null)}</td>
                    <td className="muted">{date}</td>
                    <td>
                      {session && (
                        <Link href={`/interns/${intern.id}/results`}>
                          <button className="btn btn-icon" style={{ width: 28, height: 28 }} title="Результаты">
                            <Icon name="chart" size={15} />
                          </button>
                        </Link>
                      )}
                    </td>
                  </tr>
                );
              })}
              {interns.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ textAlign: "center", padding: 48, color: "var(--c-g48)" }}>
                    Стажёров пока нет. <Link href="/interns/create" style={{ color: "var(--c-blue)" }}>Создать первого →</Link>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
