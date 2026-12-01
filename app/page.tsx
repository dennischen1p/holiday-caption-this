"use client";

import { useCallback, useEffect, useState } from "react";
import Leaderboard from "@/components/Leaderboard";
import type { GameState } from "@/lib/types";

const MAX = 140;

function usePlayer() {
  const [player, setPlayer] = useState<{ id: string; name: string; handle: string } | null>(null);
  useEffect(() => {
    let id = localStorage.getItem("hct:id");
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem("hct:id", id);
    }
    setPlayer({ id, name: localStorage.getItem("hct:name") ?? "", handle: localStorage.getItem("hct:handle") ?? "" });
  }, []);
  const save = (name: string, handle: string) => {
    localStorage.setItem("hct:name", name);
    localStorage.setItem("hct:handle", handle);
    setPlayer((p) => (p ? { ...p, name, handle } : p));
  };
  return { player, save };
}

export default function Home() {
  const { player, save } = usePlayer();
  const [state, setState] = useState<GameState | null>(null);
  const [draft, setDraft] = useState("");
  const [nameDraft, setNameDraft] = useState("");
  const [handleDraft, setHandleDraft] = useState("");
  const [editingProfile, setEditingProfile] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!player) return;
    const res = await fetch(`/api/state?playerId=${encodeURIComponent(player.id)}`, { cache: "no-store" });
    if (res.ok) setState(await res.json());
  }, [player]);

  useEffect(() => {
    load();
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => {
    if (player) {
      setNameDraft(player.name);
      setHandleDraft(player.handle);
    }
  }, [player?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setDraft(state?.myCaption?.text ?? "");
  }, [state?.round?.id, state?.myCaption?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const post = async (url: string, body: object, okText: string) => {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || "Something went wrong");
      setMsg({ type: "ok", text: okText });
      await load();
    } catch (e) {
      setMsg({ type: "err", text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  if (!player || !state) return <p style={{ color: "#fff", textAlign: "center" }}>Loading the holiday cheer… 🎅</p>;

  const round = state.round;
  const needsProfile = !player.name || editingProfile;

  return (
    <>
      <header className="hero">
        <h1>🎄 Holiday Caption This 🎄</h1>
        <p>Write the funniest caption for the photo. Everyone votes. One winner takes the prize.</p>
        <span className="prize">🏅 Winner gets {state.prize} Bonusly</span>
      </header>

      {state.storage === "memory" && (
        <div className="warn">
          ⚠️ Storage isn&apos;t connected, so data is only kept in memory (fine for local testing). On Vercel, add an Upstash Redis
          database so captions and votes are saved. See the README.
        </div>
      )}

      <div className="grid">
        <div>
          <section className="card">
            {!round ? (
              <>
                <h2>No round yet ☃️</h2>
                <p className="muted">The host hasn&apos;t started a round. Check back soon!</p>
              </>
            ) : (
              <>
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <span className={`phase ${round.phase}`}>
                    {round.phase === "submitting" && "✍️ Submitting captions"}
                    {round.phase === "voting" && "🗳️ Voting is open"}
                    {round.phase === "closed" && "🏁 Round closed"}
                  </span>
                  <span className="muted small">
                    Round #{round.number} · {round.captionCount} captions · {round.voteCount} votes
                  </span>
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="photo" src={round.image.url} alt={round.image.alt} />
                <div className="credit">
                  Photo by <a href={round.image.creditUrl} target="_blank" rel="noreferrer">{round.image.credit}</a> on{" "}
                  <a href={round.image.sourceUrl} target="_blank" rel="noreferrer">Unsplash</a>
                </div>
              </>
            )}
          </section>

          {round && (
            <section className="card">
              {needsProfile ? (
                <>
                  <h2>👋 Who are you?</h2>
                  <label htmlFor="name">Display name</label>
                  <input id="name" maxLength={40} value={nameDraft} onChange={(e) => setNameDraft(e.target.value)} placeholder="Jane Doe" />
                  <label htmlFor="handle">Bonusly @handle (so we can send your prize)</label>
                  <input id="handle" maxLength={40} value={handleDraft} onChange={(e) => setHandleDraft(e.target.value)} placeholder="jane.doe" />
                  <div className="row" style={{ marginTop: 12 }}>
                    <button
                      disabled={!nameDraft.trim()}
                      onClick={() => {
                        save(nameDraft.trim(), handleDraft.trim().replace(/^@+/, ""));
                        setEditingProfile(false);
                      }}
                    >
                      Let&apos;s play
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p className="small muted" style={{ marginTop: 0 }}>
                    Playing as <strong>{player.name}</strong>
                    {player.handle && <> (@{player.handle})</>} ·{" "}
                    <a href="#" onClick={(e) => (e.preventDefault(), setEditingProfile(true))}>change</a>
                  </p>

                  {round.phase === "submitting" && (
                    <>
                      <h2>{state.myCaption ? "✏️ Edit your caption" : "✍️ Your caption"}</h2>
                      <textarea
                        maxLength={MAX}
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        placeholder="When you realize the ugly sweater contest is mandatory…"
                      />
                      <div className="row" style={{ justifyContent: "space-between", marginTop: 8 }}>
                        <span className="muted small">{draft.length}/{MAX}</span>
                        <button
                          disabled={busy || !draft.trim()}
                          onClick={() =>
                            post(
                              "/api/caption",
                              { playerId: player.id, name: player.name, handle: player.handle, text: draft },
                              state.myCaption ? "Caption updated! 🎁" : "Caption submitted! 🎁"
                            )
                          }
                        >
                          {state.myCaption ? "Update caption" : "Submit caption"}
                        </button>
                      </div>
                      <p className="muted small">One caption per person. You can edit it until voting opens. Captions stay anonymous during voting.</p>
                    </>
                  )}

                  {round.phase === "voting" && (
                    <>
                      <h2>🗳️ Pick your favorite</h2>
                      <p className="muted small">Captions are anonymous. You can change your vote until the host closes the round. No voting for yourself!</p>
                      <ul className="captions">
                        {state.captions?.map((c) => (
                          <li key={c.id} className={`${state.myVote === c.id ? "selected" : ""} ${c.mine ? "mine" : ""}`}>
                            <span className="text">“{c.text}”</span>
                            {c.mine ? (
                              <span className="muted small">yours</span>
                            ) : (
                              <button
                                className={state.myVote === c.id ? "green" : "secondary"}
                                disabled={busy}
                                onClick={() => post("/api/vote", { playerId: player.id, captionId: c.id }, "Vote counted! 🗳️")}
                              >
                                {state.myVote === c.id ? "✓ Voted" : "Vote"}
                              </button>
                            )}
                          </li>
                        ))}
                      </ul>
                    </>
                  )}

                  {round.phase === "closed" && (
                    <>
                      {round.winner ? (
                        <div className="winner-banner">
                          <div>🎉 Round #{round.number} winner 🎉</div>
                          <div className="big">{round.winner.name}</div>
                          <div>“{round.winner.text}”</div>
                          <div className="small muted">
                            {round.winner.votes} vote{round.winner.votes === 1 ? "" : "s"} · +{state.prize} Bonusly
                          </div>
                        </div>
                      ) : (
                        <p className="muted">No captions this round.</p>
                      )}
                      <h2>Results</h2>
                      <ul className="captions">
                        {state.captions?.map((c) => (
                          <li key={c.id} className={c.winner ? "winner" : ""}>
                            <span>
                              <span className="text">“{c.text}”</span>
                              <br />
                              <span className="muted small">{c.name}</span>
                            </span>
                            <span className="votes">{c.votes} 🗳️</span>
                          </li>
                        ))}
                      </ul>
                    </>
                  )}

                  {msg && <p className={msg.type}>{msg.text}</p>}
                </>
              )}
            </section>
          )}
        </div>

        <div>
          <Leaderboard rows={state.leaderboard} />
          {state.history.length > 0 && (
            <section className="card">
              <h2>📜 Past winners</h2>
              <ul style={{ paddingLeft: 18, margin: 0 }}>
                {state.history.map((h) => (
                  <li key={h.id} style={{ marginBottom: 8 }}>
                    <strong>#{h.number}</strong>{" "}
                    {h.winner ? (
                      <>
                        {h.winner.name}: “{h.winner.text}” <span className="muted small">({h.winner.votes} votes)</span>
                      </>
                    ) : (
                      <span className="muted">no winner</span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
      <footer>
        Happy holidays! · <a href="/admin">Host panel</a>
      </footer>
    </>
  );
}
