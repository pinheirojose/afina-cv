"use client";

import { useEffect, useRef, useState } from "react";
import type { AnalysisResult, Lang } from "@/lib/analysis/schema";
import { DICTS } from "@/lib/i18n";
import Results from "./Results";

type OutLang = "auto" | Lang;

const store = {
  get: (k: string) => { try { return localStorage.getItem(k) ?? ""; } catch { return ""; } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* sem armazenamento */ } },
};

export default function App() {
  const [ui, setUi] = useState<Lang>("pt");
  const t = DICTS[ui];
  const [cv, setCv] = useState("");
  const [job, setJob] = useState("");
  const [outLang, setOutLang] = useState<OutLang>("auto");
  const [fileMsg, setFileMsg] = useState<{ text: string; err?: boolean } | null>(null);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setCv(store.get("afinacv-cv"));
    setJob(store.get("afinacv-job"));
    const saved = store.get("afinacv-ui");
    if (saved === "pt" || saved === "en") setUi(saved);
    else if (!navigator.language.toLowerCase().startsWith("pt")) setUi("en");
  }, []);
  useEffect(() => { document.documentElement.lang = ui === "pt" ? "pt-PT" : "en"; store.set("afinacv-ui", ui); }, [ui]);
  useEffect(() => { store.set("afinacv-cv", cv); }, [cv]);
  useEffect(() => { store.set("afinacv-job", job); }, [job]);

  useEffect(() => {
    if (!busy) return;
    setStep(0);
    const id = setInterval(() => setStep((s) => Math.min(s + 1, t.steps.length - 1)), 9000);
    return () => clearInterval(id);
  }, [busy, t.steps.length]);

  async function loadFile(f: File | undefined) {
    if (!f) return;
    setFileMsg({ text: t.cvReading });
    const body = new FormData();
    body.append("file", f);
    try {
      const res = await fetch("/api/extract", { method: "POST", body });
      const data = await res.json();
      if (!res.ok) { setFileMsg({ text: t.errors[data.error] ?? t.errors.unreadable, err: true }); return; }
      setCv(data.text);
      setFileMsg({ text: t.cvLoaded(f.name) });
    } catch {
      setFileMsg({ text: t.errors.network, err: true });
    }
  }

  async function analyze() {
    setError("");
    if (cv.trim().length < 80) return setError(t.errors.cv_too_short);
    if (job.trim().length < 80) return setError(t.errors.job_too_short);
    setBusy(true);
    setResult(null);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cv, job, lang: outLang, uiLang: ui }),
      });
      const data = await res.json();
      if (!res.ok) { setError(t.errors[data.error] ?? t.errors.api_error); return; }
      setResult(data);
      requestAnimationFrame(() => resultsRef.current?.scrollIntoView({
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      }));
    } catch {
      setError(t.errors.network);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <header className="top">
        <div className="wrap">
          <div className="brand"><i aria-hidden>A</i>AfinaCV</div>
          <div className="langs" role="group" aria-label="Idioma / Language">
            <button aria-pressed={ui === "pt"} onClick={() => setUi("pt")}>PT</button>
            <button aria-pressed={ui === "en"} onClick={() => setUi("en")}>EN</button>
          </div>
        </div>
      </header>
      <main className="wrap">
        <section className="hero">
          <h1>{t.tagline}</h1>
          <p>{t.intro}</p>
        </section>

        <div className="inputs">
          <section className="card" aria-labelledby="cv-h">
            <h2 id="cv-h">{t.cvTitle}</h2>
            <div
              className={`drop${over ? " over" : ""}`}
              onDragOver={(e) => { e.preventDefault(); setOver(true); }}
              onDragLeave={() => setOver(false)}
              onDrop={(e) => { e.preventDefault(); setOver(false); loadFile(e.dataTransfer.files[0]); }}
            >
              <p>{t.cvDrop} <button className="linkbtn" onClick={() => fileRef.current?.click()}>{t.cvPick}</button></p>
              <p className="note">{t.cvFormats}</p>
              <input ref={fileRef} type="file" hidden accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                onChange={(e) => { loadFile(e.target.files?.[0]); e.target.value = ""; }} />
            </div>
            <p className={`status${fileMsg?.err ? " err" : ""}`} role="status">{fileMsg?.text}</p>
            <label className="lbl" htmlFor="cv">{t.cvLabel}<span>{cv ? t.chars(cv.length) : ""}</span></label>
            <textarea id="cv" value={cv} onChange={(e) => setCv(e.target.value)} placeholder={t.cvPlaceholder} />
          </section>

          <section className="card" aria-labelledby="job-h">
            <h2 id="job-h">{t.jobTitle}</h2>
            <label className="lbl" htmlFor="job">{t.jobLabel}<span>{job ? t.chars(job.length) : ""}</span></label>
            <textarea id="job" value={job} onChange={(e) => setJob(e.target.value)} placeholder={t.jobPlaceholder} />
            <p className="note">{t.jobNote}</p>
          </section>
        </div>

        <div className="actions">
          <button className="btn" onClick={analyze} disabled={busy}>{busy ? t.analyzing : t.analyze}</button>
          <label>{t.outLang}
            <select value={outLang} onChange={(e) => setOutLang(e.target.value as OutLang)}>
              <option value="auto">{t.outAuto}</option>
              <option value="pt">{t.outPt}</option>
              <option value="en">{t.outEn}</option>
            </select>
          </label>
          <button className="btn ghost" onClick={() => setJob("")} disabled={busy}>{t.clearJob}</button>
        </div>
        <p className="status err" role="alert">{error}</p>
        <p className="privacy">{t.privacy}</p>

        {busy && (
          <div className="progress" aria-live="polite">
            <ul>
              {t.steps.map((s, i) => (
                <li key={s} className={i < step ? "done" : i === step ? "on" : ""}>{s}</li>
              ))}
            </ul>
          </div>
        )}

        <div ref={resultsRef}>
          {result && <Results r={result} t={DICTS[result.lang]} />}
        </div>
      </main>
    </>
  );
}

