import { useState, useEffect } from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { ArrowLeft, Zap, Coins, Trophy, Swords, Skull, TrendingUp, Star, User } from "lucide-react";
import { getHandle, subscribeLeaderboard, LeaderboardEntry } from "@/lib/leaderboard";

// ── Level system ──────────────────────────────────────────────────────────────
function getPlayerLevel(totalScore: number): {
  level: number;
  current: number;
  needed: number;
  cumulative: number;
} {
  let level = 1;
  let xpForNext = 100;
  let cumulative = 0;
  while (totalScore >= cumulative + xpForNext && level < 50) {
    cumulative += xpForNext;
    level++;
    xpForNext += 50 * level;
  }
  return { level, current: totalScore - cumulative, needed: xpForNext, cumulative };
}

const LEVEL_TITLES: Record<number, string> = {
  1: "Hatchling", 2: "Featherling", 3: "Nestling", 4: "Fledgling",
  5: "Squawker", 6: "Percher", 7: "Duelist", 8: "Brawler",
  9: "Veteran", 10: "Champion", 11: "Elite", 12: "Master",
  13: "Grandmaster", 14: "Legend", 15: "Parrot King",
};
function getLevelTitle(level: number): string {
  if (level >= 15) return "Parrot King";
  return LEVEL_TITLES[level] ?? `Level ${level}`;
}

const LEVEL_COLORS: [number, string, string][] = [
  [15, "#facc15", "rgba(250,204,21,0.25)"],
  [10, "#a78bfa", "rgba(167,139,250,0.22)"],
  [7,  "#60a5fa", "rgba(96,165,250,0.2)"],
  [4,  "#34d399", "rgba(52,211,153,0.2)"],
  [1,  "#a1a1aa", "rgba(161,161,170,0.15)"],
];
function getLevelColor(level: number): [string, string] {
  for (const [min, accent, glow] of LEVEL_COLORS) {
    if (level >= min) return [accent, glow];
  }
  return ["#a1a1aa", "rgba(161,161,170,0.15)"];
}

// ── Stat card ─────────────────────────────────────────────────────────────────
function StatCard({
  icon, label, value, accent, delay = 0,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  accent: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, type: "spring", stiffness: 200 }}
      className="rounded-2xl border p-4 flex flex-col gap-2"
      style={{
        borderColor: `${accent}40`,
        background: `linear-gradient(135deg, ${accent}0d 0%, rgba(10,5,25,0.85) 100%)`,
      }}
    >
      <div className="flex items-center gap-2">
        <span style={{ color: accent }}>{icon}</span>
        <span className="text-[10px] font-game tracking-widest text-zinc-500 uppercase">{label}</span>
      </div>
      <p className="text-2xl font-black font-game leading-none" style={{ color: accent }}>{value}</p>
    </motion.div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────
export default function Profile() {
  const handle = getHandle();
  const [entry, setEntry] = useState<LeaderboardEntry | null>(null);
  const [rank, setRank] = useState(-1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!handle) { setLoading(false); return; }
    const unsub = subscribeLeaderboard((entries, isLoading) => {
      setLoading(isLoading);
      if (!isLoading) {
        const found = entries.find(
          (e) => e.handle.toLowerCase() === handle.toLowerCase()
        );
        setEntry(found ?? null);
        const idx = entries.findIndex(
          (e) => e.handle.toLowerCase() === handle.toLowerCase()
        );
        setRank(idx >= 0 ? idx + 1 : -1);
      }
    });
    return unsub;
  }, [handle]);

  if (!handle) {
    return (
      <div
        className="min-h-screen flex flex-col items-center justify-center gap-6 p-8"
        style={{ background: "radial-gradient(ellipse at center, rgba(80,20,140,0.25) 0%, hsl(260 25% 6%) 70%)" }}
      >
        <User size={64} className="text-zinc-600" />
        <div className="text-center">
          <h2 className="font-game text-3xl text-zinc-300 mb-2">No Profile Yet</h2>
          <p className="text-zinc-500 text-sm">Play a battle and set your X handle to create your profile.</p>
        </div>
        <Link href="/battle">
          <motion.button
            whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
            className="font-game tracking-widest bg-pink-600 hover:bg-pink-500 text-white py-3 px-8 rounded-xl text-lg shadow-[0_0_20px_rgba(236,72,153,0.4)]"
          >
            PLAY BATTLE
          </motion.button>
        </Link>
      </div>
    );
  }

  const wins = entry?.wins ?? 0;
  const losses = entry?.losses ?? 0;
  const gamesPlayed = entry?.gamesPlayed ?? 0;
  const totalScore = entry?.totalScore ?? 0;
  const squadBalance = entry?.squadBalance ?? 0;
  const winRate = wins + losses > 0 ? Math.round((wins / (wins + losses)) * 100) : 0;
  const { level, current, needed } = getPlayerLevel(totalScore);
  const [levelAccent, levelGlow] = getLevelColor(level);
  const progressPct = needed > 0 ? Math.min(100, (current / needed) * 100) : 100;
  const initial = handle.replace(/^@/, "").charAt(0).toUpperCase();

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ background: "radial-gradient(ellipse at 50% 0%, rgba(80,20,140,0.3) 0%, hsl(260 25% 6%) 60%)" }}
    >
      {/* Nav */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800/60">
        <Link href="/">
          <motion.button
            whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
            className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors text-sm font-game tracking-widest"
          >
            <ArrowLeft size={16} /> HOME
          </motion.button>
        </Link>
        <span className="font-game tracking-[0.25em] text-zinc-500 text-xs">PLAYER PROFILE</span>
        <Link href="/leaderboard">
          <motion.button
            whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
            className="flex items-center gap-1.5 text-yellow-400 hover:text-yellow-300 text-xs font-game tracking-widest transition-colors"
          >
            <Trophy size={13} /> RANKS
          </motion.button>
        </Link>
      </div>

      <div className="flex-1 flex flex-col items-center px-4 py-8 gap-6 max-w-lg mx-auto w-full">

        {/* Avatar + identity */}
        <motion.div
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 180 }}
          className="flex flex-col items-center gap-4"
        >
          {/* Avatar circle */}
          <div
            className="relative w-24 h-24 rounded-full flex items-center justify-center border-4 shadow-lg"
            style={{
              borderColor: levelAccent,
              background: levelGlow,
              boxShadow: `0 0 28px ${levelAccent}60`,
            }}
          >
            <span className="font-game text-4xl font-black" style={{ color: levelAccent }}>{initial}</span>

            {/* Level badge */}
            <div
              className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full flex items-center justify-center border-2"
              style={{
                background: "hsl(260 25% 8%)",
                borderColor: levelAccent,
              }}
            >
              <Star size={12} style={{ color: levelAccent }} fill={levelAccent} />
            </div>
          </div>

          <div className="text-center">
            <h1 className="font-game text-3xl tracking-widest" style={{ color: levelAccent, textShadow: `0 0 20px ${levelAccent}80` }}>
              {handle}
            </h1>
            <p className="text-zinc-400 text-sm mt-0.5 font-game tracking-widest">
              {getLevelTitle(level)}
            </p>
            {rank > 0 && (
              <p className="text-yellow-400 text-xs mt-1 font-game">
                🏆 Global Rank #{rank}
              </p>
            )}
          </div>
        </motion.div>

        {/* Level + XP bar */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
          className="w-full rounded-2xl border p-5"
          style={{
            borderColor: `${levelAccent}40`,
            background: "rgba(10,5,25,0.7)",
          }}
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Zap size={16} style={{ color: levelAccent }} />
              <span className="font-game tracking-widest text-xs text-zinc-400">LEVEL</span>
            </div>
            <span className="font-game text-2xl font-black" style={{ color: levelAccent }}>
              {level}
            </span>
          </div>

          {/* XP progress bar */}
          <div
            className="relative h-3 rounded-full overflow-hidden mb-2"
            style={{ background: "rgba(30,20,50,0.8)", border: "1px solid rgba(255,255,255,0.08)" }}
          >
            <motion.div
              className="absolute left-0 top-0 h-full rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${progressPct}%` }}
              transition={{ delay: 0.5, duration: 1, ease: "easeOut" }}
              style={{
                background: `linear-gradient(90deg, ${levelAccent}99, ${levelAccent})`,
                boxShadow: `0 0 10px ${levelAccent}80`,
              }}
            />
          </div>
          <div className="flex justify-between">
            <span className="text-[10px] text-zinc-500 font-game">{current} / {needed} XP</span>
            <span className="text-[10px] font-game" style={{ color: levelAccent }}>
              {loading ? "..." : `${totalScore} total XP`}
            </span>
          </div>
        </motion.div>

        {/* Stats grid */}
        {loading ? (
          <div className="flex flex-col items-center gap-3 py-8">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
              className="w-8 h-8 rounded-full border-2 border-pink-500 border-t-transparent"
            />
            <p className="text-zinc-500 font-game text-xs tracking-widest">LOADING STATS...</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 w-full">
              <StatCard icon={<Coins size={16} />} label="$Squad Balance" value={squadBalance.toLocaleString()} accent="#ec4899" delay={0.3} />
              <StatCard icon={<Swords size={16} />} label="Games Played" value={gamesPlayed} accent="#60a5fa" delay={0.35} />
              <StatCard icon={<Trophy size={16} />} label="Wins" value={wins} accent="#facc15" delay={0.4} />
              <StatCard icon={<Skull size={16} />} label="Losses" value={losses} accent="#f87171" delay={0.45} />
            </div>

            {/* Win rate */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, type: "spring", stiffness: 200 }}
              className="w-full rounded-2xl border p-5"
              style={{
                borderColor: winRate >= 50 ? "rgba(52,211,153,0.4)" : "rgba(248,113,113,0.3)",
                background: "rgba(10,5,25,0.7)",
              }}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <TrendingUp size={16} className={winRate >= 50 ? "text-emerald-400" : "text-rose-400"} />
                  <span className="font-game tracking-widest text-xs text-zinc-400">WIN RATE</span>
                </div>
                <span
                  className="font-game text-3xl font-black"
                  style={{ color: winRate >= 50 ? "#34d399" : "#f87171" }}
                >
                  {winRate}%
                </span>
              </div>
              <div
                className="relative h-3 rounded-full overflow-hidden mb-2"
                style={{ background: "rgba(30,20,50,0.8)", border: "1px solid rgba(255,255,255,0.08)" }}
              >
                <motion.div
                  className="absolute left-0 top-0 h-full rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${winRate}%` }}
                  transition={{ delay: 0.7, duration: 1, ease: "easeOut" }}
                  style={{
                    background: winRate >= 50
                      ? "linear-gradient(90deg, #34d39980, #34d399)"
                      : "linear-gradient(90deg, #f8717180, #f87171)",
                    boxShadow: winRate >= 50 ? "0 0 10px rgba(52,211,153,0.6)" : "0 0 10px rgba(248,113,113,0.5)",
                  }}
                />
              </div>
              <div className="flex justify-between">
                <span className="text-[10px] text-zinc-500 font-game">{wins}W — {losses}L</span>
                <span className="text-[10px] text-zinc-500 font-game">{gamesPlayed} games total</span>
              </div>
            </motion.div>
          </>
        )}

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
          className="flex gap-3 w-full"
        >
          <Link href="/battle" className="flex-1">
            <motion.button
              whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
              className="w-full font-game tracking-widest bg-pink-600 hover:bg-pink-500 text-white py-3 rounded-xl text-base shadow-[0_0_18px_rgba(236,72,153,0.4)] transition-colors"
            >
              PLAY BATTLE
            </motion.button>
          </Link>
          <Link href="/leaderboard" className="flex-1">
            <motion.button
              whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
              className="w-full font-game tracking-widest bg-zinc-800 border border-zinc-600 hover:border-yellow-500 text-zinc-300 hover:text-yellow-400 py-3 rounded-xl text-base transition-colors"
            >
              LEADERBOARD
            </motion.button>
          </Link>
        </motion.div>
      </div>
    </div>
  );
}
