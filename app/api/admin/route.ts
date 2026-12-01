import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { closeRound, deleteCaption, getPublicState, markBonuslySent, newRound, resetAll, startVoting } from "@/lib/game";

export const dynamic = "force-dynamic";

function authorized(req: NextRequest) {
  const expected = process.env.ADMIN_PASSWORD;
  const given = req.headers.get("x-admin-key") ?? "";
  if (!expected) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(given);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function GET(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json({ ok: false, error: "Wrong admin password (or ADMIN_PASSWORD not set)." }, { status: 401 });
  return NextResponse.json({ ok: true, state: await getPublicState(null, true) });
}

export async function POST(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json({ ok: false, error: "Wrong admin password (or ADMIN_PASSWORD not set)." }, { status: 401 });
  try {
    const b = await req.json();
    switch (b.action) {
      case "newRound":
        await newRound(b.imageId, b.customUrl?.trim() || undefined);
        break;
      case "startVoting":
        await startVoting();
        break;
      case "closeRound":
        await closeRound();
        break;
      case "deleteCaption":
        await deleteCaption(String(b.captionId));
        break;
      case "markBonuslySent":
        await markBonuslySent();
        break;
      case "resetAll":
        await resetAll();
        break;
      default:
        throw new Error("Unknown action");
    }
    return NextResponse.json({ ok: true, state: await getPublicState(null, true) });
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 400 });
  }
}
