import { NextResponse } from "next/server";
import { ExtractError, extractText } from "@/lib/extract";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "no_file" }, { status: 400 });
  try {
    const buf = new Uint8Array(await file.arrayBuffer());
    const { text, kind } = await extractText(file.name, file.type, buf);
    return NextResponse.json({ text, kind });
  } catch (e) {
    if (e instanceof ExtractError) return NextResponse.json({ error: e.code, message: e.message }, { status: 422 });
    console.error(e);
    return NextResponse.json({ error: "unreadable" }, { status: 500 });
  }
}
