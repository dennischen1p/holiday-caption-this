// Client-side shape of /api/state
import type { LeaderRow } from "@/components/Leaderboard";

export type ClientImage = { id: string; url: string; alt: string; credit: string; creditUrl: string; sourceUrl: string };
export type ClientCaption = { id: string; text: string; mine: boolean; name?: string; votes?: number; winner?: boolean };
export type ClientRound = {
  id: string;
  number: number;
  image: ClientImage;
  phase: "submitting" | "voting" | "closed";
  startedAt: number;
  closedAt?: number;
  captionCount: number;
  voteCount: number;
  winner?: { id: string; name: string; handle?: string; text: string; votes: number; bonuslySent?: boolean; bonuslyError?: string };
};
export type GameState = {
  storage: "redis" | "memory";
  prize: number;
  round: ClientRound | null;
  myCaption?: { id: string; text: string } | null;
  myVote?: string | null;
  captions?: ClientCaption[];
  leaderboard: LeaderRow[];
  history: ClientRound[];
};
