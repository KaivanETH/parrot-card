import { useState, useEffect } from "react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Swords, BookOpen, Trophy, Zap, User } from "lucide-react";
import { ALL_CARDS } from "@/data/cards";
import { getHandle, saveHandle } from "@/lib/leaderboard";

const FEATURED_CARDS = [
  ALL_CARDS.find((c) => c.id === "4-legendary"),
  ALL_CARDS.find((c) => c.id === "7-legendary"),
  ALL_CARDS.find((c) => c.id === "5-rare"),
  ALL_CARDS.find((c) => c.id === "8-rare"),
  ALL_CARDS.find((c) => c.id === "1-legendary"),
].filter(Boolean);

const TIER_BORDER: Record<string, string> = {
  legendary: "border-yellow-400 shadow-[0_0_20px_rgba(250,204,21,0.6)]",
  rare: "border-blue-400 shadow-[0_0_14px_rgba(96,165,250,0.5)]",
  uncommon: "border-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.4)]",
  common: "border-zinc-600",
};

const XIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.73-8.835L1.254 2.25H8.08l4.259 5.63zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

const DiscordIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
    <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
  </svg>
);

export default function Home() {
  const basePath = import.meta.env.BASE_URL;
  const [handle, setHandle] = useState(getHandle);
  const [showHandlePrompt, setShowHandlePrompt] = useState(false);
  const [inputVal, setInputVal] = useState("");

  useEffect(() => {
    if (!getHandle()) setShowHandlePrompt(true);
  }, []);

  const handleSave = () => {
    if (!inputVal.trim()) return;
    saveHandle(inputVal);
    setHandle(getHandle());
    setShowHandlePrompt(false);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col overflow-hidden relative">
      {/* Decorative grid background */}
      <div
        className="absolute inset-0 opacity-10 pointer-events-none"
        style={{
          backgroundImage:
            "linear-gradient(rgba(168,85,247,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(168,85,247,0.4) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />

      {/* Glow blobs */}
      <div className="absolute top-[-100px] left-1/4 w-96 h-96 bg-pink-600 rounded-full opacity-10 blur-3xl pointer-events-none" />
      <div className="absolute bottom-[-80px] right-1/4 w-96 h-96 bg-violet-600 rounded-full opacity-10 blur-3xl pointer-events-none" />

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between px-6 pt-5 pb-2">
        <div className="flex items-center gap-2">
          <Zap className="text-pink-500" size={18} />
          <span className="text-sm text-zinc-400 font-medium">10K Squad Universe</span>
        </div>

        {/* Social links — The 10K Squad */}
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-zinc-600 font-game tracking-widest hidden sm:block">THE 10K SQUAD</span>
          <a
            href="https://x.com/the10kSquad"
            target="_blank"
            rel="noopener noreferrer"
            title="@the10kSquad on X"
          >
            <motion.div
              whileHover={{ scale: 1.15 }}
              whileTap={{ scale: 0.9 }}
              className="flex items-center gap-1.5 bg-zinc-900 border border-zinc-700 hover:border-pink-500 hover:text-white text-zinc-400 rounded-xl px-3 py-1.5 transition-all duration-200"
            >
              <XIcon />
              <span className="text-[10px] font-bold tracking-wider">@the10kSquad</span>
            </motion.div>
          </a>
          <a
            href="https://discord.gg/Fa5mC6zbx"
            target="_blank"
            rel="noopener noreferrer"
            title="Discord"
          >
            <motion.div
              whileHover={{ scale: 1.15 }}
              whileTap={{ scale: 0.9 }}
              className="flex items-center gap-1.5 bg-zinc-900 border border-zinc-700 hover:border-indigo-400 hover:text-white text-zinc-400 rounded-xl px-3 py-1.5 transition-all duration-200"
            >
              <DiscordIcon />
              <span className="text-[10px] font-bold tracking-wider hidden sm:block">Discord</span>
            </motion.div>
          </a>
          <Link href="/leaderboard">
            <motion.div
              whileHover={{ scale: 1.08 }}
              className="flex items-center gap-1.5 bg-zinc-900 border border-zinc-700 hover:border-yellow-400 text-zinc-400 hover:text-yellow-400 rounded-xl px-3 py-1.5 cursor-pointer transition-all duration-200"
            >
              <Trophy size={14} />
              <span className="text-[10px] font-bold tracking-wider font-game">RANKS</span>
            </motion.div>
          </Link>
          <Link href="/profile">
            <motion.div
              whileHover={{ scale: 1.08 }}
              className="flex items-center gap-1.5 bg-zinc-900 border border-zinc-700 hover:border-violet-400 text-zinc-400 hover:text-violet-400 rounded-xl px-3 py-1.5 cursor-pointer transition-all duration-200"
            >
              <User size={14} />
              <span className="text-[10px] font-bold tracking-wider font-game hidden sm:block">PROFILE</span>
            </motion.div>
          </Link>
        </div>
      </header>

      {/* X handle prompt banner */}
      <AnimatePresence>
        {showHandlePrompt && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="relative z-10 mx-6 mt-2 rounded-xl border px-4 py-3 flex items-center gap-3"
            style={{
              borderColor: "rgba(168,85,247,0.4)",
              background: "linear-gradient(135deg, rgba(88,28,135,0.4) 0%, rgba(30,10,60,0.6) 100%)",
              backdropFilter: "blur(8px)",
            }}
          >
            <XIcon />
            <span className="text-zinc-400 text-xs shrink-0">Set your X handle for the leaderboard:</span>
            <div className="relative flex-1 max-w-[200px]">
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400 text-xs font-bold">@</span>
              <input
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value.replace(/^@+/, ""))}
                onKeyDown={(e) => e.key === "Enter" && handleSave()}
                placeholder="yourhandle"
                className="w-full pl-6 pr-2 py-1.5 bg-zinc-900/70 border border-zinc-700 rounded-lg text-white text-xs focus:outline-none focus:border-pink-500 placeholder-zinc-600 transition-colors"
              />
            </div>
            <motion.button
              whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
              onClick={handleSave}
              className="bg-pink-600 hover:bg-pink-500 text-white font-game text-[10px] px-3 py-1.5 rounded-lg tracking-wider border border-pink-400 transition-colors shrink-0"
            >
              SAVE
            </motion.button>
            <button onClick={() => setShowHandlePrompt(false)} className="text-zinc-600 hover:text-zinc-400 text-xs ml-auto shrink-0">✕</button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hero section */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 py-8 gap-8">
        {/* Title */}
        <motion.div
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="text-center"
        >
          <motion.h1
            className="font-game text-7xl md:text-9xl text-white tracking-widest leading-none"
            style={{
              textShadow:
                "0 0 30px rgba(236,72,153,0.8), 0 0 60px rgba(168,85,247,0.4), 4px 4px 0px #7c3aed",
            }}
          >
            PARROT
          </motion.h1>
          <motion.h1
            className="font-game text-7xl md:text-9xl tracking-widest leading-none"
            style={{
              background: "linear-gradient(135deg, #ec4899, #a855f7, #3b82f6)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
              textShadow: "none",
              filter: "drop-shadow(0 0 20px rgba(236,72,153,0.5))",
            }}
          >
            CARD
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3, duration: 0.5 }}
            className="text-zinc-400 mt-3 text-sm tracking-widest uppercase font-medium"
          >
            Powered by The 10K Squad — Monad Network
          </motion.p>

          {/* Show X handle if set */}
          {handle && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="mt-2 text-pink-400 text-xs font-bold"
            >
              Playing as {handle} ·{" "}
              <button onClick={() => { setInputVal(""); setShowHandlePrompt(true); }} className="text-zinc-600 hover:text-zinc-400 underline transition-colors">change</button>
            </motion.p>
          )}
        </motion.div>

        {/* Featured cards fan */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.6 }}
          className="flex items-end justify-center gap-2 md:gap-3"
        >
          {FEATURED_CARDS.map((card, i) => {
            const totalCards = FEATURED_CARDS.length;
            const center = Math.floor(totalCards / 2);
            const offset = i - center;
            const rotate = offset * 8;
            const translateY = Math.abs(offset) * 12;
            const imgSrc = `${basePath}characters/${card!.image.replace("/characters/", "")}`;

            return (
              <motion.div
                key={card!.id}
                initial={{ opacity: 0, y: 50 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 * i, duration: 0.5 }}
                whileHover={{ scale: 1.08, rotate: 0, y: -12, zIndex: 50 }}
                style={{ rotate: `${rotate}deg`, translateY: `${translateY}px`, zIndex: i === center ? 10 : 5 - Math.abs(offset) }}
                className="relative"
              >
                <div
                  className={`w-28 md:w-36 h-40 md:h-52 rounded-xl border-2 overflow-hidden bg-gradient-to-b from-zinc-800 to-zinc-900 ${TIER_BORDER[card!.tier]}`}
                >
                  <img
                    src={imgSrc}
                    alt={card!.name}
                    className="w-full h-full object-contain p-1"
                  />
                </div>
                {card!.tier === "legendary" && (
                  <div className="absolute inset-0 rounded-xl pointer-events-none"
                    style={{ background: "linear-gradient(135deg, rgba(250,204,21,0.12) 0%, transparent 60%)" }} />
                )}
              </motion.div>
            );
          })}
        </motion.div>

        {/* CTA Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.5 }}
          className="flex flex-col sm:flex-row gap-3 w-full max-w-md"
        >
          <Link href="/deck-builder" className="flex-1">
            <motion.button
              data-testid="button-play-battle"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className="w-full flex items-center justify-center gap-3 bg-pink-600 hover:bg-pink-500 text-white font-game tracking-widest text-xl py-4 px-8 rounded-xl transition-colors duration-200 whitespace-nowrap"
              style={{ boxShadow: "0 0 24px rgba(236,72,153,0.5), 0 4px 0 #9d174d" }}
            >
              <Swords size={22} />
              PLAY BATTLE
            </motion.button>
          </Link>
          <Link href="/collection" className="flex-1">
            <motion.button
              data-testid="button-my-collection"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className="w-full flex items-center justify-center gap-3 bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-white font-game tracking-widest text-xl py-4 px-8 rounded-xl transition-colors duration-200"
            >
              <BookOpen size={22} />
              COLLECTION
            </motion.button>
          </Link>
          <Link href="/leaderboard">
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className="w-full sm:w-auto flex items-center justify-center gap-2 bg-zinc-900 hover:bg-zinc-800 border border-yellow-500/40 hover:border-yellow-400 text-yellow-400 font-game tracking-widest text-xl py-4 px-6 rounded-xl transition-all duration-200"
              style={{ boxShadow: "0 0 14px rgba(250,204,21,0.15)" }}
            >
              <Trophy size={20} />
            </motion.button>
          </Link>
        </motion.div>

        {/* Stats row */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
          className="flex items-center gap-8 text-center"
        >
          {[
            { label: "Total Cards", value: "32" },
            { label: "Characters", value: "8" },
            { label: "Tiers", value: "4" },
          ].map((stat) => (
            <div key={stat.label}>
              <p className="font-game text-2xl text-pink-400">{stat.value}</p>
              <p className="text-xs text-zinc-500 uppercase tracking-wider">{stat.label}</p>
            </div>
          ))}
        </motion.div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 pb-4 px-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <a
            href="https://x.com/the10kSquad"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-zinc-600 hover:text-zinc-400 transition-colors text-xs"
          >
            <XIcon />
            <span>@the10kSquad</span>
          </a>
          <a
            href="https://discord.gg/Fa5mC6zbx"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-zinc-600 hover:text-indigo-400 transition-colors text-xs"
          >
            <DiscordIcon />
            <span>Discord</span>
          </a>
        </div>
        <p className="text-xs text-zinc-700">The 10K Squad — Parrot Card Battle</p>
      </footer>
    </div>
  );
}
