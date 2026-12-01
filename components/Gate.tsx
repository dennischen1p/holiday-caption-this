"use client";

import { useState } from "react";
import type { Player } from "@/lib/types";

const DOMAIN = "@agilebits.com";

export default function Gate({ onJoin }: { onJoin: (p: Player) => void }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const normalized = email.trim().toLowerCase();
  const emailOk = /^[^\s@]+@agilebits\.com$/.test(normalized);
  const ok = name.trim().length > 0 && emailOk;

  const join = () => ok && onJoin({ name: name.trim().slice(0, 40), email: normalized });

  return (
    <div className="gate">
      <div className="gate-card">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="https://1password.com/logo-images/1password-logo-desktop-light@2x.png" width={100} alt="1Password" className="logo" />
        <p className="eyebrow">Holiday game</p>
        <h1>Holiday Caption This</h1>
        <p className="lead">Write the funniest captions, vote for your favorites, and win 15 Bonusly.</p>

        <label htmlFor="gate-name">Your name</label>
        <input id="gate-name" value={name} maxLength={40} placeholder="Jane Doe" autoComplete="name" onChange={(e) => setName(e.target.value)} />

        <label htmlFor="gate-email">Work email</label>
        <input
          id="gate-email"
          type="email"
          value={email}
          maxLength={120}
          placeholder={`jane.doe${DOMAIN}`}
          autoComplete="email"
          aria-invalid={email.length > 0 && !emailOk}
          onChange={(e) => setEmail(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && join()}
        />
        {email.length > 0 && !emailOk && <p className="hint-error" role="alert">Please use an email ending in {DOMAIN}.</p>}

        <button className="cta full" disabled={!ok} onClick={join}>
          Let&apos;s play
        </button>
      </div>
    </div>
  );
}
