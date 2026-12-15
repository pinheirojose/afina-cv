import { z } from "zod";

/** O que o modelo devolve. A pontuação final é calculada no código (rubric.ts). */
export const RequirementSchema = z.object({
  text: z.string().describe("O requisito, curto e claro"),
  type: z.enum(["must", "nice"]),
  category: z.enum(["skill", "experience", "education", "language", "certification", "other"]),
  status: z.enum(["met", "partial", "missing"]),
  evidence: z.string().describe("Evidência no CV, citada ou parafraseada em menos de 20 palavras; vazio se não existir"),
});

const ScoredAspect = z.object({
  score: z.number().int().describe("0 a 100"),
  reason: z.string(),
});

export const ModelAnalysisSchema = z.object({
  job_title: z.string(),
  company: z.string(),
  requirements: z.array(RequirementSchema),
  experience: ScoredAspect.extend({
    years_required: z.string().describe("Anos/senioridade pedidos pela vaga, ou vazio"),
    years_in_cv: z.string().describe("Anos/senioridade relevantes no CV"),
  }),
  responsibilities: ScoredAspect,
  domain: ScoredAspect,
  keywords: ScoredAspect.extend({
    present: z.array(z.string()),
    missing: z.array(z.string()),
  }),
  strengths: z.array(z.string()),
  gaps: z.array(z.string()),
  suggestions: z.array(
    z.object({
      scope: z.enum(["job", "general"]).describe("job = específica para esta vaga; general = melhora o CV em qualquer candidatura"),
      priority: z.enum(["high", "medium", "low"]),
      title: z.string(),
      why: z.string(),
      example: z.string().describe("Exemplo de linha reescrita, só com factos do CV; vazio se não se aplicar"),
    }),
  ),
  verdict: z.string().describe("Uma frase curta"),
});

export type Requirement = z.infer<typeof RequirementSchema>;
export type ModelAnalysis = z.infer<typeof ModelAnalysisSchema>;

export type Lang = "pt" | "en";

export interface BreakdownItem {
  key: CriterionKey;
  weight: number;
  /** 0-100, ou null quando a vaga não tem requisitos deste tipo */
  score: number | null;
  detail: string;
}

export type CriterionKey = "must" | "nice" | "experience" | "responsibilities" | "domain" | "keywords";

export interface AnalysisResult {
  lang: Lang;
  total: number;
  capped: boolean;
  breakdown: BreakdownItem[];
  analysis: ModelAnalysis;
}
