import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { buildUserPrompt, SYSTEM_PROMPT } from "./prompt";
import { computeScore } from "./rubric";
import { ModelAnalysisSchema, type AnalysisResult, type Lang } from "./schema";

export const DEFAULT_MODEL = "claude-opus-5-5";

export class AnalysisError extends Error {
  constructor(public code: "no_key" | "refused" | "invalid_output" | "rate_limited" | "api_error", message: string) {
    super(message);
  }
}

let client: Anthropic | null = null;
function getClient() {
  if (!process.env.ANTHROPIC_API_KEY) throw new AnalysisError("no_key", "ANTHROPIC_API_KEY não está definida.");
  return (client ??= new Anthropic());
}

/** Compara o CV com a vaga e devolve a análise com a pontuação calculada pela rubrica. */
export async function analyzeMatch(cv: string, job: string, lang: Lang): Promise<AnalysisResult> {
  const anthropic = getClient();
  let response;
  try {
    response = await anthropic.beta.messages.parse({
      model: process.env.AFINACV_MODEL || DEFAULT_MODEL,
      max_tokens: 16000,
      thinking: { type: "adaptive" },
      output_config: { effort: "medium", format: betaZodOutputFormat(ModelAnalysisSchema) },
      // Se o modelo recusar por um falso positivo dos filtros de segurança, a API tenta outro modelo.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: [{ type: "text", text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: buildUserPrompt(cv, job, lang) }],
    });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) throw new AnalysisError("rate_limited", "Demasiados pedidos.");
    if (e instanceof Anthropic.APIError) throw new AnalysisError("api_error", e.message);
    throw e;
  }

  if (response.stop_reason === "refusal") throw new AnalysisError("refused", "O modelo recusou analisar este conteúdo.");
  if (response.stop_reason === "max_tokens" || !response.parsed_output) {
    throw new AnalysisError("invalid_output", "A resposta do modelo veio incompleta.");
  }
  return computeScore(response.parsed_output, lang);
}
