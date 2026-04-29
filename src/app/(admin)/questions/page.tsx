"use client";

import { useEffect, useState } from "react";
import { Topbar } from "@/components/admin/Topbar";
import { Icon } from "@/components/ui/Icon";

type Track = "API" | "gRPC" | "Mobile" | "Web";
type QType = "mcq" | "request_builder";

type Question = {
  id: string;
  track: Track;
  type: QType;
  text: string;
  options: string[];
  correctIdx: number | null;
  targetUrl?: string | null;
  expectedMethod?: string | null;
  expectedStatus?: number | null;
  requiredHeaders?: Record<string, string> | null;
  requiredBody?: Record<string, string> | null;
  responseBodyMatch?: Record<string, string> | null;
};

const TRACK_PALETTE: Record<Track, { bg: string; fg: string }> = {
  API:    { bg: "rgba(0,119,255,0.12)",  fg: "#0077FF" },
  gRPC:   { bg: "rgba(170,67,196,0.12)", fg: "#AA43C4" },
  Mobile: { bg: "rgba(0,204,82,0.12)",   fg: "#00CC52" },
  Web:    { bg: "rgba(224,165,0,0.14)",  fg: "#E0A500" },
};

const TRACKS: Track[] = ["API", "gRPC", "Mobile", "Web"];
const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"];

function compactKV(value: Record<string, string>) {
  return Object.fromEntries(Object.entries(value).filter(([k]) => k.trim()));
}

function JsonKVEditor({
  label, value, onChange,
}: { label: string; value: Record<string, string>; onChange: (v: Record<string, string>) => void }) {
  const entries = Object.entries(value);
  function set(i: number, k: string, v: string) {
    const next = [...entries];
    next[i] = [k, v];
    onChange(Object.fromEntries(next));
  }
  function add() { onChange({ ...value, "": "" }); }
  function remove(i: number) {
    const next = entries.filter((_, j) => j !== i);
    onChange(Object.fromEntries(next));
  }
  return (
    <div>
      <label className="input-label">{label} <span className="t-body2 muted">— key: value, используйте &quot;*&quot; для любого значения</span></label>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {entries.map(([k, v], i) => (
          <div key={i} style={{ display: "flex", gap: 6 }}>
            <input className="input" style={{ flex: 1, height: 36 }} placeholder="Key" value={k}
              onChange={(e) => set(i, e.target.value, v)} />
            <input className="input" style={{ flex: 2, height: 36 }} placeholder="Value (* = любое)" value={v}
              onChange={(e) => set(i, k, e.target.value)} />
            <button type="button" onClick={() => remove(i)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--c-g48)", padding: "0 4px" }}>×</button>
          </div>
        ))}
        <button type="button" onClick={add} className="btn btn-secondary" style={{ fontSize: 12, height: 32, alignSelf: "flex-start" }}>
          <Icon name="plus" size={12} />Добавить поле
        </button>
      </div>
    </div>
  );
}

function QuestionModal({ q, onClose, onSaved }: { q: Partial<Question> | null; onClose: () => void; onSaved: () => void }) {
  const isEdit = !!q?.id;
  const [track, setTrack] = useState<Track>((q?.track as Track) ?? "API");
  const [type, setType] = useState<QType>(q?.type ?? "mcq");

  // MCQ fields
  const [text, setText] = useState(q?.text ?? "");
  const [options, setOptions] = useState<string[]>(q?.options?.length ? q.options : ["", "", "", ""]);
  const [correctIdx, setCorrectIdx] = useState(q?.correctIdx ?? 0);

  // Request builder fields
  const [targetUrl, setTargetUrl] = useState(q?.targetUrl ?? "");
  const [method, setMethod] = useState(q?.expectedMethod ?? "GET");
  const [expectedStatus, setExpectedStatus] = useState(String(q?.expectedStatus ?? "200"));
  const [reqHeaders, setReqHeaders] = useState<Record<string, string>>(
    (q?.requiredHeaders as Record<string, string>) ?? {}
  );
  const [reqBody, setReqBody] = useState<Record<string, string>>(
    (q?.requiredBody as Record<string, string>) ?? {}
  );
  const [resMatch, setResMatch] = useState<Record<string, string>>(
    (q?.responseBodyMatch as Record<string, string>) ?? {}
  );

  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  async function save() {
    setErr("");
    if (!text.trim()) { setErr("Введите текст задания"); return; }

    const payload: Record<string, unknown> = { track, type, text };

    if (type === "mcq") {
      if (options.some((o) => !o.trim())) { setErr("Заполните все варианты ответа"); return; }
      payload.options = options;
      payload.correctIdx = correctIdx;
    } else {
      if (!targetUrl.trim()) { setErr("Введите целевой URL"); return; }
      if (!expectedStatus || isNaN(Number(expectedStatus))) { setErr("Введите ожидаемый статус"); return; }
      payload.targetUrl = targetUrl.trim();
      payload.expectedMethod = method;
      payload.expectedStatus = Number(expectedStatus);
      const headers = compactKV(reqHeaders);
      const body = compactKV(reqBody);
      const match = compactKV(resMatch);
      payload.requiredHeaders = Object.keys(headers).length ? headers : null;
      payload.requiredBody = Object.keys(body).length ? body : null;
      payload.responseBodyMatch = Object.keys(match).length ? match : null;
    }

    setSaving(true);
    try {
      const url = isEdit ? `/api/admin/questions/${q!.id}` : "/api/admin/questions";
      const res = await fetch(url, {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) { onSaved(); onClose(); }
      else setErr((await res.json()).error ?? "Ошибка");
    } finally { setSaving(false); }
  }

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(20,20,20,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100 }}>
      <div className="card" style={{ width: 680, maxHeight: "92vh", overflow: "auto", padding: 32 }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20 }}>
          <div className="t-h2">{isEdit ? "Редактировать вопрос" : "Новый вопрос"}</div>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><Icon name="x" size={18} /></button>
        </div>

        {/* Type selector */}
        <div style={{ marginBottom: 20 }}>
          <label className="input-label">Тип вопроса</label>
          <div style={{ display: "flex", gap: 8 }}>
            {([["mcq", "MCQ — выбор ответа", "list"], ["request_builder", "Request Builder", "terminal"]] as const).map(([t, label, icon]) => (
              <button key={t} type="button" onClick={() => setType(t)} style={{
                flex: 1, padding: "10px 14px", borderRadius: 10, border: "1.5px solid",
                borderColor: type === t ? "var(--c-blue)" : "var(--bg-divider)",
                background: type === t ? "rgba(0,119,255,0.06)" : "#fff",
                color: type === t ? "var(--c-blue)" : "var(--c-g48)",
                fontWeight: 500, fontSize: 13, cursor: "pointer",
                display: "flex", alignItems: "center", gap: 8,
              }}>
                <Icon name={icon as "list" | "terminal"} size={16} />{label}
              </button>
            ))}
          </div>
        </div>

        {/* Track */}
        <div style={{ marginBottom: 16 }}>
          <label className="input-label">Трек</label>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {TRACKS.map((t) => (
              <button key={t} type="button" onClick={() => setTrack(t)} style={{
                padding: "8px 14px", borderRadius: 8, border: "1.5px solid",
                borderColor: track === t ? TRACK_PALETTE[t].fg : "var(--bg-divider)",
                background: track === t ? TRACK_PALETTE[t].bg : "#fff",
                color: track === t ? TRACK_PALETTE[t].fg : "var(--c-g48)",
                fontWeight: 500, fontSize: 13, cursor: "pointer",
              }}>{t}</button>
            ))}
          </div>
        </div>

        {/* Text */}
        <div style={{ marginBottom: 16 }}>
          <label className="input-label">{type === "mcq" ? "Текст вопроса" : "Описание задания"}</label>
          <textarea className="input" value={text} onChange={(e) => setText(e.target.value)}
            rows={3} style={{ height: "auto", paddingTop: 12, paddingBottom: 12, resize: "vertical" }}
            placeholder={type === "mcq" ? "Введите вопрос…" : "Опишите что нужно сделать (GET список пользователей, создать пользователя и т.д.)"} />
        </div>

        {type === "mcq" ? (
          <div style={{ marginBottom: 20 }}>
            <label className="input-label">Варианты ответа</label>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {options.map((opt, i) => (
                <div key={i} style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <button type="button" onClick={() => setCorrectIdx(i)} style={{
                    width: 22, height: 22, borderRadius: "50%", border: "2px solid",
                    borderColor: correctIdx === i ? "var(--c-green)" : "var(--c-g80)",
                    background: correctIdx === i ? "var(--c-green)" : "transparent",
                    display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0,
                  }}>
                    {correctIdx === i && <Icon name="check" size={11} color="#fff" />}
                  </button>
                  <input className="input" style={{ height: 40 }} placeholder={`Вариант ${String.fromCharCode(65 + i)}`}
                    value={opt} onChange={(e) => { const o = [...options]; o[i] = e.target.value; setOptions(o); }} />
                </div>
              ))}
            </div>
            <div className="help-text">Кликните на кружок, чтобы выбрать правильный ответ.</div>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 16, marginBottom: 20 }}>
            {/* Method + URL */}
            <div style={{ display: "flex", gap: 8 }}>
              <div style={{ width: 140 }}>
                <label className="input-label">Метод</label>
                <select className="input" value={method} onChange={(e) => setMethod(e.target.value)} style={{ height: 40 }}>
                  {METHODS.map((m) => <option key={m}>{m}</option>)}
                </select>
              </div>
              <div style={{ flex: 1 }}>
                <label className="input-label">Целевой URL</label>
                <input className="input" value={targetUrl} onChange={(e) => setTargetUrl(e.target.value)}
                  placeholder="/api/mock/users" style={{ height: 40 }} />
              </div>
              <div style={{ width: 100 }}>
                <label className="input-label">Статус</label>
                <input className="input" value={expectedStatus} onChange={(e) => setExpectedStatus(e.target.value)}
                  placeholder="200" style={{ height: 40 }} type="number" />
              </div>
            </div>

            <JsonKVEditor label="Обязательные заголовки" value={reqHeaders} onChange={setReqHeaders} />
            <JsonKVEditor label="Обязательное тело запроса" value={reqBody} onChange={setReqBody} />
            <JsonKVEditor label="Ожидаемые поля ответа" value={resMatch} onChange={setResMatch} />

            <div style={{ padding: 12, background: "rgba(0,184,217,0.08)", borderRadius: 10, fontSize: 13, color: "#00B8D9" }}>
              <b>Тест-эндпоинты:</b> /api/mock/users · /api/mock/users/1 · /api/mock/users/2 · /api/mock/users/3
            </div>
          </div>
        )}

        {err && <div className="error-text" style={{ marginBottom: 12 }}>⚠ {err}</div>}

        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn btn-secondary" onClick={onClose} style={{ flex: 1 }}>Отмена</button>
          <button className="btn btn-primary" onClick={save} disabled={saving} style={{ flex: 2 }}>
            {saving ? "Сохранение…" : <><Icon name="check" size={16} />{isEdit ? "Сохранить" : "Добавить"}</>}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function QuestionsPage() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [filterTrack, setFilterTrack] = useState<Track | "all">("all");
  const [modal, setModal] = useState<Partial<Question> | null | false>(false);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const data = await fetch("/api/admin/questions").then((r) => r.json());
    setQuestions(data);
    setLoading(false);
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, []);

  async function handleDelete(id: string) {
    if (!confirm("Удалить вопрос?")) return;
    await fetch(`/api/admin/questions/${id}`, { method: "DELETE" });
    load();
  }

  const filtered = filterTrack === "all" ? questions : questions.filter((q) => q.track === filterTrack);

  const counts = TRACKS.reduce((acc, t) => {
    acc[t] = questions.filter((q) => q.track === t).length;
    return acc;
  }, {} as Record<Track, number>);

  return (
    <>
      {modal !== false && (
        <QuestionModal q={modal} onClose={() => setModal(false)} onSaved={load} />
      )}

      <Topbar
        title="Вопросы"
        subtitle={`Банк вопросов · ${questions.length} вопросов`}
        right={
          <button className="btn btn-primary" onClick={() => setModal(null)}>
            <Icon name="plus" size={16} />Новый вопрос
          </button>
        }
      />

      <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>
        {/* Track filter rail */}
        <div style={{ width: 220, borderRight: "1px solid var(--bg-divider)", background: "#fff", padding: 20, flexShrink: 0 }}>
          <div className="t-menu muted" style={{ marginBottom: 12 }}>Треки</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <div className={`nav-item ${filterTrack === "all" ? "active" : ""}`} onClick={() => setFilterTrack("all")} style={{ justifyContent: "space-between" }}>
              <span style={{ display: "flex", alignItems: "center", gap: 10 }}><Icon name="list" size={16} />Все треки</span>
              <span style={{ fontSize: 12, color: "var(--c-g48)" }}>{questions.length}</span>
            </div>
            {TRACKS.map((t) => (
              <div key={t} className={`nav-item ${filterTrack === t ? "active" : ""}`} onClick={() => setFilterTrack(t)} style={{ justifyContent: "space-between" }}>
                <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ width: 8, height: 8, borderRadius: "50%", background: TRACK_PALETTE[t].fg }} />
                  {t}
                </span>
                <span style={{ fontSize: 12, color: "var(--c-g48)" }}>{counts[t] ?? 0}</span>
              </div>
            ))}
          </div>
        </div>

        {/* List */}
        <div style={{ flex: 1, padding: 24, overflow: "auto", background: "var(--bg-app)" }}>
          {loading ? (
            <div style={{ textAlign: "center", padding: 48, color: "var(--c-g48)" }}>Загрузка…</div>
          ) : filtered.length === 0 ? (
            <div style={{ textAlign: "center", padding: 48, color: "var(--c-g48)" }}>
              Вопросов нет.{" "}
              <button onClick={() => setModal(null)} style={{ background: "none", border: "none", color: "var(--c-blue)", cursor: "pointer", fontSize: 14 }}>Добавить первый →</button>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {filtered.map((q, i) => {
                const p = TRACK_PALETTE[q.track];
                const isRB = q.type === "request_builder";
                return (
                  <div key={q.id} className="card-flat" style={{ padding: 20, display: "flex", gap: 20 }}>
                    <div style={{ flexShrink: 0, width: 36, height: 36, borderRadius: 10, background: "var(--c-g96)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 600, fontSize: 13, color: "var(--c-g48)" }}>
                      {String(i + 1).padStart(2, "0")}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                        <span className="chip" style={{ background: p.bg, color: p.fg }}>{q.track}</span>
                        {isRB && (
                          <span className="chip" style={{ background: "rgba(0,184,217,0.1)", color: "#00B8D9" }}>
                            <Icon name="terminal" size={11} />Request Builder
                          </span>
                        )}
                      </div>
                      <div className="t-h2" style={{ marginBottom: 10 }}>{q.text}</div>

                      {isRB ? (
                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                          <span style={{ fontFamily: "monospace", fontSize: 13, background: "var(--c-g96)", padding: "4px 10px", borderRadius: 6, fontWeight: 600, color: "#0077FF" }}>{q.expectedMethod}</span>
                          <span style={{ fontFamily: "monospace", fontSize: 13, background: "var(--c-g96)", padding: "4px 10px", borderRadius: 6 }}>{q.targetUrl}</span>
                          <span style={{ fontFamily: "monospace", fontSize: 13, background: "var(--c-g96)", padding: "4px 10px", borderRadius: 6, color: "var(--c-green)" }}>{q.expectedStatus}</span>
                        </div>
                      ) : (
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: 8 }}>
                          {(q.options ?? []).map((opt, oi) => (
                            <div key={oi} style={{
                              padding: "10px 14px", borderRadius: 8,
                              background: oi === q.correctIdx ? "rgba(0,204,82,0.08)" : "#FAFBFD",
                              border: `1px solid ${oi === q.correctIdx ? "rgba(0,204,82,0.32)" : "var(--bg-divider)"}`,
                              display: "flex", alignItems: "center", gap: 10, fontSize: 13,
                            }}>
                              <div style={{
                                width: 18, height: 18, borderRadius: "50%", flexShrink: 0,
                                border: `1.5px solid ${oi === q.correctIdx ? "var(--c-green)" : "var(--c-g80)"}`,
                                background: oi === q.correctIdx ? "var(--c-green)" : "transparent",
                                display: "flex", alignItems: "center", justifyContent: "center",
                              }}>
                                {oi === q.correctIdx && <Icon name="check" size={12} color="#fff" />}
                              </div>
                              <span>{opt}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                      <button className="btn btn-icon" onClick={() => setModal(q)}><Icon name="edit" size={16} /></button>
                      <button className="btn btn-icon" style={{ color: "var(--c-red)" }} onClick={() => handleDelete(q.id)}><Icon name="trash" size={16} /></button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
