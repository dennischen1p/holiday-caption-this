"use client";

import { useCallback, useEffect, useState } from "react";
import { IMAGES } from "@/lib/images";
import type { GameState } from "@/lib/types";

export default function Admin() {
  const [key, setKey] = useState("");
  const [authed, setAuthed] = useState(false);
  const [state, setState] = useState<GameState | null>(null);
  const [imageId, setImageId] = useState("random");
  const [customUrl, setCustomUrl] = useState("");
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const saved = sessionStorage.getItem("hct:admin");
    if (saved) setKey(saved);
  }, []);

  const load = useCallback(async (k = key) => {
    if (!k) return;
    const res = await fetch("/api/admin", { headers: { "x-admin-key": k }, cache: "no-store" });
    const data = await res.json();
    if (data.ok) {
      setAuthed(true);
      setState(data.state);
      sessionStorage.setItem("hct:admin", k);
    } else {
      setAuthed(false);
      setMsg({ type: "err", text: data.error });
    }
  }, [key]);

  useEffect(() => {
    if (!authed) return;
    const t = setInterval(() => load(), 4000);
    return () => clearInterval(t);
  }, [authed, load]);

  const act = async (action: string, extra: object = {}, confirmText?: string) => {
    if (confirmText && !confirm(confirmText)) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-key": key },
        body: JSON.stringify({ action, ...extra }),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error);
      setState(data.state);
      setMsg({ type: "ok", text: "Done ✅" });
    } catch (e) {
      setMsg({ type: "err", text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  if (!authed) {
    return (
      <section className="card" style={{ maxWidth: 420, margin: "60px auto" }}>
        <h2>🎅 Host panel</h2>
        <label htmlFor="pw">Admin password</label>
        <input id="pw" type="password" value={key} onChange={(e) => setKey(e.target.value)} onKeyDown={(e) => e.key === "Enter" && load()} />
        <div className="row" style={{ marginTop: 12 }}>
          <button onClick={() => load()}>Enter</button>
          <a href="/" className="small">← Back to game</a>
        </div>
        {msg && <p className={msg.type}>{msg.text}</p>}
      </section>
    );
  }

  const round = state?.round ?? null;
  const w = round?.winner;
  const bonuslyText = w && round ? `+${state?.prize} @${w.handle || w.name.replace(/\s+/g, ".").toLowerCase()} for winning Holiday Caption This round #${round.number} with "${w.text}" #holidayfun` : "";

  return (
    <>
      <header className="hero">
        <h1>🎅 Host panel</h1>
        <p>
          <a href="/" style={{ color: "#fff" }}>← Back to game</a>
        </p>
      </header>

      {state?.storage === "memory" && <div className="warn">⚠️ No Redis connected: data lives in memory only. Connect Upstash Redis before running this for real.</div>}

      <div className="grid">
        <div>
          <section className="card">
            <h2>Current round</h2>
            {!round ? (
              <p className="muted">No round yet. Start one below.</p>
            ) : (
              <>
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <span className={`phase ${round.phase}`}>{round.phase.toUpperCase()}</span>
                  <span className="muted small">
                    Round #{round.number} · {round.captionCount} captions · {round.voteCount} votes
                  </span>
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="photo" src={round.image.url} alt={round.image.alt} style={{ maxHeight: 280 }} />
                <div className="row" style={{ marginTop: 12 }}>
                  {round.phase === "submitting" && (
                    <button disabled={busy} onClick={() => act("startVoting", {}, "Close submissions and open voting?")}>
                      🗳️ Open voting
                    </button>
                  )}
                  {round.phase === "voting" && (
                    <button disabled={busy} onClick={() => act("closeRound", {}, "Close voting and crown the winner?")}>
                      🏁 Close round & pick winner
                    </button>
                  )}
                </div>

                {round.phase === "closed" && w && (
                  <div className="winner-banner" style={{ marginTop: 14 }}>
                    <div>🎉 Winner 🎉</div>
                    <div className="big">{w.name}{w.handle && ` (@${w.handle})`}</div>
                    <div>“{w.text}” · {w.votes} votes</div>
                    <div style={{ marginTop: 10 }}>
                      {w.bonuslySent ? (
                        <span className="ok">✅ {state?.prize} Bonusly sent</span>
                      ) : (
                        <>
                          {w.bonuslyError && <p className="err small">Auto-send failed: {w.bonuslyError}</p>}
                          <p className="small">Send the prize in Bonusly with this message:</p>
                          <code style={{ display: "block", background: "#fff", padding: 8, borderRadius: 8, fontSize: ".85rem" }}>{bonuslyText}</code>
                          <div className="row" style={{ justifyContent: "center", marginTop: 8 }}>
                            <button className="secondary" onClick={() => navigator.clipboard.writeText(bonuslyText)}>📋 Copy</button>
                            <button className="green" disabled={busy} onClick={() => act("markBonuslySent")}>Mark as sent</button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                )}

                {state?.captions && state.captions.length > 0 && (
                  <>
                    <h2 style={{ marginTop: 16 }}>Captions (host view)</h2>
                    <ul className="captions">
                      {state.captions.map((c) => (
                        <li key={c.id} className={c.winner ? "winner" : ""}>
                          <span>
                            <span className="text">“{c.text}”</span>
                            <br />
                            <span className="muted small">{c.name} · {c.votes ?? 0} votes</span>
                          </span>
                          {round.phase !== "closed" && (
                            <button className="secondary" disabled={busy} onClick={() => act("deleteCaption", { captionId: c.id }, "Remove this caption?")}>
                              🗑️
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </>
            )}
            {msg && <p className={msg.type}>{msg.text}</p>}
          </section>
        </div>

        <div>
          <section className="card">
            <h2>Start a new round</h2>
            {round && round.phase !== "closed" && <p className="muted small">Close the current round first.</p>}
            <div className="gallery">
              <button className={imageId === "random" && !customUrl ? "picked" : ""} onClick={() => { setImageId("random"); setCustomUrl(""); }} title="Random unused photo">
                <div style={{ aspectRatio: "1", display: "grid", placeItems: "center", background: "#ece9df", fontSize: 32 }}>🎲</div>
              </button>
              {IMAGES.map((img) => (
                <button key={img.id} className={imageId === img.id && !customUrl ? "picked" : ""} onClick={() => { setImageId(img.id); setCustomUrl(""); }} title={img.alt}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img.url.replace("w=1200", "w=300")} alt={img.alt} />
                </button>
              ))}
            </div>
            <label htmlFor="custom">…or paste your own image URL (https)</label>
            <input id="custom" value={customUrl} onChange={(e) => setCustomUrl(e.target.value)} placeholder="https://images.unsplash.com/…" />
            <div className="row" style={{ marginTop: 12 }}>
              <button disabled={busy || (!!round && round.phase !== "closed")} onClick={() => act("newRound", { imageId, customUrl })}>
                🎄 Start round
              </button>
            </div>
          </section>

          <section className="card">
            <h2>Danger zone</h2>
            <button className="secondary" disabled={busy} onClick={() => act("resetAll", {}, "Erase ALL rounds, history and the leaderboard? This cannot be undone.")}>
              Reset everything
            </button>
          </section>
        </div>
      </div>
    </>
  );
}
