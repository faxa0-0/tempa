"use client";

import { useEffect, useState } from "react";
import { Topbar } from "@/components/admin/Topbar";
import { Icon } from "@/components/ui/Icon";

type Config = {
  timeLimitMinutes: number;
  passingScorePct: number;
  poolApi: number;
  poolGrpc: number;
  poolMobile: number;
  poolWeb: number;
  cursorTracking: boolean;
  trackTimePerQuestion: boolean;
  allowNavigation: boolean;
  copyProtection: boolean;
};

const PRESETS = [15, 30, 45, 60];

function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!value)}
      className="toggle"
      style={{ background: value ? "var(--c-blue)" : "var(--c-g80)" }}
    >
      <div className="toggle-thumb" style={{ left: value ? 22 : 2 }} />
    </button>
  );
}

export default function SettingsPage() {
  const [cfg, setCfg] = useState<Config | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/admin/settings").then((r) => r.json()).then(setCfg);
  }, []);

  async function save() {
    if (!cfg) return;
    setSaving(true);
    await fetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(cfg),
    });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  if (!cfg) return (
    <>
      <Topbar title="Настройки теста" />
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--c-g48)" }}>Загрузка…</div>
    </>
  );

  const totalQuestions = cfg.poolApi + cfg.poolGrpc + cfg.poolMobile + cfg.poolWeb;
  const timePerQ = totalQuestions > 0 ? ((cfg.timeLimitMinutes * 60) / totalQuestions / 60).toFixed(1) : "—";

  const TOGGLES = [
    { key: "cursorTracking" as const, name: "Трекинг курсора и кликов", desc: "Записываются координаты движений и клики. Отображаются heatmap-ом для администратора." },
    { key: "trackTimePerQuestion" as const, name: "Время на каждом вопросе", desc: "Сколько секунд стажёр провёл на каждом вопросе." },
    { key: "allowNavigation" as const, name: "Возможность вернуться к пропущенным", desc: "В пределах общего времени стажёр может перепрыгивать между вопросами." },
    { key: "copyProtection" as const, name: "Защита от копирования контента", desc: "Запрет на копирование текста вопросов (Ctrl+C)." },
  ];

  const POOLS = [
    { key: "poolApi" as const, label: "API", color: "#0077FF" },
    { key: "poolGrpc" as const, label: "gRPC", color: "#AA43C4" },
    { key: "poolMobile" as const, label: "Mobile", color: "#00CC52" },
    { key: "poolWeb" as const, label: "Web", color: "#E0A500" },
  ];

  return (
    <>
      <Topbar
        title="Настройки теста"
        subtitle="Параметры применяются ко всем новым ассессментам"
        right={
          <div style={{ display: "flex", gap: 8 }}>
            {saved && <span style={{ color: "var(--c-green)", fontSize: 13, display: "flex", alignItems: "center", gap: 4 }}><Icon name="check" size={14} />Сохранено</span>}
            <button className="btn btn-primary" onClick={save} disabled={saving}>
              <Icon name="check" size={16} />{saving ? "Сохранение…" : "Сохранить"}
            </button>
          </div>
        }
      />

      <div style={{ flex: 1, padding: 32, overflow: "auto", background: "var(--bg-app)" }}>
        <div style={{ maxWidth: 800, display: "flex", flexDirection: "column", gap: 16 }}>

          {/* Time */}
          <div className="card">
            <div style={{ display: "flex", alignItems: "flex-start", gap: 16, marginBottom: 24 }}>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: "var(--c-blue-12)", color: "var(--c-blue)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <Icon name="clock" size={22} />
              </div>
              <div>
                <div className="t-h2">Общее время на ассессмент</div>
                <div className="t-body2 muted" style={{ marginTop: 4 }}>После окончания теста все непосещённые вопросы автоматически получают 0 баллов.</div>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 16 }}>
              <div style={{ flex: 1, padding: "14px 18px", background: "var(--c-g96)", borderRadius: 12, display: "flex", alignItems: "baseline", gap: 8 }}>
                <input
                  type="number" min={5} max={90}
                  value={cfg.timeLimitMinutes}
                  onChange={(e) => setCfg({ ...cfg, timeLimitMinutes: Number(e.target.value) })}
                  style={{ flex: 1, border: "none", outline: "none", background: "transparent", fontFamily: "inherit", fontSize: 32, fontWeight: 600, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums", width: 80 }}
                />
                <span className="t-body1 muted">минут</span>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                {PRESETS.map((v) => (
                  <button key={v} className="btn btn-secondary" onClick={() => setCfg({ ...cfg, timeLimitMinutes: v })}
                    style={{ minWidth: 56, background: cfg.timeLimitMinutes === v ? "var(--c-blue-08)" : undefined, color: cfg.timeLimitMinutes === v ? "var(--c-blue)" : undefined }}>
                    {v} мин
                  </button>
                ))}
              </div>
            </div>

            {/* Slider */}
            <div>
              <input type="range" min={5} max={90} value={cfg.timeLimitMinutes}
                onChange={(e) => setCfg({ ...cfg, timeLimitMinutes: Number(e.target.value) })}
                style={{ width: "100%", accentColor: "var(--c-blue)" }} />
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span className="t-body2 muted">5 мин</span>
                <span className="t-body2 muted">90 мин</span>
              </div>
            </div>
          </div>

          {/* Pool composition */}
          <div className="card">
            <div className="t-h2" style={{ marginBottom: 4 }}>Состав ассессмента</div>
            <div className="t-body2 muted" style={{ marginBottom: 20 }}>Количество вопросов, выбираемых случайно из банка для каждого трека.</div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 12 }}>
              {POOLS.map((p) => (
                <div key={p.key} style={{ padding: 16, border: "1.5px solid var(--bg-divider)", borderRadius: 12 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                    <span style={{ width: 8, height: 8, borderRadius: "50%", background: p.color }} />
                    <span className="t-body1-m">{p.label}</span>
                  </div>
                  <input
                    type="number" min={0} max={20}
                    value={cfg[p.key]}
                    onChange={(e) => setCfg({ ...cfg, [p.key]: Number(e.target.value) })}
                    style={{ width: 56, border: "1.5px solid var(--c-g96)", borderRadius: 8, padding: "8px 10px", fontFamily: "inherit", fontSize: 20, fontWeight: 600, textAlign: "center", fontVariantNumeric: "tabular-nums", outline: "none" }}
                  />
                </div>
              ))}
            </div>

            <div style={{ marginTop: 16, padding: "12px 16px", background: "var(--c-blue-08)", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span className="t-body1" style={{ color: "var(--c-blue)" }}>Итого</span>
              <span className="t-h2" style={{ color: "var(--c-blue)" }}>{totalQuestions} вопросов · ~{timePerQ} мин на вопрос</span>
            </div>
          </div>

          {/* Behaviour */}
          <div className="card">
            <div className="t-h2" style={{ marginBottom: 16 }}>Поведение и трекинг</div>
            {TOGGLES.map((t, i) => (
              <div key={t.key} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 0", borderBottom: i < TOGGLES.length - 1 ? "1px solid var(--bg-divider)" : "none" }}>
                <div style={{ flex: 1, paddingRight: 24 }}>
                  <div className="t-body1-m">{t.name}</div>
                  <div className="t-body2 muted" style={{ marginTop: 2 }}>{t.desc}</div>
                </div>
                <Toggle value={cfg[t.key]} onChange={(v) => setCfg({ ...cfg, [t.key]: v })} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
