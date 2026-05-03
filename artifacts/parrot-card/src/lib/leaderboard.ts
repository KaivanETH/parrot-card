export interface LeaderboardEntry {
  handle: string;
  wins: number;
  losses: number;
  totalScore: number;
  gamesPlayed: number;
  lastPlayed: number;
}

const LB_KEY = "parrot-card-leaderboard";
const HANDLE_KEY = "parrot-card-x-handle";

export function getHandle(): string {
  return localStorage.getItem(HANDLE_KEY) || "";
}

export function saveHandle(raw: string): void {
  const h = raw.trim().replace(/^@+/, "");
  if (h) localStorage.setItem(HANDLE_KEY, "@" + h);
}

export function clearHandle(): void {
  localStorage.removeItem(HANDLE_KEY);
}

export function getLeaderboard(): LeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(LB_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as LeaderboardEntry[];
  } catch {
    return [];
  }
}

export function saveResult(handle: string, won: boolean, score: number): void {
  if (!handle) return;
  const entries = getLeaderboard();
  const idx = entries.findIndex((e) => e.handle.toLowerCase() === handle.toLowerCase());
  if (idx >= 0) {
    entries[idx] = {
      ...entries[idx],
      wins: entries[idx].wins + (won ? 1 : 0),
      losses: entries[idx].losses + (won ? 0 : 1),
      totalScore: entries[idx].totalScore + score,
      gamesPlayed: entries[idx].gamesPlayed + 1,
      lastPlayed: Date.now(),
    };
  } else {
    entries.push({
      handle,
      wins: won ? 1 : 0,
      losses: won ? 0 : 1,
      totalScore: score,
      gamesPlayed: 1,
      lastPlayed: Date.now(),
    });
  }
  entries.sort((a, b) => b.totalScore - a.totalScore || b.wins - a.wins);
  localStorage.setItem(LB_KEY, JSON.stringify(entries));
}

export function getRank(handle: string): number {
  if (!handle) return -1;
  const entries = getLeaderboard();
  return entries.findIndex((e) => e.handle.toLowerCase() === handle.toLowerCase()) + 1;
}

export function getEntry(handle: string): LeaderboardEntry | null {
  if (!handle) return null;
  return getLeaderboard().find((e) => e.handle.toLowerCase() === handle.toLowerCase()) ?? null;
}
