import { NextRequest, NextResponse } from "next/server";
import { castVote } from "@/lib/game";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const b = await req.json();
    await castVote(String(b.email ?? ""), String(b.imageId ?? ""), Number(b.captionId));
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 400 });
  }
}
