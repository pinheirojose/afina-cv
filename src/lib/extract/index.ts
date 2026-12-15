/** Extração de texto de CVs em PDF, DOCX ou texto simples. Corre no servidor. */

export const MAX_FILE_BYTES = 10 * 1024 * 1024;

export class ExtractError extends Error {
  constructor(public code: "too_large" | "unsupported" | "empty" | "unreadable", message: string) {
    super(message);
  }
}

type Kind = "pdf" | "docx" | "text";

export function detectKind(name: string, mime: string, head: Uint8Array): Kind | null {
  const n = name.toLowerCase();
  // %PDF
  if (head[0] === 0x25 && head[1] === 0x50 && head[2] === 0x44 && head[3] === 0x46) return "pdf";
  // ZIP (PK..) com extensão .docx
  if (head[0] === 0x50 && head[1] === 0x4b && (n.endsWith(".docx") || mime.includes("wordprocessingml"))) return "docx";
  if (n.endsWith(".txt") || n.endsWith(".md") || mime.startsWith("text/")) return "text";
  return null;
}

/** Junta espaços, tira linhas vazias repetidas. */
export function normalizeText(t: string): string {
  return t
    .replace(/\r\n?/g, "\n")
    .replace(/[\t  ]+/g, " ")
    .split("\n")
    .map((l) => l.trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function pdfToText(buf: Uint8Array): Promise<string> {
  const { extractText, getDocumentProxy } = await import("unpdf");
  const pdf = await getDocumentProxy(buf);
  const { text } = await extractText(pdf, { mergePages: true });
  return text;
}

async function docxToText(buf: Uint8Array): Promise<string> {
  const mammoth = await import("mammoth");
  const { value } = await mammoth.extractRawText({ buffer: Buffer.from(buf) });
  return value;
}

export async function extractText(name: string, mime: string, buf: Uint8Array): Promise<{ text: string; kind: Kind }> {
  if (buf.byteLength > MAX_FILE_BYTES) throw new ExtractError("too_large", "O ficheiro tem mais de 10 MB.");
  const kind = detectKind(name, mime, buf.subarray(0, 8));
  if (!kind) throw new ExtractError("unsupported", "Formato não suportado. Usa PDF, DOCX ou TXT.");
  let raw: string;
  try {
    raw = kind === "pdf" ? await pdfToText(buf) : kind === "docx" ? await docxToText(buf) : new TextDecoder().decode(buf);
  } catch {
    throw new ExtractError("unreadable", "Não foi possível ler o ficheiro.");
  }
  const text = normalizeText(raw);
  if (text.length < 50) {
    throw new ExtractError("empty", "Quase não há texto no ficheiro. Se for um PDF digitalizado (imagem), cola o texto do CV.");
  }
  return { text, kind };
}
