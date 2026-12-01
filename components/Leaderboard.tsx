"use client";

export type LeaderRow = { name: string; handle?: string; wins: number; bonusly: number; votes: number; captions: number };

export default function Leaderboard({ rows }: { rows: LeaderRow[] }) {
  return (
    <section className="card">
      <h2>🏆 Leaderboard</h2>
      {rows.length === 0 ? (
        <p className="muted">No winners yet. Be the first legend of the season!</p>
      ) : (
        <table className="board">
          <thead>
            <tr>
              <th>#</th>
              <th>Player</th>
              <th title="Rounds won">Wins</th>
              <th title="Bonusly earned">Bonusly</th>
              <th title="Total votes received">Votes</th>
              <th title="Captions submitted">Entries</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.name}>
                <td>{i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : i + 1}</td>
                <td>
                  {r.name}
                  {r.handle && <span className="muted"> @{r.handle}</span>}
                </td>
                <td>{r.wins}</td>
                <td>{r.bonusly}</td>
                <td>{r.votes}</td>
                <td>{r.captions}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
