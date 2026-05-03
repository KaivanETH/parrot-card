import { db } from "./firebase";
import {
  collection, doc, getDoc, setDoc, updateDoc, onSnapshot,
  query, orderBy, limit, increment,
} from "firebase/firestore";

export interface LeaderboardEntry {
  handle: string;
  wins: number;
  losses: number;
  totalScore: number;
  gamesPlayed: number;
  lastPlayed: number;
  squadBalance: number;
}

const COLLECTION = "leaderboard";
const LB_KEY = "parrot-card-leaderboard";
const HANDLE_KEY = "parrot-card-x-handle";

// ── Handle management (localStorage) ─────────────────────────────────────────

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

// ── Local helpers (used by DeckBattle for immediate post-game feedback) ───────

function getLocalLeaderboard(): LeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(LB_KEY);
    return raw ? (JSON.parse(raw) as LeaderboardEntry[]) : [];
  } catch {
    return [];
  }
}

function saveLocalEntry(handle: string, won: boolean, score: number, squad: number): void {
  const entries = getLocalLeaderboard();
  const idx = entries.findIndex((e) => e.handle.toLowerCase() === handle.toLowerCase());
  if (idx >= 0) {
    entries[idx] = {
      ...entries[idx],
      wins: entries[idx].wins + (won ? 1 : 0),
      losses: entries[idx].losses + (won ? 0 : 1),
      totalScore: entries[idx].totalScore + score,
      gamesPlayed: entries[idx].gamesPlayed + 1,
      squadBalance: (entries[idx].squadBalance ?? 0) + squad,
      lastPlayed: Date.now(),
    };
  } else {
    entries.push({ handle, wins: won ? 1 : 0, losses: won ? 0 : 1, totalScore: score, gamesPlayed: 1, squadBalance: squad, lastPlayed: Date.now() });
  }
  entries.sort((a, b) => b.totalScore - a.totalScore || b.wins - a.wins);
  try { localStorage.setItem(LB_KEY, JSON.stringify(entries)); } catch { /* quota */ }
}

export function getEntry(handle: string): LeaderboardEntry | null {
  if (!handle) return null;
  return getLocalLeaderboard().find((e) => e.handle.toLowerCase() === handle.toLowerCase()) ?? null;
}

export function getRank(handle: string): number {
  if (!handle) return -1;
  const idx = getLocalLeaderboard().findIndex((e) => e.handle.toLowerCase() === handle.toLowerCase());
  return idx + 1;
}

// ── Firestore ─────────────────────────────────────────────────────────────────

function docId(handle: string): string {
  return handle.toLowerCase().replace(/^@/, "");
}

/** Write result to both Firestore (global) and localStorage (local fallback). */
export function saveResult(handle: string, won: boolean, score: number, squad = 0): void {
  if (!handle) return;

  // Always write locally for immediate feedback
  saveLocalEntry(handle, won, score, squad);

  // Write to Firestore (fire-and-forget)
  const ref = doc(db, COLLECTION, docId(handle));
  getDoc(ref)
    .then((snap) => {
      if (snap.exists()) {
        return updateDoc(ref, {
          wins: increment(won ? 1 : 0),
          losses: increment(won ? 0 : 1),
          totalScore: increment(score),
          gamesPlayed: increment(1),
          squadBalance: increment(squad),
          lastPlayed: Date.now(),
        });
      } else {
        return setDoc(ref, {
          handle,
          wins: won ? 1 : 0,
          losses: won ? 0 : 1,
          totalScore: score,
          gamesPlayed: 1,
          squadBalance: squad,
          lastPlayed: Date.now(),
        });
      }
    })
    .catch((err) => {
      console.warn("Firestore write failed, result saved locally:", err);
    });
}

/** Real-time global leaderboard from Firestore. Returns an unsubscribe function. */
export function subscribeLeaderboard(
  callback: (entries: LeaderboardEntry[], loading: boolean) => void
): () => void {
  callback([], true);
  const q = query(
    collection(db, COLLECTION),
    orderBy("totalScore", "desc"),
    orderBy("wins", "desc"),
    limit(100)
  );
  const unsub = onSnapshot(
    q,
    (snap) => {
      const entries: LeaderboardEntry[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          handle: data.handle ?? "",
          wins: data.wins ?? 0,
          losses: data.losses ?? 0,
          totalScore: data.totalScore ?? 0,
          gamesPlayed: data.gamesPlayed ?? 0,
          lastPlayed: data.lastPlayed ?? 0,
          squadBalance: data.squadBalance ?? 0,
        };
      });
      callback(entries, false);
    },
    () => {
      // On error fall back to local data
      callback(getLocalLeaderboard(), false);
    }
  );
  return unsub;
}
