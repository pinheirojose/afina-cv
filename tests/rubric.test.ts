import { describe, expect, it } from "vitest";
import { CAP_SCORE, computeScore, requirementScore, WEIGHTS } from "@/lib/analysis/rubric";
import type { ModelAnalysis, Requirement } from "@/lib/analysis/schema";

const req = (type: "must" | "nice", status: Requirement["status"]): Requirement => ({
  text: "x", type, category: "skill", status, evidence: "",
});

function analysis(reqs: Requirement[], s: Partial<Record<"experience" | "responsibilities" | "domain" | "keywords", number>> = {}): ModelAnalysis {
  const aspect = (score = 80) => ({ score, reason: "" });
  return {
    job_title: "", company: "", requirements: reqs,
    experience: { ...aspect(s.experience), years_required: "", years_in_cv: "" },
    responsibilities: aspect(s.responsibilities),
    domain: aspect(s.domain),
    keywords: { ...aspect(s.keywords), present: [], missing: [] },
    strengths: [], gaps: [], suggestions: [], verdict: "",
  };
}

describe("rubric", () => {
  it("weights add up to 100", () => {
    expect(Object.values(WEIGHTS).reduce((a, b) => a + b, 0)).toBe(100);
  });

  it("counts partial as half", () => {
    expect(requirementScore([req("must", "met"), req("must", "partial"), req("must", "missing"), req("must", "met")], "must")).toBe(63);
  });

  it("returns null when there are no requirements of a type", () => {
    expect(requirementScore([req("must", "met")], "nice")).toBeNull();
  });

  it("computes the weighted total", () => {
    // must 100, nice 0, rest 80 → (45*100 + 10*0 + 45*80)/100 = 81
    const r = computeScore(analysis([req("must", "met"), req("nice", "missing")]), "pt");
    expect(r.total).toBe(81);
    expect(r.capped).toBe(false);
  });

  it("renormalises weights when a criterion is missing", () => {
    // sem nice: (45*100 + 45*80)/90 = 90
    expect(computeScore(analysis([req("must", "met")]), "pt").total).toBe(90);
  });

  it("caps at 55 when fewer than half of the must-haves are met", () => {
    const reqs = [req("must", "met"), req("must", "missing"), req("must", "missing"), req("nice", "met")];
    const r = computeScore(analysis(reqs, { experience: 100, responsibilities: 100, domain: 100, keywords: 100 }), "en");
    expect(r.capped).toBe(true);
    expect(r.total).toBe(CAP_SCORE);
  });

  it("does not cap at exactly 50% of must-haves", () => {
    const reqs = [req("must", "met"), req("must", "missing")];
    expect(computeScore(analysis(reqs, { experience: 100, responsibilities: 100, domain: 100, keywords: 100 }), "en").capped).toBe(false);
  });

  it("does not flag a cap when the score is already below 55", () => {
    const r = computeScore(analysis([req("must", "missing")], { experience: 10, responsibilities: 10, domain: 10, keywords: 10 }), "pt");
    expect(r.capped).toBe(false);
    expect(r.total).toBeLessThan(CAP_SCORE);
  });

  it("clamps out-of-range model scores", () => {
    const r = computeScore(analysis([req("must", "met")], { experience: 140, responsibilities: -5 }), "pt");
    expect(r.breakdown.find((b) => b.key === "experience")?.score).toBe(100);
    expect(r.breakdown.find((b) => b.key === "responsibilities")?.score).toBe(0);
  });
});
