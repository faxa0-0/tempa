"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/ui/Logo";
import { Avatar } from "@/components/ui/Avatar";
import { Icon } from "@/components/ui/Icon";

type Config = { timeLimitMinutes: number; totalQuestions: number };

export default function StartPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [config, setConfig] = useState<Config | null>(null);
  const [userName, setUserName] = useState("");
  const [userTrack, setUserTrack] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    // Get session info from cookie via API
    fetch("/api/intern/session").then((r) => r.json()).then((d) => {
      if (d.session?.status === "completed") {
        router.replace("/result");
        return;
      }
      if (d.session?.status === "in_progress") {
        router.replace("/test");
        return;
      }
    });
    fetch("/api/intern/config").then((r) => r.json()).then(setConfig);
    // Get user name from cookie (decoded on client via /api/me or embed in session)
    fetch("/api/auth/me").then((r) => r.json()).then((d) => {
      if (d.name) setUserName(d.name);
      if (d.track) setUserTrack(d.track);
    });
  }, [router]);

  async function handleStart() {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/intern/session", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 409) { router.push("/test"); return; }
        setError(data.error ?? "Ошибка запуска. Попробуйте снова.");
      } else {
        router.push("/test");
      }
    } catch {
      setError("Сетевая ошибка");
    } finally {
      setLoading(false);
    }
  }

  const totalQ = config?.totalQuestions ?? "…";

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      {/* Header */}
      <div style={{ height: 64, padding: "0 32px", display: "flex", alignItems: "center", justifyContent: "space-between", background: "#fff", borderBottom: "1px solid var(--bg-divider)" }}>
        <Logo />
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {userName && <Avatar name={userName} />}
          <div>
            <div style={{ fontSize: 13, fontWeight: 500 }}>{userName}</div>
            {userTrack && <div className="t-body2 muted">{userTrack}</div>}
          </div>
          <a href="/api/auth/logout">
            <button style={{ background: "none", border: "none", cursor: "pointer", display: "flex", padding: 4 }}>
              <Icon name="logout" size={18} color="var(--c-g48)" />
            </button>
          </a>
        </div>
      </div>

      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", background: "var(--bg-app)", padding: 32 }}>
        <div className="card" style={{ width: 680, padding: 48 }}>
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 24 }}>
            <div style={{ width: 72, height: 72, borderRadius: 20, background: "var(--c-blue-12)", color: "var(--c-blue)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Icon name="play" size={32} />
            </div>
          </div>

          <div style={{ textAlign: "center", marginBottom: 32 }}>
            <div className="t-balance" style={{ marginBottom: 8 }}>Готовы начать ассессмент?</div>
            <div className="t-body1 muted">
              {userName && <>Привет, {userName.split(" ")[0]}! </>}
              Пройдите технический отбор{userTrack && <> по треку <b style={{ color: "var(--c-blue)" }}>{userTrack}</b></>}
            </div>
          </div>

          {/* Stats */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 12, marginBottom: 24 }}>
            {[
              { l: "Вопросов", v: String(totalQ), i: "list" as const },
              { l: "Времени", v: config ? `${config.timeLimitMinutes} мин` : "…", i: "clock" as const  },
              { l: "Проходной балл", v: "100%", i: "check-circle" as const },
            ].map((s, i) => (
              <div key={i} style={{ background: "var(--c-g96)", borderRadius: 12, padding: 16, textAlign: "center" }}>
                <div style={{ color: "var(--c-blue)", display: "flex", justifyContent: "center", marginBottom: 6 }}>
                  <Icon name={s.i} size={18} />
                </div>
                <div className="t-h2">{s.v}</div>
                <div className="t-body2 muted" style={{ marginTop: 2 }}>{s.l}</div>
              </div>
            ))}
          </div>

          {/* Rules */}
          <div style={{ background: "#fff", border: "1px solid var(--bg-divider)", borderRadius: 12, padding: 20, marginBottom: 24 }}>
            <div className="t-body1-m" style={{ marginBottom: 12 }}>Перед началом обратите внимание</div>
            {[
              "Каждый вопрос имеет 4 варианта ответа, верный — только один.",
              "Вы можете возвращаться к пропущенным вопросам в пределах общего времени.",
              "Когда время закончится, тест завершится автоматически. Незаполненные ответы получат 0 баллов.",
              "С момента нажатия «Старт» система записывает движения курсора и время на каждом вопросе.",
            ].map((r, i) => (
              <div key={i} style={{ display: "flex", gap: 10, padding: "8px 0", alignItems: "flex-start" }}>
                <div style={{ color: "var(--c-blue)", flexShrink: 0, marginTop: 2 }}><Icon name="check-circle" size={16} /></div>
                <div className="t-body1">{r}</div>
              </div>
            ))}
          </div>

          {error && <div className="error-text" style={{ marginBottom: 12, textAlign: "center" }}>⚠ {error}</div>}

          <button className="btn btn-primary btn-lg" style={{ width: "100%" }} onClick={handleStart} disabled={loading}>
            <Icon name="play" size={18} />{loading ? "Запускаем…" : "Старт ассессмента"}
          </button>
          <div className="t-body2 muted" style={{ textAlign: "center", marginTop: 12 }}>
            Нажимая «Старт», вы соглашаетесь с записью телеметрии (курсор, клики, время)
          </div>
        </div>
      </div>
    </div>
  );
}
