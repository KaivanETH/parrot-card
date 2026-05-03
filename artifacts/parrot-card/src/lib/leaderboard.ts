import { db } from "./firebase";
import {
  collection, doc, getDoc, setDoc, updateDoc, onSnapshot,
  query, orderBy, limit, increment, deleteField,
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

// ── PIN System ────────────────────────────────────────────────────────────────

async function hashPIN(handle: string, pin: string): Promise<string> {
  const data = `parrot-card:${handle.toLowerCase().replace(/^@/, "")}:${pin}`;
  const encoded = new TextEncoder().encode(data);
  const buf = await crypto.subtle.digest("SHA-256", encoded);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** Check whether a handle has a PIN set in Firestore. */
export async function checkHandlePIN(
  handle: string
): Promise<{ hasPIN: boolean; exists: boolean }> {
  try {
    const ref = doc(db, COLLECTION, docId(handle));
    const snap = await getDoc(ref);
    if (!snap.exists()) return { hasPIN: false, exists: false };
    return { hasPIN: !!(snap.data().pinHash), exists: true };
  } catch {
    return { hasPIN: false, exists: false };
  }
}

/** Set (or replace) a PIN for a handle. */
export async function setPINForHandle(handle: string, pin: string): Promise<void> {
  const hash = await hashPIN(handle, pin);
  const ref = doc(db, COLLECTION, docId(handle));
  const snap = await getDoc(ref);
  if (snap.exists()) {
    await updateDoc(ref, { pinHash: hash });
  } else {
    await setDoc(ref, {
      handle,
      wins: 0, losses: 0, totalScore: 0, gamesPlayed: 0,
      squadBalance: 0, lastPlayed: Date.now(), pinHash: hash,
    });
  }
}

/** Verify a PIN against the stored hash. Returns true if correct (or no PIN set). */
export async function verifyPINForHandle(handle: string, pin: string): Promise<boolean> {
  try {
    const ref = doc(db, COLLECTION, docId(handle));
    const snap = await getDoc(ref);
    if (!snap.exists()) return true;
    const stored = snap.data().pinHash as string | undefined;
    if (!stored) return true;
    const hash = await hashPIN(handle, pin);
    return hash === stored;
  } catch {
    return false;
  }
}

/** Remove the PIN from a handle (admin / dev use). */
export async function removePINForHandle(handle: string): Promise<void> {
  const ref = doc(db, COLLECTION, docId(handle));
  const snap = await getDoc(ref);
  if (snap.exists()) {
    await updateDoc(ref, { pinHash: deleteField() });
  }
}
