"use client";

import { useCallback, useEffect, useState } from "react";
import type { GameState } from "@/lib/types";

export default function Organizer({ onChanged }: { onChanged: () => void }) {
  const [open, setOpen] = useState(false);
  const [key, setKey] = useState("");
  const [authed, setAuthed] = useState(false);
  const [state, setState] = useState<GameState | null>(null);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const saved = sessionStorage.getItem("hct:adminKey");
    if (saved) {
      setKey(saved);
      setOpen(true);
    }
  }, []);

  const load = useCallback(
    async (k: string) => {
      if (!k) return;
      const res = await fetch("/api/admin", { headers: { "x-admin-key": k }, cache: "no-store" });
      const data = await res.json();
      if (data.ok) {
        setAuthed(true);
        setState(data.state);
        sessionStorage.setItem("hct:adminKey", k);
      } else {
        setAuthed(false);
        sessionStorage.removeItem("hct:adminKey");
        setMsg({ type: "err", text: data.error });
      }
    },
    []
  );

  useEffect(() => {
    if (key && open && !authed && sessionStorage.getItem("hct:adminKey") === key) load(key);
  }, [key, open, authed, load]);

  useEffect(() => {
    if (!authed) return;
    const t = setInterval(() => load(key), 5000);
    return () => clearInterval(t);
  }, [authed, key, load]);

  const act = async (action: string, extra: object = {}, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return;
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
      setMsg({ type: "ok", text: "Done. Everyone's screen updates within a few seconds." });
      onChanged();
    } catch (e) {
      setMsg({ type: "err", text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const logout = () => {
    sessionStorage.removeItem("hct:adminKey");
    setAuthed(false);
    setKey("");
    setState(null);
  };

  const round = state?.round ?? null;
  const w = state?.winner;
  const bonuslyText = w ? `+${state?.prize} @${(w.email ?? "").split("@")[0]} for winning Holiday Caption This with "${w.text}" #holidayfun` : "";

  return (
    <section className="organizer" aria-labelledby="org-title">
      {!open ? (
        <button className="text-link" onClick={() => setOpen(true)}>
          Organizer login -&gt;
        </button>
      ) : !authed ? (
        <div className="org-login">
          <h2 id="org-title">Organizer login</h2>
          <label htmlFor="org-key">Organizer key</label>
          <div className="row">
            <input id="org-key" type="password" value={key} onChange={(e) => setKey(e.target.value)} onKeyDown={(e) => e.key === "Enter" && load(key)} />
            <button className="cta" disabled={!key} onClick={() => load(key)}>
              Log in
            </button>
            <button className="ghost" onClick={() => setOpen(false)}>
              Cancel
            </button>
          </div>
          {msg && <p className={msg.type === "ok" ? "ok" : "hint-error"}>{msg.text}</p>}
        </div>
      ) : (
        <div className="panel">
          <div className="row between">
            <h2 id="org-title">Organizer controls</h2>
            <button className="ghost" onClick={logout}>
              Log out
            </button>
          </div>

          {round && (
            <p>
              Status: <strong>{round.phase === "submitting" ? "Accepting captions" : round.phase === "voting" ? "Voting open" : "Winner announced"}</strong>
              {state?.stats && (
                <span className="muted">
                  {" "}
                  | {state.stats.players} players | {state.stats.captions} captions
                </span>
              )}
            </p>
          )}

          <div className="steps">
            <div className={`step ${round?.phase === "submitting" ? "active" : ""}`}>
              <p className="step-title">1. Close submissions and open voting</p>
              <p className="muted">Everyone will see each photo with all its captions below and can vote.</p>
              <button className="cta" disabled={busy || round?.phase !== "submitting"} onClick={() => act("openVoting", {}, "Close submissions and open voting for everyone?")}>
                Close submissions and open voting
              </button>
            </div>
            <div className={`step ${round?.phase === "voting" ? "active" : ""}`}>
              <p className="step-title">2. Close voting and crown the winner</p>
              <p className="muted">The caption with the most votes across all photos wins. Ties go to the earliest submission.</p>
              <button className="cta" disabled={busy || round?.phase !== "voting"} onClick={() => act("closeVoting", {}, "Close voting and announce the winner?")}>
                Close voting
              </button>
            </div>
            <div className={`step ${round?.phase === "closed" ? "active" : ""}`}>
              <p className="step-title">3. Reset game</p>
              <p className="muted">Deletes every caption and vote, clears the leaderboard and reopens submissions. Use it after testing or to play again.</p>
              <button
                className="ghost"
                disabled={busy}
                onClick={() => act("resetAll", {}, "Reset the game? This deletes ALL captions, votes and the leaderboard and reopens submissions. This cannot be undone.")}
              >
                Reset game
              </button>
            </div>
          </div>

          {round?.phase === "closed" && w && (
            <div className="winner-box">
              <p className="eyebrow">Winner</p>
              <p className="big">
                {w.name} <span className="muted">({w.email})</span>
              </p>
              <p>&ldquo;{w.text}&rdquo; | {w.votes} votes</p>
              {w.bonuslySent ? (
                <p className="ok">{state?.prize} Bonusly marked as sent.</p>
              ) : (
                <>
                  <p className="muted">Send the prize in Bonusly (check the @username first):</p>
                  <code className="code">{bonuslyText}</code>
                  <div className="row">
                    <button
                      className="ghost"
                      onClick={async () => {
                        await navigator.clipboard.writeText(bonuslyText);
                        setCopied(true);
                        setTimeout(() => setCopied(false), 2000);
                      }}
                    >
                      {copied ? "Copied" : "Copy message"}
                    </button>
                    <button className="cta" disabled={busy} onClick={() => act("markBonuslySent")}>
                      Mark as sent
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {round && state?.captionsByImage && round.phase !== "closed" && (
            <details className="moderation">
              <summary>Moderate captions ({state.stats?.captions ?? 0})</summary>
              {round.images.map((img, i) => (
                <div key={img.id} className="mod-image">
                  <p className="step-title">
                    Image {i + 1} ({state.stats?.perImage[img.id] ?? 0})
                  </p>
                  <ul>
                    {(state.captionsByImage?.[img.id] ?? []).map((c) => (
                      <li key={c.id} className="row between">
                        <span>
                          &ldquo;{c.text}&rdquo; <span className="muted">- {c.name}, {c.votes ?? 0} votes</span>
                        </span>
                        <button className="ghost small" disabled={busy} onClick={() => act("deleteCaption", { captionId: c.id }, "Remove this caption?")}>
                          Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </details>
          )}


          {msg && <p className={msg.type === "ok" ? "ok" : "hint-error"}>{msg.text}</p>}
        </div>
      )}
    </section>
  );
}
