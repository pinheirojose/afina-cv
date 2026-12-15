import { describe, expect, it } from "vitest";
import { detectKind, extractText, ExtractError, normalizeText } from "@/lib/extract";

const enc = (s: string) => new TextEncoder().encode(s);

describe("extract", () => {
  it("detects PDF by magic bytes", () => expect(detectKind("cv.bin", "", enc("%PDF-1.7"))).toBe("pdf"));
  it("detects DOCX", () => expect(detectKind("cv.docx", "", new Uint8Array([0x50, 0x4b, 3, 4]))).toBe("docx"));
  it("rejects unknown formats", () => expect(detectKind("cv.png", "image/png", new Uint8Array([0x89, 0x50]))).toBeNull());

  it("normalises whitespace", () => {
    expect(normalizeText("  a\t\tb \r\n\r\n\r\n\r\nc  ")).toBe("a b\n\nc");
  });

  it("reads plain text", async () => {
    const text = "José Silva\nGestor de projeto com 8 anos de experiência em consultoria e operações.";
    expect((await extractText("cv.txt", "text/plain", enc(text))).text).toBe(text);
  });

  it("refuses near-empty files", async () => {
    await expect(extractText("cv.txt", "text/plain", enc("oi"))).rejects.toBeInstanceOf(ExtractError);
  });
});
