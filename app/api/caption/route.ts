import { NextRequest, NextResponse } from "next/server";
import { clean, cleanHandle, MAX_CAPTION, submitCaption } from "@/lib/game";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const b = await req.json();
    const result = await submitCaption(clean(b.playerId, 64), clean(b.name, 40), cleanHandle(b.handle), clean(b.text, MAX_CAPTION));
    return NextResponse.json({ ok: true, caption: result });
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 400 });
  }
}
