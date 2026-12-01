import { createHash } from "crypto";
import { ensureSchema, q } from "./db";
import { IMAGES } from "./images";

export const PRIZE = 15;
export const MAX_CAPTION = 140;
export const EMAIL_DOMAIN = "@agilebits.com";

export type Phase = "submitting" | "voting" | "closed";

// There is a single game (row id = 1). It is created automatically and opens for captions right away.
const GAME_ID = 1;

type RoundRow = {
  id: number;
  phase: Phase;
  winner_caption_id: number | null;
  bonusly_sent: boolean;
};

type CaptionRow = { id: number; image_id: string; email: string; name: string; text: string; created_at: string; votes: number };

export const clean = (s: unknown, max: number) =>
  String(s ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);

export function normalizeEmail(s: unknown): string {
  return clean(s, 120).toLowerCase();
}

export function isWorkEmail(email: string): boolean {
  return /^[^\s@]+@agilebits\.com$/.test(email);
}

async function currentRound(): Promise<RoundRow> {
  await ensureSchema();
  const select = () => q<RoundRow>`
    SELECT id, phase, winner_caption_id, bonusly_sent FROM rounds WHERE id = ${GAME_ID}`;
  let rows = await select();
  if (!rows[0]) {
    // Create the game row (or return the existing one) in a single statement
    rows = await q<RoundRow>`
      INSERT INTO rounds (id, number, phase, images)
      VALUES (${GAME_ID}, 1, 'submitting', ${JSON.stringify(IMAGES)}::jsonb)
      ON CONFLICT (id) DO UPDATE SET number = rounds.number
      RETURNING id, phase, winner_caption_id, bonusly_sent`;
  }
  if (!rows[0]) throw new Error("Could not create the game in the database. Check that DATABASE_URL points to your Neon database.");
  return rows[0];
}

async function roundCaptions(roundId: number): Promise<CaptionRow[]> {
  return q<CaptionRow>`
    SELECT c.id, c.image_id, c.email, c.name, c.text, c.created_at,
           (SELECT COUNT(*) FROM votes v WHERE v.caption_id = c.id)::int AS votes
    FROM captions c
    WHERE c.round_id = ${roundId}
    ORDER BY c.created_at ASC, c.id ASC`;
}

// Players ranked by total votes their captions have received in this game.
export async function getLeaderboard(winnerCaptionId: number | null) {
  const rows = await q<{ email: string; name: string; entries: number; votes: number; has_winner: boolean }>`
    WITH vc AS (SELECT caption_id, COUNT(*)::int AS n FROM votes WHERE round_id = ${GAME_ID} GROUP BY caption_id)
    SELECT c.email,
           (ARRAY_AGG(c.name ORDER BY c.created_at DESC))[1] AS name,
           COUNT(*)::int AS entries,
           COALESCE(SUM(vc.n), 0)::int AS votes,
           BOOL_OR(c.id = ${winnerCaptionId ?? -1}) AS has_winner
    FROM captions c
    LEFT JOIN vc ON vc.caption_id = c.id
    WHERE c.round_id = ${GAME_ID}
    GROUP BY c.email
    ORDER BY has_winner DESC, votes DESC, MIN(c.created_at) ASC
    LIMIT 25`;
  return rows.map((r) => ({ name: r.name, votes: r.votes, entries: r.entries, winner: r.has_winner }));
}

// Stable shuffle so voters don't just pick the first caption
const shuffleKey = (roundId: number, id: number) => createHash("md5").update(`${roundId}:${id}`).digest("hex");

export async function getState(emailRaw: string | null, admin = false) {
  const round = await currentRound();
  const images = IMAGES;

  const email = emailRaw ? normalizeEmail(emailRaw) : "";
  const captions = await roundCaptions(round.id);
  const submissionsClosed = round.phase !== "submitting";

  const myCaptions: Record<string, string> = {};
  for (const c of captions) if (c.email === email) myCaptions[c.image_id] = c.text;

  const myVotes: Record<string, number> = {};
  if (email) {
    const v = await q<{ image_id: string; caption_id: number }>`
      SELECT image_id, caption_id FROM votes WHERE round_id = ${round.id} AND voter_email = ${email}`;
    for (const row of v) myVotes[row.image_id] = row.caption_id;
  }

  // Players see other captions only after submissions close.
  let captionsByImage: Record<string, { id: number; text: string; mine: boolean; name?: string; email?: string; votes?: number; winner?: boolean }[]> | null = null;
  if (submissionsClosed || admin) {
    captionsByImage = {};
    for (const img of images) captionsByImage[img.id] = [];
    const showResults = round.phase === "closed" || admin;
    for (const c of captions) {
      if (!captionsByImage[c.image_id]) captionsByImage[c.image_id] = [];
      captionsByImage[c.image_id].push({
        id: c.id,
        text: c.text,
        mine: c.email === email,
        ...(showResults ? { name: c.name, votes: c.votes, winner: c.id === round.winner_caption_id } : {}),
        ...(admin ? { email: c.email } : {}),
      });
    }
    for (const list of Object.values(captionsByImage)) {
      if (round.phase === "closed") list.sort((a, b) => (b.votes ?? 0) - (a.votes ?? 0));
      else list.sort((a, b) => shuffleKey(round.id, a.id).localeCompare(shuffleKey(round.id, b.id)));
    }
  }

  const w = round.winner_caption_id ? captions.find((c) => c.id === round.winner_caption_id) : undefined;
  const winner =
    round.phase === "closed" && w
      ? { name: w.name, text: w.text, imageId: w.image_id, votes: w.votes, ...(admin ? { email: w.email, bonuslySent: round.bonusly_sent } : {}) }
      : null;

  return {
    prize: PRIZE,
    round: { id: round.id, phase: round.phase, images },
    myCaptions,
    myVotes,
    captionsByImage,
    winner,
    leaderboard: submissionsClosed || admin ? await getLeaderboard(round.phase === "closed" ? round.winner_caption_id : null) : null,
    ...(admin
      ? {
          stats: {
            players: new Set(captions.map((c) => c.email)).size,
            captions: captions.length,
            perImage: Object.fromEntries(images.map((i) => [i.id, captions.filter((c) => c.image_id === i.id).length])),
          },
        }
      : {}),
  };
}

export async function submitCaption(emailRaw: string, nameRaw: string, imageId: string, textRaw: string) {
  const email = normalizeEmail(emailRaw);
  const name = clean(nameRaw, 40);
  const text = clean(textRaw, MAX_CAPTION);
  if (!name) throw new Error("Please enter your name.");
  if (!isWorkEmail(email)) throw new Error(`Please use your ${EMAIL_DOMAIN} email.`);
  if (!text) throw new Error("Caption can't be empty.");

  const round = await currentRound();
  if (round.phase !== "submitting") throw new Error("Submissions are closed.");
  if (!IMAGES.some((i) => i.id === imageId)) throw new Error("Unknown image.");

  const rows = await q<{ id: number }>`
    INSERT INTO captions (round_id, image_id, email, name, text)
    VALUES (${round.id}, ${imageId}, ${email}, ${name}, ${text})
    ON CONFLICT (round_id, image_id, email) DO NOTHING
    RETURNING id`;
  if (rows.length === 0) throw new Error("You already submitted a caption for this image. Captions can't be edited.");
}

export async function castVote(emailRaw: string, imageId: string, captionId: number) {
  const email = normalizeEmail(emailRaw);
  if (!isWorkEmail(email)) throw new Error(`Please use your ${EMAIL_DOMAIN} email.`);
  const round = await currentRound();
  if (round.phase !== "voting") throw new Error("Voting isn't open right now.");

  const target = await q<{ email: string }>`
    SELECT email FROM captions WHERE id = ${captionId} AND round_id = ${round.id} AND image_id = ${imageId}`;
  if (!target[0]) throw new Error("That caption doesn't exist.");
  if (target[0].email === email) throw new Error("Nice try! You can't vote for your own caption.");

  await q`
    INSERT INTO votes (round_id, image_id, voter_email, caption_id)
    VALUES (${round.id}, ${imageId}, ${email}, ${captionId})
    ON CONFLICT (round_id, image_id, voter_email) DO UPDATE SET caption_id = EXCLUDED.caption_id, created_at = NOW()`;
}

// ---------- Organizer actions ----------

export async function openVoting() {
  const round = await currentRound();
  if (round.phase !== "submitting") throw new Error("Submissions are already closed.");
  const n = await q<{ n: number }>`SELECT COUNT(*)::int AS n FROM captions WHERE round_id = ${round.id}`;
  if ((n[0]?.n ?? 0) === 0) throw new Error("No captions yet. Wait for at least one submission.");
  await q`UPDATE rounds SET phase = 'voting' WHERE id = ${round.id}`;
}

export async function closeVoting() {
  const round = await currentRound();
  if (round.phase !== "voting") throw new Error("Voting isn't open.");
  // Winner: most votes across all images. Tie goes to the earliest submission.
  const best = await q<{ id: number }>`
    SELECT c.id FROM captions c
    LEFT JOIN votes v ON v.caption_id = c.id
    WHERE c.round_id = ${round.id}
    GROUP BY c.id, c.created_at
    ORDER BY COUNT(v.caption_id) DESC, c.created_at ASC, c.id ASC
    LIMIT 1`;
  await q`UPDATE rounds SET phase = 'closed', closed_at = NOW(), winner_caption_id = ${best[0]?.id ?? null} WHERE id = ${round.id}`;
}

export async function markBonuslySent() {
  const round = await currentRound();
  if (round.phase !== "closed") throw new Error("The winner hasn't been announced yet.");
  await q`UPDATE rounds SET bonusly_sent = TRUE WHERE id = ${round.id}`;
}

export async function deleteCaption(captionId: number) {
  const round = await currentRound();
  if (round.phase === "closed") throw new Error("The game is already finished.");
  await q`DELETE FROM captions WHERE id = ${captionId} AND round_id = ${round.id}`;
}

// Clear all captions and votes and reopen submissions (e.g. to run the game again next year).
export async function resetAll() {
  await currentRound();
  await q`TRUNCATE votes, captions RESTART IDENTITY`;
  await q`UPDATE rounds SET phase = 'submitting', winner_caption_id = NULL, bonusly_sent = FALSE, closed_at = NULL WHERE id = ${GAME_ID}`;
}
