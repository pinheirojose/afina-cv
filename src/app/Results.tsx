"use client";

import { useState } from "react";
import { countByStatus, WEIGHTS } from "@/lib/analysis/rubric";
import type { AnalysisResult, ModelAnalysis } from "@/lib/analysis/schema";
import type { Dict } from "@/lib/i18n";

const ORDER_TYPE = { must: 0, nice: 1 } as const;
const ORDER_STATUS = { missing: 0, partial: 1, met: 2 } as const;
const ORDER_PRIO = { high: 0, medium: 1, low: 2 } as const;

function scoreColor(s: number) {
  return s >= 65 ? "var(--ok)" : s >= 50 ? "var(--mid)" : "var(--bad)";
}

function Ring({ value, label }: { value: number; label: string }) {
  const r = 70, c = 2 * Math.PI * r;
  return (
    <div className="ring" role="img" aria-label={`${label}: ${value}/100`}>
      <svg viewBox="0 0 160 160" aria-hidden>
        <circle cx="80" cy="80" r={r} fill="none" stroke="var(--soft)" strokeWidth="14" />
        <circle cx="80" cy="80" r={r} fill="none" stroke={scoreColor(value)} strokeWidth="14" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} />
      </svg>
      <b aria-hidden><span>{value}<small>/100</small></span></b>
    </div>
  );
}

function Tip({ s, t }: { s: ModelAnalysis["suggestions"][number]; t: Dict }) {
  const [copied, setCopied] = useState(false);
  return (
    <article className={`tip ${s.priority}`}>
      <header><h4>{s.title}</h4><span>{t.priority[s.priority]}</span></header>
      <p>{s.why}</p>
      {s.example && (
        <div className="example">
          <q>{s.example}</q>
          <button onClick={() => navigator.clipboard?.writeText(s.example).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); })}>
            {copied ? t.copied : t.copy}
          </button>
        </div>
      )}
    </article>
  );
}

export default function Results({ r, t }: { r: AnalysisResult; t: Dict }) {
  const a = r.analysis;
  const reqs = a.requirements.slice().sort((x, y) => ORDER_TYPE[x.type] - ORDER_TYPE[y.type] || ORDER_STATUS[x.status] - ORDER_STATUS[y.status]);
  const counts = { must: countByStatus(a.requirements, "must"), nice: countByStatus(a.requirements, "nice") };
  const tips = a.suggestions.slice().sort((x, y) => ORDER_PRIO[x.priority] - ORDER_PRIO[y.priority]);
  const jobTips = tips.filter((s) => s.scope === "job");
  const genTips = tips.filter((s) => s.scope === "general");
  const jobName = [a.job_title, a.company].filter(Boolean).join(" · ");

  return (
    <div className="results" lang={r.lang === "pt" ? "pt-PT" : "en"}>
      <div className="summary">
        <section className="card scorecard" aria-label={t.overall}>
          <Ring value={r.total} label={t.overall} />
          <div className="band" style={{ color: scoreColor(r.total) }}>{t.band(r.total)}</div>
          <p className="verdict">{a.verdict}</p>
        </section>
        <section className="card">
          <h2>{t.breakdown}</h2>
          {jobName && <p className="jobname">{jobName}</p>}
          <div className="bars">
            {r.breakdown.map((b) => {
              const detail = b.key === "must" || b.key === "nice"
                ? (counts[b.key].total ? t.reqCount(counts[b.key]) : "")
                : b.detail;
              return (
                <div className="bar" key={b.key}>
                  <div className="name">{t.criteria[b.key]}<small>{t.weight(b.weight)}</small></div>
                  <em>{b.score ?? t.na}</em>
                  <div className="track" aria-hidden><i style={{ width: `${b.score ?? 0}%` }} /></div>
                  {detail && <p className="why">{detail}</p>}
                </div>
              );
            })}
          </div>
          {r.capped && <p className="capnote">{t.capped}</p>}
        </section>
      </div>

      <section className="card">
        <h2>{t.suggestions}</h2>
        <div className="tips">
          {jobTips.length > 0 && <h3>{t.forJob}</h3>}
          {jobTips.map((s, i) => <Tip key={`j${i}`} s={s} t={t} />)}
          {genTips.length > 0 && <h3>{t.general}</h3>}
          {genTips.map((s, i) => <Tip key={`g${i}`} s={s} t={t} />)}
        </div>
      </section>

      <section className="card">
        <h2>{t.reqs}</h2>
        <table>
          <thead><tr><th>{t.reqCol}</th><th>{t.typeCol}</th><th>{t.statusCol}</th><th>{t.evidenceCol}</th></tr></thead>
          <tbody>
            {reqs.map((q, i) => (
              <tr key={i}>
                <td>{q.text}</td>
                <td><span className="tag type">{q.type === "must" ? t.must : t.nice}</span></td>
                <td><span className={`tag ${q.status}`}>{t[q.status]}</span></td>
                <td className="evidence">{q.evidence}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <div className="two">
        <section className="card"><h2>{t.strengths}</h2><ul className="plain">{a.strengths.map((s, i) => <li key={i}>{s}</li>)}</ul></section>
        <section className="card"><h2>{t.gaps}</h2><ul className="plain">{a.gaps.map((s, i) => <li key={i}>{s}</li>)}</ul></section>
      </div>

      <section className="card">
        <h2>{t.keywords}</h2>
        <div className="kwgroup">
          <h3>{t.kwMissing}</h3>
          {a.keywords.missing.length
            ? <div className="chips missing">{a.keywords.missing.map((k) => <span key={k}>{k}</span>)}</div>
            : <p className="note">{t.kwNone}</p>}
        </div>
        {a.keywords.present.length > 0 && (
          <div className="kwgroup">
            <h3>{t.kwPresent}</h3>
            <div className="chips present">{a.keywords.present.map((k) => <span key={k}>{k}</span>)}</div>
          </div>
        )}
      </section>

      <details className="how card">
        <summary>{t.how}</summary>
        <p>{t.howText}</p>
        <ul>{(Object.keys(WEIGHTS) as (keyof typeof WEIGHTS)[]).map((k) => <li key={k}>{t.criteria[k]}: {WEIGHTS[k]}%</li>)}</ul>
      </details>
    </div>
  );
}
