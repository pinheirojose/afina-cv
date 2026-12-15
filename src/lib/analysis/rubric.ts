import type { AnalysisResult, BreakdownItem, CriterionKey, Lang, ModelAnalysis, Requirement } from "./schema";

/** Rubrica validada no protótipo. Os pesos somam 100. */
export const WEIGHTS: Record<CriterionKey, number> = {
  must: 45,
  nice: 10,
  experience: 15,
  responsibilities: 15,
  domain: 5,
  keywords: 10,
};

/** Se o CV cumprir menos de 50% dos obrigatórios, a pontuação fica limitada a este valor. */
export const CAP_SCORE = 55;
export const CAP_THRESHOLD = 50;

const CREDIT = { met: 1, partial: 0.5, missing: 0 } as const;

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

/** Percentagem (0-100) de requisitos de um tipo cumpridos; parcial conta metade. */
export function requirementScore(reqs: Requirement[], type: "must" | "nice"): number | null {
  const list = reqs.filter((r) => r.type === type);
  if (list.length === 0) return null;
  const sum = list.reduce((s, r) => s + CREDIT[r.status], 0);
  return clamp((100 * sum) / list.length);
}

export function countByStatus(reqs: Requirement[], type: "must" | "nice") {
  const list = reqs.filter((r) => r.type === type);
  return {
    total: list.length,
    met: list.filter((r) => r.status === "met").length,
    partial: list.filter((r) => r.status === "partial").length,
    missing: list.filter((r) => r.status === "missing").length,
  };
}

/**
 * Calcula a pontuação final a partir da análise do modelo.
 * Critérios sem dados (ex.: vaga sem nice-to-haves) saem do cálculo e os pesos restantes são renormalizados.
 */
export function computeScore(a: ModelAnalysis, lang: Lang): AnalysisResult {
  const scores: Record<CriterionKey, number | null> = {
    must: requirementScore(a.requirements, "must"),
    nice: requirementScore(a.requirements, "nice"),
    experience: clamp(a.experience.score),
    responsibilities: clamp(a.responsibilities.score),
    domain: clamp(a.domain.score),
    keywords: clamp(a.keywords.score),
  };

  const keys = Object.keys(WEIGHTS) as CriterionKey[];
  const used = keys.filter((k) => scores[k] !== null);
  const totalWeight = used.reduce((s, k) => s + WEIGHTS[k], 0) || 1;
  let total = clamp(used.reduce((s, k) => s + WEIGHTS[k] * (scores[k] as number), 0) / totalWeight);

  const must = scores.must;
  const capped = must !== null && must < CAP_THRESHOLD && total > CAP_SCORE;
  if (capped) total = CAP_SCORE;

  const reasons: Record<CriterionKey, string> = {
    must: "",
    nice: "",
    experience: a.experience.reason,
    responsibilities: a.responsibilities.reason,
    domain: a.domain.reason,
    keywords: a.keywords.reason,
  };

  const breakdown: BreakdownItem[] = keys.map((key) => ({
    key,
    weight: WEIGHTS[key],
    score: scores[key],
    detail: reasons[key],
  }));

  return { lang, total, capped, breakdown, analysis: a };
}
