import { NextRequest, NextResponse } from "next/server";
import { getState } from "@/lib/game";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    return NextResponse.json(await getState(req.nextUrl.searchParams.get("email")));
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
