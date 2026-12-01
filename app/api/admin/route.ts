import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { closeVoting, deleteCaption, getState, markBonuslySent, openVoting, resetAll } from "@/lib/game";

export const dynamic = "force-dynamic";

function authorized(req: NextRequest) {
  const expected = process.env.ADMIN_KEY;
  if (!expected) return false;
  const given = Buffer.from(req.headers.get("x-admin-key") ?? "");
  const want = Buffer.from(expected);
  return given.length === want.length && timingSafeEqual(given, want);
}

const denied = () => NextResponse.json({ ok: false, error: "Wrong organizer key (or ADMIN_KEY is not set in Vercel)." }, { status: 401 });

export async function GET(req: NextRequest) {
  if (!authorized(req)) return denied();
  try {
    return NextResponse.json({ ok: true, state: await getState(null, true) });
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!authorized(req)) return denied();
  try {
    const b = await req.json();
    switch (b.action) {
      case "openVoting": await openVoting(); break;
      case "closeVoting": await closeVoting(); break;
      case "markBonuslySent": await markBonuslySent(); break;
      case "deleteCaption": await deleteCaption(Number(b.captionId)); break;
      case "resetAll": await resetAll(); break;
      default: throw new Error("Unknown action");
    }
    return NextResponse.json({ ok: true, state: await getState(null, true) });
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 400 });
  }
}
