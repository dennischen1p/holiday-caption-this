import { neon } from "@neondatabase/serverless";
import { unstable_noStore as noStore } from "next/cache";

type Sql = ReturnType<typeof neon>;
let client: Sql | null = null;

export function db(): Sql {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) throw new Error("DATABASE_URL is not set. Connect a Neon database (see README).");
  // Never let Next.js cache database calls: the game state changes all the time.
  if (!client) client = neon(url, { fetchOptions: { cache: "no-store" } });
  return client;
}

// Rows come back as plain objects
export type Row = Record<string, unknown>;
export async function q<T = Row>(strings: TemplateStringsArray, ...values: unknown[]): Promise<T[]> {
  noStore();
  const sql = db();
  const res = (await sql(strings, ...values)) as unknown;
  // Depending on driver version/options, results come back as an array of rows or as { rows: [...] }
  if (Array.isArray(res)) return res as T[];
  const rows = (res as { rows?: unknown })?.rows;
  return (Array.isArray(rows) ? rows : []) as T[];
}

let ready: Promise<void> | null = null;

export function ensureSchema(): Promise<void> {
  if (!ready) {
    ready = (async () => {
      await q`CREATE TABLE IF NOT EXISTS rounds (
        id SERIAL PRIMARY KEY,
        number INT NOT NULL,
        phase TEXT NOT NULL DEFAULT 'submitting',
        images JSONB NOT NULL,
        winner_caption_id INT,
        bonusly_sent BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        closed_at TIMESTAMPTZ
      )`;
      await q`CREATE TABLE IF NOT EXISTS captions (
        id SERIAL PRIMARY KEY,
        round_id INT NOT NULL REFERENCES rounds(id) ON DELETE CASCADE,
        image_id TEXT NOT NULL,
        email TEXT NOT NULL,
        name TEXT NOT NULL,
        text TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE (round_id, image_id, email)
      )`;
      await q`CREATE TABLE IF NOT EXISTS votes (
        round_id INT NOT NULL REFERENCES rounds(id) ON DELETE CASCADE,
        image_id TEXT NOT NULL,
        voter_email TEXT NOT NULL,
        caption_id INT NOT NULL REFERENCES captions(id) ON DELETE CASCADE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        PRIMARY KEY (round_id, image_id, voter_email)
      )`;
    })().catch((e) => {
      ready = null;
      throw e;
    });
  }
  return ready;
}
