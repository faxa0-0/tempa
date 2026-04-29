"use client";

import { useState } from "react";
import { Topbar } from "@/components/admin/Topbar";
import { Icon } from "@/components/ui/Icon";
import Link from "next/link";

function generatePassword(length = 12) {
  const chars = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#$";
  return Array.from({ length }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

function generateLogin(name: string) {
  return name.trim().toLowerCase()
    .replace(/ё/g, "e").replace(/[а-я]/g, (c) => {
      const m: Record<string, string> = {а:"a",б:"b",в:"v",г:"g",д:"d",е:"e",ж:"zh",з:"z",и:"i",й:"y",к:"k",л:"l",м:"m",н:"n",о:"o",п:"p",р:"r",с:"s",т:"t",у:"u",ф:"f",х:"kh",ц:"ts",ч:"ch",ш:"sh",щ:"sch",ы:"y",э:"e",ю:"yu",я:"ya"};
      return m[c] ?? c;
    })
    .replace(/\s+/g, ".").replace(/[^a-z0-9.]/g, "");
}

export default function CreateInternPage() {
  const [name, setName] = useState("");
  const [login, setLogin] = useState("");
  const track = "QA";
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [showPwd, setShowPwd] = useState(false);

  function handleNameChange(v: string) {
    setName(v);
    if (!login) setLogin(generateLogin(v));
  }

  function handleGenerate() {
    setPassword(generatePassword());
    setShowPwd(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!password) { setError("Задайте пароль"); return; }
    setLoading(true);
    try {
      const res = await fetch("/api/admin/interns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, login, track, password }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error ?? "Ошибка");
      else setDone(true);
    } catch {
      setError("Сетевая ошибка");
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <>
        <Topbar title={<span style={{ display: "flex", alignItems: "center", gap: 12 }}><Link href="/dashboard" style={{ display: "flex" }}><Icon name="arrow-left" size={18} /></Link>Создание стажёра</span>} />
        <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", background: "var(--bg-app)", padding: 32 }}>
          <div className="card" style={{ width: 480, textAlign: "center", padding: 48 }}>
            <div style={{ width: 64, height: 64, borderRadius: 20, background: "rgba(0,204,82,0.12)", color: "var(--c-green)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 20px" }}>
              <Icon name="check-circle" size={32} />
            </div>
            <div className="t-h1" style={{ marginBottom: 8 }}>Стажёр создан!</div>
            <div className="t-body1 muted" style={{ marginBottom: 24 }}>
              Учётная запись <b>@{login}</b> готова. Передайте данные кандидату.
            </div>
            <div style={{ background: "var(--c-g96)", borderRadius: 12, padding: "16px 20px", marginBottom: 24, textAlign: "left" }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                <span className="t-body2 muted">Логин</span>
                <span className="t-body1-m">{login}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span className="t-body2 muted">Пароль</span>
                <span className="t-body1-m" style={{ fontFamily: "monospace" }}>{password}</span>
              </div>
            </div>
            <div style={{ display: "flex", gap: 12 }}>
              <Link href="/interns/create" style={{ flex: 1, textDecoration: "none" }}>
                <button className="btn btn-secondary" style={{ width: "100%" }} onClick={() => { setName(""); setLogin(""); setPassword(""); setDone(false); }}>
                  <Icon name="plus" size={16} />Ещё один
                </button>
              </Link>
              <Link href="/dashboard" style={{ flex: 1, textDecoration: "none" }}>
                <button className="btn btn-primary" style={{ width: "100%" }}>На дашборд</button>
              </Link>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Topbar
        title={<span style={{ display: "flex", alignItems: "center", gap: 12 }}><Link href="/dashboard" style={{ display: "flex" }}><Icon name="arrow-left" size={18} /></Link>Создание стажёра</span>}
        subtitle="Генерация учётной записи для кандидата"
      />
      <div style={{ flex: 1, display: "flex", alignItems: "flex-start", justifyContent: "center", background: "var(--bg-app)", padding: 32, overflow: "auto" }}>
        <div style={{ width: "100%", maxWidth: 560 }}>
          <form onSubmit={handleSubmit} className="card" style={{ padding: 32 }}>
            <div style={{ marginBottom: 20 }}>
              <label className="input-label">ФИО кандидата</label>
              <input className="input" placeholder="Иван Петров" value={name} onChange={(e) => handleNameChange(e.target.value)} required />
            </div>

            <div style={{ marginBottom: 20 }}>
              <label className="input-label">Логин</label>
              <div style={{ position: "relative" }}>
                <div style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "var(--c-g48)", fontSize: 14 }}>@</div>
                <input className="input" placeholder="ivan.petrov" value={login} onChange={(e) => setLogin(e.target.value)} style={{ paddingLeft: 30 }} required />
              </div>
            </div>

            <div style={{ marginBottom: 20 }}>
              <label className="input-label">Трек</label>
              <div style={{ padding: "12px 14px", borderRadius: 10, border: "1.5px solid rgba(0,184,217,0.32)", background: "rgba(0,184,217,0.08)", color: "#00B8D9", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 8 }}>
                <Icon name="shield" size={16} />QA
              </div>
              <div className="help-text">У всех стажёров трек QA; темы вопросов настраиваются отдельно: API, gRPC, Mobile и Web.</div>
            </div>

            <div style={{ marginBottom: 24 }}>
              <label className="input-label">Пароль</label>
              <div style={{ display: "flex", gap: 8 }}>
                <div style={{ position: "relative", flex: 1 }}>
                  <input
                    className="input"
                    type={showPwd ? "text" : "password"}
                    placeholder="Введите или сгенерируйте"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    style={{ paddingRight: 42, fontFamily: password ? "monospace" : "inherit" }}
                  />
                  <button type="button" onClick={() => setShowPwd(!showPwd)} style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "var(--c-g48)" }}>
                    <Icon name={showPwd ? "eye" : "eye-off"} size={16} />
                  </button>
                </div>
                <button type="button" className="btn btn-secondary" onClick={handleGenerate}>
                  <Icon name="refresh" size={16} />Генерировать
                </button>
              </div>
              <div className="help-text">Пароль хранится в зашифрованном виде (bcrypt). Сохраните его перед отправкой.</div>
            </div>

            {error && <div className="error-text" style={{ marginBottom: 12 }}>⚠ {error}</div>}

            <button type="submit" className="btn btn-primary btn-lg" style={{ width: "100%" }} disabled={loading}>
              {loading ? "Создаём…" : <><Icon name="check" size={18} />Создать стажёра</>}
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
