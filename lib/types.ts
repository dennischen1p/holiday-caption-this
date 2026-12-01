export type Phase = "submitting" | "voting" | "closed";
export type ClientImage = { id: string; src: string; alt?: string };
export type ClientCaption = { id: number; text: string; mine: boolean; name?: string; email?: string; votes?: number; winner?: boolean };
export type LeaderRow = { name: string; votes: number; entries: number; winner: boolean };
export type GameState = {
  prize: number;
  error?: string;
  round: { id: number; phase: Phase; images: ClientImage[] } | null;
  myCaptions?: Record<string, string>;
  myVotes?: Record<string, number>;
  captionsByImage?: Record<string, ClientCaption[]> | null;
  winner?: { name: string; text: string; imageId: string; votes: number; email?: string; bonuslySent?: boolean } | null;
  leaderboard?: LeaderRow[] | null;
  stats?: { players: number; captions: number; perImage: Record<string, number> };
};
export type Player = { name: string; email: string };
