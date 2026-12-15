import type { Lang } from "./schema";

// Palavras muito frequentes e quase exclusivas de cada língua.
const PT = ["de", "que", "não", "para", "com", "uma", "os", "as", "no", "na", "dos", "das", "em", "ao", "pelo", "pela", "é", "são", "experiência", "conhecimentos", "requisitos", "funções", "licenciatura", "também"];
const EN = ["the", "and", "of", "to", "with", "for", "is", "are", "you", "we", "our", "will", "your", "experience", "skills", "requirements", "responsibilities", "degree", "team", "ability"];

/** Deteção simples PT/EN por frequência de palavras comuns. Devolve null se o texto for curto ou ambíguo. */
export function detectLanguage(text: string): Lang | null {
  const words = text.toLowerCase().match(/[a-zà-ÿ]+/g) ?? [];
  if (words.length < 20) return null;
  const pt = new Set(PT), en = new Set(EN);
  let p = 0, e = 0;
  for (const w of words) {
    if (pt.has(w)) p++;
    if (en.has(w)) e++;
  }
  // Acentos típicos do português dão um empurrão.
  p += (text.match(/[ãõçáéíóúâêô]/gi) ?? []).length * 0.2;
  if (p === 0 && e === 0) return null;
  if (p > e * 1.2) return "pt";
  if (e > p * 1.2) return "en";
  return null;
}

/** Língua da análise: a da vaga, senão a do CV, senão a escolha da interface. */
export function pickAnalysisLanguage(cv: string, job: string, fallback: Lang): Lang {
  return detectLanguage(job) ?? detectLanguage(cv) ?? fallback;
}
