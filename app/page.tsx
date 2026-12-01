"use client";

import { useCallback, useEffect, useState } from "react";
import Gate from "@/components/Gate";
import Leaderboard from "@/components/Leaderboard";
import Organizer from "@/components/Organizer";
import type { GameState, Player } from "@/lib/types";

const MAX = 140;

export default function Home() {
  const [player, setPlayer] = useState<Player | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [state, setState] = useState<GameState | null>(null);
  const [index, setIndex] = useState(0);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("hct:player");
      if (saved) setPlayer(JSON.parse(saved));
    } catch {
      /* ignore */
    }
    setLoaded(true);
  }, []);

  const join = (p: Player) => {
    localStorage.setItem("hct:player", JSON.stringify(p));
    setPlayer(p);
  };

  const signOut = () => {
    localStorage.removeItem("hct:player");
    setPlayer(null);
  };

  const load = useCallback(async () => {
    if (!player) return;
    try {
      const res = await fetch(`/api/state?email=${encodeURIComponent(player.email)}`, { cache: "no-store" });
      setState(await res.json());
    } catch {
      /* keep last state */
    }
  }, [player]);

  useEffect(() => {
    load();
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, [load]);

  const round = state?.round ?? null;
  const images = round?.images ?? [];
  const phase = round?.phase;
  const safeIndex = Math.min(index, Math.max(images.length - 1, 0));
  const image = images[safeIndex];

  // Reset per-image UI when the image, round or phase changes
  useEffect(() => {
    setDraft("");
    setMsg(null);
  }, [image?.id, round?.id, phase]);

  useEffect(() => {
    setIndex(0);
  }, [phase]);

  const post = async (url: string, body: object, okText: string) => {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || "Something went wrong");
      setMsg({ type: "ok", text: okText });
      await load();
      return true;
    } catch (e) {
      setMsg({ type: "err", text: (e as Error).message });
      return false;
    } finally {
      setBusy(false);
    }
  };

  if (!loaded) return null;
  if (!player) return <Gate onJoin={join} />;

  const myCaptions = state?.myCaptions ?? {};
  const myVotes = state?.myVotes ?? {};
  const captionedCount = images.filter((i) => myCaptions[i.id]).length;
  const votedCount = images.filter((i) => myVotes[i.id] !== undefined).length;
  const showSidebar = phase === "voting" || phase === "closed";
  const myCaption = image ? myCaptions[image.id] : undefined;
  const list = image ? state?.captionsByImage?.[image.id] ?? [] : [];

  const submit = async () => {
    if (!image || !draft.trim()) return;
    if (!window.confirm("Captions are final and can't be edited. Submit this caption?")) return;
    const ok = await post("/api/caption", { email: player.email, name: player.name, imageId: image.id, text: draft }, "Caption submitted.");
    if (ok && safeIndex < images.length - 1) {
      // Move to the next image the player hasn't captioned yet
      const next = images.findIndex((img, i) => i > safeIndex && !myCaptions[img.id] && img.id !== image.id);
      if (next !== -1) setTimeout(() => setIndex(next), 600);
    }
  };

  return (
    <>
      <header className="hero">
        <div className="hero-inner">
          <div className="row between">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="https://1password.com/logo-images/1password-logo-desktop-light@2x.png" width={100} alt="1Password" className="logo" />
            <div className="who">
              <span>{player.name}</span>
              <button className="ghost-dark small" onClick={signOut}>
                Not you?
              </button>
            </div>
          </div>
          <p className="eyebrow">Holiday game</p>
          <h1>Holiday Caption This</h1>
          <p className="lead">
            {!round && "Loading the photos..."}
            {phase === "submitting" && `You have all day: write a caption for each photo. Captions are final once submitted. Voting opens after submissions close, and the top caption wins ${state?.prize ?? 15} Bonusly.`}
            {phase === "voting" && "Submissions are closed. Vote for your favorite caption on each photo."}
            {phase === "closed" && "Voting is closed. Here are the results!"}
          </p>
          {round && (
            <span className="pill">
              {phase === "submitting" && `You've captioned ${captionedCount} of ${images.length}`}
              {phase === "voting" && `You've voted on ${votedCount} of ${images.length}`}
              {phase === "closed" && "Winner announced"}
            </span>
          )}
        </div>
      </header>

      <main className={`content ${showSidebar ? "with-sidebar" : ""}`}>
        <div className="main-col">
          {state?.error && <p className="hint-error">{state.error}</p>}

          {phase === "closed" && state?.winner && (
            <section className="winner-banner" aria-live="polite">
              <p className="eyebrow">Winner</p>
              <p className="big">{state.winner.name}</p>
              <p className="quote">&ldquo;{state.winner.text}&rdquo;</p>
              <p className="muted">
                {state.winner.votes} vote{state.winner.votes === 1 ? "" : "s"} | +{state.prize} Bonusly
              </p>
            </section>
          )}

          {!round && !state?.error && (
            <section className="panel empty">
              <p className="muted">Loading the photos...</p>
            </section>
          )}

          {round && image && (
            <section className="panel viewer" aria-label={`Image ${safeIndex + 1} of ${images.length}`}>
              <div className="row between nav">
                <button className="ghost" disabled={safeIndex === 0} onClick={() => setIndex(safeIndex - 1)} aria-label="Previous image">
                  &lt;- Previous
                </button>
                <span className="counter">
                  Image {safeIndex + 1} of {images.length}
                </span>
                <button className="ghost" disabled={safeIndex === images.length - 1} onClick={() => setIndex(safeIndex + 1)} aria-label="Next image">
                  Next -&gt;
                </button>
              </div>

              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="photo" src={image.src} alt={image.alt || `Holiday photo ${safeIndex + 1}`} />

              <div className="dots" role="tablist" aria-label="Choose an image">
                {images.map((img, i) => {
                  const done = phase === "submitting" ? !!myCaptions[img.id] : phase === "voting" ? myVotes[img.id] !== undefined : false;
                  return (
                    <button
                      key={img.id}
                      role="tab"
                      aria-selected={i === safeIndex}
                      aria-label={`Image ${i + 1}${done ? " (done)" : ""}`}
                      className={`dot ${i === safeIndex ? "current" : ""} ${done ? "done" : ""}`}
                      onClick={() => setIndex(i)}
                    >
                      {i + 1}
                    </button>
                  );
                })}
              </div>

              {phase === "submitting" &&
                (myCaption ? (
                  <div className="locked">
                    <p className="eyebrow">Your caption (final)</p>
                    <p className="quote">&ldquo;{myCaption}&rdquo;</p>
                  </div>
                ) : (
                  <div className="compose">
                    <label htmlFor="caption">Your caption</label>
                    <textarea id="caption" maxLength={MAX} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Make us laugh..." />
                    <div className="row between">
                      <span className="muted">
                        {draft.length}/{MAX} | Captions can&apos;t be edited after you submit
                      </span>
                      <button className="cta" disabled={busy || !draft.trim()} onClick={submit}>
                        Submit caption
                      </button>
                    </div>
                  </div>
                ))}

              {phase !== "submitting" && (
                <ul className="captions" aria-label="Captions">
                  {list.length === 0 && <li className="muted">No captions for this photo.</li>}
                  {list.map((c) => {
                    const selected = myVotes[image.id] === c.id;
                    return (
                      <li key={c.id} className={`${selected ? "selected" : ""} ${c.winner ? "winner" : ""}`}>
                        <div className="cap-text">
                          <p className="quote">&ldquo;{c.text}&rdquo;</p>
                          {phase === "closed" && (
                            <p className="muted">
                              {c.name} | {c.votes} vote{c.votes === 1 ? "" : "s"}
                              {c.winner ? " | Winner" : ""}
                            </p>
                          )}
                        </div>
                        {phase === "voting" &&
                          (c.mine ? (
                            <span className="muted">Yours</span>
                          ) : (
                            <button
                              className={selected ? "cta" : "ghost"}
                              aria-pressed={selected}
                              disabled={busy}
                              onClick={() => post("/api/vote", { email: player.email, imageId: image.id, captionId: c.id }, "Vote counted. You can change it until voting closes.")}
                            >
                              {selected ? "Voted" : "Vote"}
                            </button>
                          ))}
                      </li>
                    );
                  })}
                </ul>
              )}

              {msg && (
                <p className={msg.type === "ok" ? "ok" : "hint-error"} role="status">
                  {msg.text}
                </p>
              )}
            </section>
          )}
        </div>

        {showSidebar && <Leaderboard rows={state?.leaderboard ?? []} prize={state?.prize ?? 15} final={phase === "closed"} />}
      </main>

      <footer className="footer">
        <Organizer onChanged={load} />
      </footer>
    </>
  );
}
