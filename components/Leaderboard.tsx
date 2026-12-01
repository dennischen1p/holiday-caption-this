"use client";

import type { LeaderRow } from "@/lib/types";

export default function Leaderboard({ rows, prize, final }: { rows: LeaderRow[]; prize: number; final: boolean }) {
  return (
    <aside className="panel leaderboard" aria-labelledby="lb-title">
      <p className="eyebrow">{final ? "Final results" : "Live votes"}</p>
      <h2 id="lb-title">Leaderboard</h2>
      <p className="muted">Players ranked by total votes on all their captions. Top caption wins {prize} Bonusly.</p>
      {rows.length === 0 ? (
        <p className="muted">No captions yet.</p>
      ) : (
        <ol className="lb-list">
          {rows.map((r, i) => (
            <li key={`${r.name}-${i}`}>
              <span className="rank">{i + 1}</span>
              <span className="lb-name">
                {r.name}
                {r.winner ? " | Winner" : ""}
              </span>
              <span className="lb-stats">
                <strong>{r.votes}</strong> vote{r.votes === 1 ? "" : "s"} | {r.entries} caption{r.entries === 1 ? "" : "s"}
              </span>
            </li>
          ))}
        </ol>
      )}
    </aside>
  );
}
