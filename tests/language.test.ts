import { describe, expect, it } from "vitest";
import { detectLanguage, pickAnalysisLanguage } from "@/lib/analysis/language";

const PT = "Procuramos um gestor de projeto com experiência em consultoria e conhecimentos de Excel. Os candidatos devem ter licenciatura na área de gestão e são valorizados conhecimentos de SQL. As funções incluem a coordenação da equipa e o acompanhamento dos clientes.";
const EN = "We are looking for a project manager with experience in consulting and strong skills in Excel. You will work with our team and the candidates are expected to have a degree in management. The responsibilities include coordinating the team and supporting our clients.";

describe("language detection", () => {
  it("detects Portuguese", () => expect(detectLanguage(PT)).toBe("pt"));
  it("detects English", () => expect(detectLanguage(EN)).toBe("en"));
  it("returns null for short text", () => expect(detectLanguage("Excel SQL Python")).toBeNull());
  it("prefers the job language over the CV", () => expect(pickAnalysisLanguage(PT, EN, "pt")).toBe("en"));
  it("falls back to the UI language", () => expect(pickAnalysisLanguage("a b c", "x y z", "en")).toBe("en"));
});
