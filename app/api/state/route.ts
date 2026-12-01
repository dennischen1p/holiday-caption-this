import { NextRequest, NextResponse } from "next/server";
import { getPublicState } from "@/lib/game";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const playerId = req.nextUrl.searchParams.get("playerId");
  return NextResponse.json(await getPublicState(playerId));
}
