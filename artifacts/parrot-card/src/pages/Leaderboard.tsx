import { useState, useEffect, useCallback } from "react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Trophy, Swords, RefreshCw, Share2, Crown, Medal, Loader2 } from "lucide-react";
import {
  subscribeLeaderboard, getHandle, saveHandle, clearHandle,
  LeaderboardEntry,
} from "@/lib/leaderboard";

const XIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.73-8.835L1.254 2.25H8.08l4.259 5.63zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

function rankIcon(rank: number) {
  if (rank === 1) return <Crown size={16} className="text-yellow-400" />;
  if (rank === 2) return <Medal size={16} className="text-zinc-300" />;
  if (rank === 3) return <Medal size={16} className="text-amber-600" />;
  return <span className="text-[11px] font-bold text-zinc-500 tabular-nums w-4 text-center">#{rank}</span>;
}

function winRate(e: LeaderboardEntry) {
  if (e.gamesPlayed === 0) return 0;
  return Math.round((e.wins / e.gamesPlayed) * 100);
}

function shareToX(handle: string, rank: number, entry: LeaderboardEntry | null) {
  const gameUrl = window.location.origin + import.meta.env.BASE_URL;
  const lines = [
    `🦜 Parrot Card — The 10K Squad`,
    entry
      ? `🏆 Rank #${rank} | ${handle} | ${entry.wins}W ${entry.losses}L | Score: ${entry.totalScore}`
      : `Just joined the battle as ${handle}!`,
    `⚔️ Play now: ${gameUrl}`,
    `#ParrotCard #10KSquad #Monad`,
  ];
  const text = encodeURIComponent(lines.join("\n"));
  window.open(`https://x.com/intent/tweet?text=${text}`, "_blank", "noopener,noreferrer");
}

export default function Leaderboard() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [handle, setHandle] = useState(getHandle);
  const [inputVal, setInputVal] = useState("");
  const [editing, setEditing] = useState(!getHandle());

  // Subscribe to real-time Firestore leaderboard
  useEffect(() => {
    const unsub = subscribeLeaderboard((data, isLoading) => {
      setEntries(data);
      setLoading(isLoading);
    });
    return unsub;
  }, []);

  const myRank = handle
    ? entries.findIndex((e) => e.handle.toLowerCase() === handle.toLowerCase()) + 1
    : -1;
  const myEntry = handle
    ? entries.find((e) => e.handle.toLowerCase() === handle.toLowerCase()) ?? null
    : null;

  const handleSave = () => {
    if (!inputVal.trim()) return;
    saveHandle(inputVal);
    setHandle(getHandle());
    setEditing(false);
  };

  const handleClear = () => {
    clearHandle();
    setHandle("");
    setInputVal("");
    setEditing(true);
  };

  return (
    <div
      className="min-h-screen flex flex-col relative overflow-hidden"
      style={{ background: "radial-gradient(ellipse at 50% 0%, rgba(168,85,247,0.18) 0%, hsl(260 25% 6%) 65%)" }}
    >
      {/* Grid bg */}
      <div className="absolute inset-0 opacity-[0.06] pointer-events-none"
        style={{
          backgroundImage: "linear-gradient(rgba(168,85,247,0.6) 1px,transparent 1px),linear-gradient(90deg,rgba(168,85,247,0.6) 1px,transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />

      {/* Glow blobs */}
      <div className="absolute top-[-80px] left-1/3 w-80 h-80 bg-pink-600 rounded-full opacity-10 blur-3xl pointer-events-none" />
      <div className="absolute bottom-[-60px] right-1/4 w-80 h-80 bg-violet-600 rounded-full opacity-10 blur-3xl pointer-events-none" />

      {/* Header */}
      <header className="relative z-10 grid grid-cols-3 items-center px-6 pt-5 pb-3">
        <div className="flex items-center">
          <Link href="/">
            <motion.button
              whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
              className="flex items-center gap-1.5 text-zinc-500 hover:text-zinc-300 text-sm transition-colors"
            >
              <ArrowLeft size={15} /> Home
            </motion.button>
          </Link>
        </div>
        <div className="flex items-center justify-center gap-2">
          <Trophy size={16} className="text-yellow-400" />
          <span className="font-game text-sm tracking-widest text-zinc-300">LEADERBOARD</span>
        </div>
        <div className="flex items-center justify-end gap-2">
          {loading && <Loader2 size={13} className="text-purple-400 animate-spin" />}
          {!loading && (
            <span className="text-[9px] text-emerald-500 font-game tracking-widest uppercase flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse inline-block" />
              LIVE
            </span>
          )}
        </div>
      </header>

      <main className="relative z-10 flex-1 flex flex-col items-center px-4 pb-8 gap-5 max-w-2xl mx-auto w-full">
        {/* Title */}
        <motion.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center"
        >
          <h1 className="font-game text-4xl text-white tracking-widest" style={{ textShadow: "0 0 24px rgba(236,72,153,0.7), 3px 3px 0 #7c3aed" }}>
            HALL OF FAME
          </h1>
          <p className="text-zinc-500 text-xs mt-1 tracking-wider">The 10K Squad — Season 1 · Global Rankings</p>
        </motion.div>

        {/* My handle card */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="w-full rounded-2xl border overflow-hidden"
          style={{
            borderColor: "rgba(168,85,247,0.35)",
            background: "linear-gradient(135deg, rgba(88,28,135,0.5) 0%, rgba(30,10,60,0.7) 100%)",
            backdropFilter: "blur(12px)",
          }}
        >
          <div className="px-4 py-3 border-b" style={{ borderColor: "rgba(168,85,247,0.2)" }}>
            <p className="text-[10px] font-game tracking-widest text-pink-400 uppercase">Your X Profile</p>
          </div>
          <div className="px-4 py-4">
            <AnimatePresence mode="wait">
              {editing ? (
                <motion.div key="edit" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex gap-2 items-center">
                  <div className="flex-1 relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 text-sm font-bold">@</span>
                    <input
                      value={inputVal}
                      onChange={(e) => setInputVal(e.target.value.replace(/^@+/, ""))}
                      onKeyDown={(e) => e.key === "Enter" && handleSave()}
                      placeholder="yourhandle"
                      className="w-full pl-7 pr-3 py-2 bg-zinc-900/80 border border-zinc-700 rounded-xl text-white text-sm focus:outline-none focus:border-pink-500 placeholder-zinc-600 transition-colors"
                      autoFocus
                    />
                  </div>
                  <motion.button
                    whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
                    onClick={handleSave}
                    className="bg-pink-600 hover:bg-pink-500 text-white font-game text-xs px-4 py-2 rounded-xl tracking-wider border border-pink-400 transition-colors"
                  >
                    SAVE
                  </motion.button>
                </motion.div>
              ) : (
                <motion.div key="show" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-pink-600/30 border border-pink-500/50 flex items-center justify-center">
                      <XIcon />
                    </div>
                    <div>
                      <p className="text-white font-bold text-sm">{handle}</p>
                      {myEntry ? (
                        <p className="text-zinc-500 text-[10px]">
                          {myRank > 0 ? `Rank #${myRank} · ` : ""}{myEntry.wins}W {myEntry.losses}L · {myEntry.totalScore} pts
                        </p>
                      ) : (
                        <p className="text-zinc-600 text-[10px]">Play a game to appear on the global board!</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <motion.button
                      whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.96 }}
                      onClick={() => shareToX(handle, myRank, myEntry)}
                      className="flex items-center gap-1.5 bg-zinc-900 border border-zinc-700 hover:border-pink-500 text-zinc-300 hover:text-white text-[10px] font-bold px-3 py-1.5 rounded-xl transition-all"
                      title="Share to X"
                    >
                      <XIcon />
                      <span>SHARE</span>
                    </motion.button>
                    <button onClick={() => { setInputVal(handle.replace("@", "")); setEditing(true); }} className="text-zinc-600 hover:text-zinc-400 text-[10px] underline transition-colors">edit</button>
                    <button onClick={handleClear} className="text-zinc-700 hover:text-red-500 text-[10px] underline transition-colors">clear</button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>

        {/* Table */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="w-full rounded-2xl border overflow-hidden"
          style={{
            borderColor: "rgba(168,85,247,0.25)",
            background: "linear-gradient(180deg, rgba(15,8,35,0.95) 0%, rgba(10,5,25,0.98) 100%)",
          }}
        >
          {/* Table header */}
          <div className="grid grid-cols-[28px_1fr_52px_52px_52px_72px] gap-2 items-center px-4 py-2 border-b text-[9px] font-game tracking-widest text-zinc-600 uppercase"
            style={{ borderColor: "rgba(168,85,247,0.15)" }}>
            <span>#</span>
            <span>Player</span>
            <span className="text-center">W</span>
            <span className="text-center">L</span>
            <span className="text-center">WR%</span>
            <span className="text-right">Score</span>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <Loader2 size={28} className="text-purple-400 animate-spin" />
              <p className="text-zinc-600 text-xs font-game tracking-widest">LOADING GLOBAL RANKS...</p>
            </div>
          ) : entries.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <Swords size={28} className="text-zinc-700" />
              <p className="text-zinc-600 text-xs font-game tracking-widest">NO BATTLES YET</p>
              <p className="text-zinc-700 text-[10px]">Play a game to appear here!</p>
              <Link href="/deck-builder">
                <motion.button
                  whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
                  className="mt-2 bg-pink-600 hover:bg-pink-500 text-white font-game text-xs px-6 py-2 rounded-xl tracking-wider border border-pink-400 transition-colors"
                >
                  PLAY NOW
                </motion.button>
              </Link>
            </div>
          ) : (
            <AnimatePresence>
              {entries.map((e, i) => {
                const rank = i + 1;
                const isMe = handle && e.handle.toLowerCase() === handle.toLowerCase();
                const wr = winRate(e);
                return (
                  <motion.div
                    key={e.handle}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.04 }}
                    className={[
                      "grid grid-cols-[28px_1fr_52px_52px_52px_72px] gap-2 items-center px-4 py-2.5 border-b transition-colors",
                      isMe ? "bg-pink-950/30 border-pink-900/40" : "border-zinc-900/60 hover:bg-zinc-900/30",
                    ].join(" ")}
                  >
                    <div className="flex items-center justify-center">
                      {rankIcon(rank)}
                    </div>
                    <div className="flex items-center gap-2 min-w-0">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${isMe ? "bg-pink-600/40 border border-pink-500/60" : "bg-zinc-800 border border-zinc-700"}`}>
                        <XIcon />
                      </div>
                      <span className={`text-sm font-bold truncate ${isMe ? "text-pink-300" : "text-zinc-300"}`}>
                        {e.handle}
                        {isMe && <span className="ml-1 text-[8px] bg-pink-600/40 border border-pink-500/40 text-pink-300 px-1 py-0.5 rounded font-game tracking-wider">YOU</span>}
                      </span>
                    </div>
                    <span className="text-center text-emerald-400 font-bold text-sm tabular-nums">{e.wins}</span>
                    <span className="text-center text-rose-400 font-bold text-sm tabular-nums">{e.losses}</span>
                    <span className={`text-center font-bold text-xs tabular-nums ${wr >= 60 ? "text-emerald-400" : wr >= 40 ? "text-yellow-400" : "text-rose-400"}`}>
                      {wr}%
                    </span>
                    <div className="text-right">
                      <span className="text-yellow-400 font-black text-sm tabular-nums">{e.totalScore}</span>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          )}
        </motion.div>

        {/* Share row */}
        {!loading && entries.length > 0 && handle && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="flex items-center gap-3"
          >
            <motion.button
              whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
              onClick={() => shareToX(handle, myRank, myEntry)}
              className="flex items-center gap-2 bg-zinc-900 border border-zinc-700 hover:border-pink-500 hover:bg-zinc-800 text-zinc-300 hover:text-white font-game text-xs px-5 py-2.5 rounded-xl tracking-wider transition-all"
            >
              <Share2 size={13} />
              SHARE MY RANK ON X
            </motion.button>
          </motion.div>
        )}
      </main>
    </div>
  );
}
