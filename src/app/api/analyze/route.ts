import { NextResponse } from "next/server";
import { z } from "zod";
import { AnalysisError, analyzeMatch } from "@/lib/analysis/analyze";
import { pickAnalysisLanguage } from "@/lib/analysis/language";

export const runtime = "nodejs";
export const maxDuration = 300;

const Body = z.object({
  cv: z.string().trim().min(80).max(60000),
  job: z.string().trim().min(80).max(60000),
  lang: z.enum(["pt", "en", "auto"]).default("auto"),
  uiLang: z.enum(["pt", "en"]).default("pt"),
});

const STATUS: Record<AnalysisError["code"], number> = {
  no_key: 503,
  refused: 422,
  invalid_output: 502,
  rate_limited: 429,
  api_error: 502,
};

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0];
    return NextResponse.json({ error: field === "job" ? "job_too_short" : field === "cv" ? "cv_too_short" : "bad_request" }, { status: 400 });
  }
  const { cv, job, lang, uiLang } = parsed.data;
  const outLang = lang === "auto" ? pickAnalysisLanguage(cv, job, uiLang) : lang;
  try {
    return NextResponse.json(await analyzeMatch(cv, job, outLang));
  } catch (e) {
    if (e instanceof AnalysisError) {
      console.error("analysis failed:", e.code, e.message);
      return NextResponse.json({ error: e.code }, { status: STATUS[e.code] });
    }
    console.error(e);
    return NextResponse.json({ error: "api_error" }, { status: 500 });
  }
}
