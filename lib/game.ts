import { createHash, randomUUID } from "crypto";
import { kv, storageMode } from "./store";
import { findImage, HolidayImage, IMAGES } from "./images";

export const PRIZE = 15;
export const MAX_CAPTION = 140;

export type Phase = "submitting" | "voting" | "closed";

export type Round = {
  id: string;
  number: number;
  image: HolidayImage;
  phase: Phase;
  startedAt: number;
  closedAt?: number;
  winner?: { id: string; name: string; handle?: string; text: string; votes: number; bonuslySent?: boolean; bonuslyError?: string };
};

type Caption = { id: string; ownerId: string; name: string; handle?: string; text: string; ts: number };

export type LeaderRow = { name: string; handle?: string; wins: number; bonusly: number; votes: number; captions: number };

const K = {
  round: "hct:round",
  roundCount: "hct:roundCount",
  history: "hct:history",
  leaderboard: "hct:leaderboard",
  captions: (rid: string) => `hct:r:${rid}:captions`,
  votes: (rid: string) => `hct:r:${rid}:votes`,
};

const parse = <T>(s: string | null | undefined): T | null => {
  if (s == null) return null;
  try {
    return JSON.parse(s) as T;
  } catch {
    return null;
  }
};

export const clean = (s: unknown, max: number) =>
  String(s ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);

export const cleanHandle = (s: unknown) => clean(s, 40).replace(/^@+/, "").replace(/[^\w.\-]/g, "");

const captionIdFor = (playerId: string, roundId: string) =>
  createHash("sha256").update(`${playerId}:${roundId}`).digest("hex").slice(0, 16);

const nameKey = (name: string) => name.toLowerCase();

export async function getRound(): Promise<Round | null> {
  return parse<Round>(await kv.get(K.round));
}

async function saveRound(r: Round) {
  await kv.set(K.round, JSON.stringify(r));
}

async function getCaptions(rid: string): Promise<Caption[]> {
  const all = await kv.hgetall(K.captions(rid));
  return Object.values(all)
    .map((v) => parse<Caption>(v))
    .filter((c): c is Caption => !!c)
    .sort((a, b) => a.ts - b.ts);
}

async function getVotes(rid: string): Promise<Record<string, string>> {
  return kv.hgetall(K.votes(rid));
}

function tally(captions: Caption[], votes: Record<string, string>) {
  const counts: Record<string, number> = {};
  for (const c of captions) counts[c.id] = 0;
  for (const cid of Object.values(votes)) if (cid in counts) counts[cid]++;
  return counts;
}

// Stable pseudo-shuffle so voters don't just pick the first caption.
const shuffleKey = (rid: string, cid: string) => createHash("md5").update(rid + cid).digest("hex");

export async function getLeaderboard(): Promise<LeaderRow[]> {
  const all = await kv.hgetall(K.leaderboard);
  return Object.values(all)
    .map((v) => parse<LeaderRow>(v))
    .filter((r): r is LeaderRow => !!r)
    .sort((a, b) => b.wins - a.wins || b.votes - a.votes || a.name.localeCompare(b.name));
}

export async function getHistory(): Promise<Round[]> {
  return parse<Round[]>(await kv.get(K.history)) ?? [];
}

export async function getPublicState(playerId: string | null, admin = false) {
  const round = await getRound();
  const [leaderboard, history] = await Promise.all([getLeaderboard(), getHistory()]);
  if (!round) return { storage: storageMode, prize: PRIZE, round: null, leaderboard, history };

  const captions = await getCaptions(round.id);
  const votes = await getVotes(round.id);
  const counts = tally(captions, votes);
  const myCaptionId = playerId ? captionIdFor(playerId, round.id) : null;
  const myCaption = captions.find((c) => c.id === myCaptionId) ?? null;
  const myVote = playerId ? votes[playerId] ?? null : null;

  let list: { id: string; text: string; mine: boolean; name?: string; votes?: number; winner?: boolean }[] = [];
  if (round.phase === "voting" || admin) {
    list = captions
      .map((c) => ({
        id: c.id,
        text: c.text,
        mine: c.id === myCaptionId,
        ...(admin ? { name: c.name, votes: counts[c.id] } : {}),
      }))
      .sort((a, b) => shuffleKey(round.id, a.id).localeCompare(shuffleKey(round.id, b.id)));
  }
  if (round.phase === "closed") {
    list = captions
      .map((c) => ({
        id: c.id,
        text: c.text,
        mine: c.id === myCaptionId,
        name: c.name,
        votes: counts[c.id],
        winner: round.winner?.id === c.id,
      }))
      .sort((a, b) => (b.votes ?? 0) - (a.votes ?? 0));
  }

  return {
    storage: storageMode,
    prize: PRIZE,
    round: { ...round, captionCount: captions.length, voteCount: Object.keys(votes).length },
    myCaption: myCaption ? { id: myCaption.id, text: myCaption.text } : null,
    myVote,
    captions: list,
    leaderboard,
    history,
  };
}

export async function submitCaption(playerId: string, name: string, handle: string, text: string) {
  const round = await getRound();
  if (!round) throw new Error("No round is running yet.");
  if (round.phase !== "submitting") throw new Error("Caption submissions are closed for this round.");
  if (!playerId || !name) throw new Error("Please enter your name first.");
  if (!text) throw new Error("Caption can't be empty.");
  const id = captionIdFor(playerId, round.id);
  const existing = parse<Caption>(await kv.hget(K.captions(round.id), id));
  const caption: Caption = { id, ownerId: playerId, name, handle: handle || undefined, text, ts: existing?.ts ?? Date.now() };
  await kv.hset(K.captions(round.id), id, JSON.stringify(caption));
  return { id, text };
}

export async function castVote(playerId: string, captionId: string) {
  const round = await getRound();
  if (!round) throw new Error("No round is running yet.");
  if (round.phase !== "voting") throw new Error("Voting isn't open right now.");
  if (!playerId) throw new Error("Missing player id.");
  const target = await kv.hget(K.captions(round.id), captionId);
  if (!target) throw new Error("That caption doesn't exist.");
  if (captionId === captionIdFor(playerId, round.id)) throw new Error("Nice try! You can't vote for your own caption.");
  await kv.hset(K.votes(round.id), playerId, captionId);
}

// ---------- Admin ----------

export async function newRound(imageId?: string, customUrl?: string) {
  const current = await getRound();
  if (current && current.phase !== "closed") throw new Error("Close the current round before starting a new one.");
  let image: HolidayImage | undefined;
  if (customUrl) {
    if (!/^https:\/\//.test(customUrl)) throw new Error("Custom image URL must start with https://");
    image = { id: "custom", url: customUrl, alt: "Custom holiday image", credit: "Custom image", creditUrl: customUrl, sourceUrl: customUrl };
  } else if (imageId && imageId !== "random") {
    image = findImage(imageId);
  } else {
    const used = new Set((await getHistory()).map((r) => r.image.id));
    const fresh = IMAGES.filter((i) => !used.has(i.id));
    const pool = fresh.length ? fresh : IMAGES;
    image = pool[Math.floor(Math.random() * pool.length)];
  }
  if (!image) throw new Error("Unknown image.");
  const number = Number((await kv.get(K.roundCount)) ?? 0) + 1;
  await kv.set(K.roundCount, String(number));
  const round: Round = { id: randomUUID(), number, image, phase: "submitting", startedAt: Date.now() };
  await saveRound(round);
  return round;
}

export async function startVoting() {
  const round = await getRound();
  if (!round || round.phase !== "submitting") throw new Error("No round is accepting captions.");
  const captions = await getCaptions(round.id);
  if (captions.length < 2) throw new Error("Need at least 2 captions before voting.");
  round.phase = "voting";
  await saveRound(round);
}

export async function deleteCaption(captionId: string) {
  const round = await getRound();
  if (!round || round.phase === "closed") throw new Error("No active round.");
  await kv.hdel(K.captions(round.id), captionId);
  // Remove votes pointing at the deleted caption
  const votes = await getVotes(round.id);
  for (const [voter, cid] of Object.entries(votes)) if (cid === captionId) await kv.hdel(K.votes(round.id), voter);
}

async function sendBonusly(handle: string, text: string, number: number) {
  const token = process.env.BONUSLY_API_TOKEN;
  if (!token) return { sent: false };
  const tag = process.env.BONUSLY_HASHTAG || "#holidayfun";
  const reason = `+${PRIZE} @${handle} for winning Holiday Caption This round #${number} with "${text}" ${tag}`;
  const res = await fetch("https://bonus.ly/api/v1/bonuses", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ reason }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body?.success === false) return { sent: false, error: body?.message || `Bonusly error ${res.status}` };
  return { sent: true };
}

export async function closeRound() {
  const round = await getRound();
  if (!round || round.phase !== "voting") throw new Error("No round is in voting.");
  const captions = await getCaptions(round.id);
  const votes = await getVotes(round.id);
  const counts = tally(captions, votes);

  // Winner: most votes; tie goes to the earliest submission (captions are sorted by ts).
  let best: Caption | null = null;
  for (const c of captions) if (!best || counts[c.id] > counts[best.id]) best = c;

  // Update leaderboard for every participant
  for (const c of captions) {
    const key = nameKey(c.name);
    const row = parse<LeaderRow>(await kv.hget(K.leaderboard, key)) ?? { name: c.name, wins: 0, bonusly: 0, votes: 0, captions: 0 };
    row.name = c.name;
    if (c.handle) row.handle = c.handle;
    row.captions += 1;
    row.votes += counts[c.id];
    if (best && c.id === best.id) {
      row.wins += 1;
      row.bonusly += PRIZE;
    }
    await kv.hset(K.leaderboard, key, JSON.stringify(row));
  }

  round.phase = "closed";
  round.closedAt = Date.now();
  if (best) {
    round.winner = { id: best.id, name: best.name, handle: best.handle, text: best.text, votes: counts[best.id] };
    if (best.handle) {
      try {
        const r = await sendBonusly(best.handle, best.text, round.number);
        round.winner.bonuslySent = r.sent;
        if (r.error) round.winner.bonuslyError = r.error;
      } catch (e) {
        round.winner.bonuslyError = (e as Error).message;
      }
    }
  }
  await saveRound(round);
  const history = await getHistory();
  history.unshift(round);
  await kv.set(K.history, JSON.stringify(history.slice(0, 25)));
  return round;
}

export async function markBonuslySent() {
  const round = await getRound();
  if (!round?.winner) throw new Error("No winner to mark.");
  round.winner.bonuslySent = true;
  delete round.winner.bonuslyError;
  await saveRound(round);
  const history = await getHistory();
  if (history[0]?.id === round.id) {
    history[0] = round;
    await kv.set(K.history, JSON.stringify(history));
  }
}

export async function resetAll() {
  const round = await getRound();
  if (round) {
    await kv.del(K.captions(round.id));
    await kv.del(K.votes(round.id));
  }
  await Promise.all([kv.del(K.round), kv.del(K.roundCount), kv.del(K.history), kv.del(K.leaderboard)]);
}
