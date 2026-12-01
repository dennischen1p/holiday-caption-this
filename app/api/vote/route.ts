import { NextRequest, NextResponse } from "next/server";
import { castVote, clean } from "@/lib/game";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const b = await req.json();
    await castVote(clean(b.playerId, 64), clean(b.captionId, 64));
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 400 });
  }
}
