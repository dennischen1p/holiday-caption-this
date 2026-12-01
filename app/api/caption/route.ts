import { NextRequest, NextResponse } from "next/server";
import { submitCaption } from "@/lib/game";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const b = await req.json();
    await submitCaption(String(b.email ?? ""), String(b.name ?? ""), String(b.imageId ?? ""), String(b.text ?? ""));
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 400 });
  }
}
