import { useState, useEffect } from "react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Zap, Coins, Trophy, Swords, Skull, TrendingUp, Star, User, Lock, ShieldCheck, ShieldOff } from "lucide-react";
import { getHandle, subscribeLeaderboard, LeaderboardEntry, checkHandlePIN, verifyPINForHandle, setPINForHandle } from "@/lib/leaderboard";
import { PinModal } from "@/components/PinModal";

// ── Level system ──────────────────────────────────────────────────────────────
function getPlayerLevel(totalScore: number): { level: number; current: number; needed: number } {
  let level = 1;
  let xpForNext = 100;
  let cumulative = 0;
  while (totalScore >= cumulative + xpForNext && level < 50) {
    cumulative += xpForNext;
    level++;
    xpForNext += 50 * level;
  }
  return { level, current: totalScore - cumulative, needed: xpForNext };
}

const LEVEL_TITLES: Record<number, string> = {
  1: "Hatchling", 2: "Featherling", 3: "Nestling", 4: "Fledgling",
  5: "Squawker", 6: "Percher", 7: "Duelist", 8: "Brawler",
  9: "Veteran", 10: "Champion", 11: "Elite", 12: "Master",
  13: "Grandmaster", 14: "Legend", 15: "Parrot King",
};
function getLevelTitle(level: number) {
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

// ── Achievements ──────────────────────────────────────────────────────────────
interface Achievement {
  id: string;
  emoji: string;
  label: string;
  desc: string;
  unlocked: boolean;
  color: string;
}

function getAchievements(entry: LeaderboardEntry | null, level: number): Achievement[] {
  const wins = entry?.wins ?? 0;
  const losses = entry?.losses ?? 0;
  const gamesPlayed = entry?.gamesPlayed ?? 0;
  const squadBalance = entry?.squadBalance ?? 0;
  const winRate = wins + losses >= 10 ? Math.round((wins / (wins + losses)) * 100) : 0;

  return [
    {
      id: "first_game", emoji: "🐣", label: "First Steps",
      desc: "Play your first battle",
      unlocked: gamesPlayed >= 1, color: "#a78bfa",
    },
    {
      id: "first_win", emoji: "🏆", label: "First Victory",
      desc: "Win your first battle",
      unlocked: wins >= 1, color: "#facc15",
    },
    {
      id: "5_wins", emoji: "🔥", label: "On Fire",
      desc: "Win 5 battles",
      unlocked: wins >= 5, color: "#f97316",
    },
    {
      id: "10_games", emoji: "⚔️", label: "Battle Hardened",
      desc: "Play 10 battles",
      unlocked: gamesPlayed >= 10, color: "#60a5fa",
    },
    {
      id: "sharpshooter", emoji: "🎯", label: "Sharpshooter",
      desc: "60%+ win rate (min 10 games)",
      unlocked: winRate >= 60 && gamesPlayed >= 10, color: "#34d399",
    },
    {
      id: "25_wins", emoji: "👑", label: "Dominator",
      desc: "Win 25 battles",
      unlocked: wins >= 25, color: "#facc15",
    },
    {
      id: "squad_rich", emoji: "💰", label: "Squad Rich",
      desc: "Earn 100 $Squad tokens",
      unlocked: squadBalance >= 100, color: "#ec4899",
    },
    {
      id: "50_games", emoji: "⚡", label: "Relentless",
      desc: "Play 50 battles",
      unlocked: gamesPlayed >= 50, color: "#a78bfa",
    },
    {
      id: "lose_veteran", emoji: "💀", label: "Never Quit",
      desc: "Suffer 10 losses",
      unlocked: losses >= 10, color: "#f87171",
    },
    {
      id: "50_wins", emoji: "⭐", label: "Legend",
      desc: "Win 50 battles",
      unlocked: wins >= 50, color: "#f59e0b",
    },
    {
      id: "level_10", emoji: "🌟", label: "Parrot King",
      desc: "Reach level 10",
      unlocked: level >= 10, color: "#facc15",
    },
    {
      id: "perfect", emoji: "🦜", label: "Flawless",
      desc: "80%+ win rate (min 20 games)",
      unlocked: wins + losses >= 20 && Math.round((wins / (wins + losses)) * 100) >= 80, color: "#ec4899",
    },
  ];
}

// ── Stat card ─────────────────────────────────────────────────────────────────
function StatCard({
  icon, label, value, accent, delay = 0,
}: {
  icon: React.ReactNode; label: string; value: string | number; accent: string; delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, type: "spring", stiffness: 200 }}
      className="rounded-2xl border p-3 sm:p-4 flex flex-col gap-1.5"
      style={{ borderColor: `${accent}40`, background: `linear-gradient(135deg, ${accent}0d 0%, rgba(10,5,25,0.85) 100%)` }}
    >
      <div className="flex items-center gap-1.5">
        <span style={{ color: accent }}>{icon}</span>
        <span className="text-[9px] sm:text-[10px] font-game tracking-widest text-zinc-500 uppercase">{label}</span>
      </div>
      <p className="text-xl sm:text-2xl font-black font-game leading-none" style={{ color: accent }}>{value}</p>
    </motion.div>
  );
}

// ── Achievement badge ─────────────────────────────────────────────────────────
function AchievementBadge({ achievement, delay }: { achievement: Achievement; delay: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay, type: "spring", stiffness: 260 }}
      className="relative flex flex-col items-center gap-1 p-2 sm:p-3 rounded-xl border transition-all"
      style={{
        borderColor: achievement.unlocked ? `${achievement.color}50` : "rgba(63,63,70,0.5)",
        background: achievement.unlocked
          ? `linear-gradient(135deg, ${achievement.color}15 0%, rgba(10,5,25,0.9) 100%)`
          : "rgba(10,5,25,0.5)",
        opacity: achievement.unlocked ? 1 : 0.45,
      }}
      title={achievement.desc}
    >
      {/* Locked overlay */}
      {!achievement.unlocked && (
        <div className="absolute inset-0 flex items-center justify-center rounded-xl z-10">
          <Lock size={14} className="text-zinc-600" />
        </div>
      )}

      {/* Glow ring when unlocked */}
      {achievement.unlocked && (
        <motion.div
          className="absolute inset-0 rounded-xl pointer-events-none"
          animate={{ opacity: [0, 0.4, 0] }}
          transition={{ repeat: Infinity, duration: 2.5, ease: "easeInOut" }}
          style={{ boxShadow: `inset 0 0 12px ${achievement.color}40` }}
        />
      )}

      <span className={`text-xl sm:text-2xl leading-none ${!achievement.unlocked ? "grayscale" : ""}`}>
        {achievement.emoji}
      </span>
      <span
        className="text-[8px] sm:text-[9px] font-game tracking-wide text-center leading-tight"
        style={{ color: achievement.unlocked ? achievement.color : "#52525b" }}
      >
        {achievement.label}
      </span>
    </motion.div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────
export default function Profile() {
  const handle = getHandle();
  const [entry, setEntry] = useState<LeaderboardEntry | null>(null);
  const [rank, setRank] = useState(-1);
  const [loading, setLoading] = useState(true);

  // ── PIN management ──
  const [pinStatus, setPinStatus] = useState<"loading" | "set" | "none">("loading");
  const [pinModal, setPinModal] = useState<"set" | "change-verify" | "change-create" | null>(null);
  const [pinLoading, setPinLoading] = useState(false);
  const [pinError, setPinError] = useState("");

  useEffect(() => {
    if (!handle) { setLoading(false); setPinStatus("none"); return; }
    checkHandlePIN(handle).then(({ hasPIN }) => setPinStatus(hasPIN ? "set" : "none"));
    const unsub = subscribeLeaderboard((entries, isLoading) => {
      setLoading(isLoading);
      if (!isLoading) {
        const found = entries.find(e => e.handle.toLowerCase() === handle.toLowerCase());
        setEntry(found ?? null);
        const idx = entries.findIndex(e => e.handle.toLowerCase() === handle.toLowerCase());
        setRank(idx >= 0 ? idx + 1 : -1);
      }
    });
    return unsub;
  }, [handle]);

  const handlePinSuccess = async (pin: string) => {
    if (!handle || !pinModal) return;
    setPinLoading(true);
    setPinError("");
    try {
      if (pinModal === "set") {
        await setPINForHandle(handle, pin);
        setPinStatus("set");
        setPinModal(null);
      } else if (pinModal === "change-verify") {
        const ok = await verifyPINForHandle(handle, pin);
        if (!ok) { setPinError("Wrong PIN — try again"); setPinLoading(false); return; }
        setPinModal("change-create");
      } else if (pinModal === "change-create") {
        await setPINForHandle(handle, pin);
        setPinStatus("set");
        setPinModal(null);
      }
    } catch {
      setPinError("Something went wrong. Try again.");
    }
    setPinLoading(false);
  };

  if (!handle) {
    return (
      <div
        className="min-h-screen flex flex-col items-center justify-center gap-6 p-8"
        style={{ background: "radial-gradient(ellipse at center, rgba(80,20,140,0.25) 0%, hsl(260 25% 6%) 70%)" }}
      >
        <User size={56} className="text-zinc-600" />
        <div className="text-center">
          <h2 className="font-game text-2xl sm:text-3xl text-zinc-300 mb-2">No Profile Yet</h2>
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
  const achievements = getAchievements(entry, level);
  const unlockedCount = achievements.filter(a => a.unlocked).length;

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ background: "radial-gradient(ellipse at 50% 0%, rgba(80,20,140,0.3) 0%, hsl(260 25% 6%) 60%)" }}
    >
      {/* Nav */}
      <div className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 border-b border-zinc-800/60">
        <Link href="/">
          <motion.button
            whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
            className="flex items-center gap-1.5 text-zinc-400 hover:text-white transition-colors text-xs sm:text-sm font-game tracking-widest"
          >
            <ArrowLeft size={14} /> HOME
          </motion.button>
        </Link>
        <span className="font-game tracking-[0.2em] text-zinc-500 text-[10px] sm:text-xs">PLAYER PROFILE</span>
        <Link href="/leaderboard">
          <motion.button
            whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
            className="flex items-center gap-1 text-yellow-400 hover:text-yellow-300 text-[10px] sm:text-xs font-game tracking-widest transition-colors"
          >
            <Trophy size={12} /> RANKS
          </motion.button>
        </Link>
      </div>

      <div className="flex-1 flex flex-col items-center px-3 sm:px-4 py-6 sm:py-8 gap-5 sm:gap-6 max-w-lg mx-auto w-full">

        {/* Avatar + identity */}
        <motion.div
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 180 }}
          className="flex flex-col items-center gap-3"
        >
          <div
            className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-full flex items-center justify-center border-4 shadow-lg"
            style={{ borderColor: levelAccent, background: levelGlow, boxShadow: `0 0 28px ${levelAccent}60` }}
          >
            <span className="font-game text-3xl sm:text-4xl font-black" style={{ color: levelAccent }}>{initial}</span>
            <div
              className="absolute -bottom-2 -right-2 w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center border-2"
              style={{ background: "hsl(260 25% 8%)", borderColor: levelAccent }}
            >
              <Star size={11} style={{ color: levelAccent }} fill={levelAccent} />
            </div>
          </div>
          <div className="text-center">
            <h1 className="font-game text-2xl sm:text-3xl tracking-widest" style={{ color: levelAccent, textShadow: `0 0 20px ${levelAccent}80` }}>
              {handle}
            </h1>
            <p className="text-zinc-400 text-xs sm:text-sm mt-0.5 font-game tracking-widest">{getLevelTitle(level)}</p>
            {rank > 0 && (
              <p className="text-yellow-400 text-[10px] sm:text-xs mt-1 font-game">🏆 Global Rank #{rank}</p>
            )}
            {/* PIN status badge */}
            <motion.button
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.4 }}
              onClick={() => { setPinError(""); setPinModal(pinStatus === "set" ? "change-verify" : "set"); }}
              className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[10px] font-game tracking-wider transition-all hover:scale-105"
              style={pinStatus === "set"
                ? { borderColor: "rgba(52,211,153,0.5)", background: "rgba(52,211,153,0.08)", color: "#34d399" }
                : pinStatus === "none"
                ? { borderColor: "rgba(251,146,60,0.45)", background: "rgba(251,146,60,0.06)", color: "#fb923c" }
                : { borderColor: "rgba(100,70,160,0.3)", background: "transparent", color: "#52525b" }
              }
            >
              {pinStatus === "set"
                ? <><ShieldCheck size={11} /> PIN PROTECTED</>
                : pinStatus === "none"
                ? <><ShieldOff size={11} /> NO PIN — TAP TO SECURE</>
                : <><Lock size={11} /> CHECKING…</>
              }
            </motion.button>
          </div>
        </motion.div>

        {/* Level + XP bar */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
          className="w-full rounded-2xl border p-4 sm:p-5"
          style={{ borderColor: `${levelAccent}40`, background: "rgba(10,5,25,0.7)" }}
        >
          <div className="flex items-center justify-between mb-2.5">
            <div className="flex items-center gap-2">
              <Zap size={15} style={{ color: levelAccent }} />
              <span className="font-game tracking-widest text-[10px] text-zinc-400">LEVEL</span>
            </div>
            <span className="font-game text-xl sm:text-2xl font-black" style={{ color: levelAccent }}>{level}</span>
          </div>
          <div
            className="relative h-2.5 sm:h-3 rounded-full overflow-hidden mb-2"
            style={{ background: "rgba(30,20,50,0.8)", border: "1px solid rgba(255,255,255,0.08)" }}
          >
            <motion.div
              className="absolute left-0 top-0 h-full rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${progressPct}%` }}
              transition={{ delay: 0.5, duration: 1, ease: "easeOut" }}
              style={{ background: `linear-gradient(90deg, ${levelAccent}99, ${levelAccent})`, boxShadow: `0 0 10px ${levelAccent}80` }}
            />
          </div>
          <div className="flex justify-between">
            <span className="text-[9px] text-zinc-500 font-game">{current} / {needed} XP</span>
            <span className="text-[9px] font-game" style={{ color: levelAccent }}>{loading ? "..." : `${totalScore} total XP`}</span>
          </div>
        </motion.div>

        {/* Stats grid */}
        {loading ? (
          <div className="flex flex-col items-center gap-3 py-6">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
              className="w-7 h-7 rounded-full border-2 border-pink-500 border-t-transparent"
            />
            <p className="text-zinc-500 font-game text-[10px] tracking-widest">LOADING STATS...</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3 w-full">
              <StatCard icon={<Coins size={14} />} label="$Squad Balance" value={squadBalance.toLocaleString()} accent="#ec4899" delay={0.3} />
              <StatCard icon={<Swords size={14} />} label="Games Played" value={gamesPlayed} accent="#60a5fa" delay={0.35} />
              <StatCard icon={<Trophy size={14} />} label="Wins" value={wins} accent="#facc15" delay={0.4} />
              <StatCard icon={<Skull size={14} />} label="Losses" value={losses} accent="#f87171" delay={0.45} />
            </div>

            {/* Win rate */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, type: "spring", stiffness: 200 }}
              className="w-full rounded-2xl border p-4 sm:p-5"
              style={{
                borderColor: winRate >= 50 ? "rgba(52,211,153,0.4)" : "rgba(248,113,113,0.3)",
                background: "rgba(10,5,25,0.7)",
              }}
            >
              <div className="flex items-center justify-between mb-2.5">
                <div className="flex items-center gap-2">
                  <TrendingUp size={15} className={winRate >= 50 ? "text-emerald-400" : "text-rose-400"} />
                  <span className="font-game tracking-widest text-[10px] text-zinc-400">WIN RATE</span>
                </div>
                <span className="font-game text-2xl sm:text-3xl font-black" style={{ color: winRate >= 50 ? "#34d399" : "#f87171" }}>
                  {winRate}%
                </span>
              </div>
              <div
                className="relative h-2.5 sm:h-3 rounded-full overflow-hidden mb-2"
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
                <span className="text-[9px] text-zinc-500 font-game">{wins}W — {losses}L</span>
                <span className="text-[9px] text-zinc-500 font-game">{gamesPlayed} games total</span>
              </div>
            </motion.div>

            {/* Achievements */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6, type: "spring", stiffness: 200 }}
              className="w-full"
            >
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-game tracking-widest text-xs sm:text-sm text-zinc-400">ACHIEVEMENTS</h2>
                <span className="font-game text-[10px] text-zinc-500">
                  {unlockedCount} / {achievements.length}
                  <span className="ml-1" style={{ color: unlockedCount === achievements.length ? "#facc15" : "#52525b" }}>
                    {unlockedCount === achievements.length ? "★ ALL UNLOCKED" : ""}
                  </span>
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
                {achievements.map((a, i) => (
                  <AchievementBadge key={a.id} achievement={a} delay={0.65 + i * 0.04} />
                ))}
              </div>
            </motion.div>
          </>
        )}

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="flex gap-2.5 sm:gap-3 w-full pb-4"
        >
          <Link href="/battle" className="flex-1">
            <motion.button
              whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
              className="w-full font-game tracking-widest bg-pink-600 hover:bg-pink-500 text-white py-3 rounded-xl text-sm sm:text-base shadow-[0_0_18px_rgba(236,72,153,0.4)] transition-colors"
            >
              PLAY BATTLE
            </motion.button>
          </Link>
          <Link href="/leaderboard" className="flex-1">
            <motion.button
              whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
              className="w-full font-game tracking-widest bg-zinc-800 border border-zinc-600 hover:border-yellow-500 text-zinc-300 hover:text-yellow-400 py-3 rounded-xl text-sm sm:text-base transition-colors"
            >
              LEADERBOARD
            </motion.button>
          </Link>
        </motion.div>
      </div>

      {/* ── PIN Modal ── */}
      <AnimatePresence>
        {pinModal && (
          <PinModal
            key={pinModal}
            mode={pinModal === "change-create" ? "create" : pinModal === "change-verify" ? "verify" : "create"}
            handle={handle}
            loading={pinLoading}
            error={pinError}
            onSuccess={handlePinSuccess}
            onCancel={() => { setPinModal(null); setPinError(""); }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
