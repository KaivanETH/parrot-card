import { Link } from "wouter";
import { motion } from "framer-motion";
import { Swords, BookOpen, Trophy, Zap } from "lucide-react";
import { ALL_CARDS } from "@/data/cards";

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

export default function Home() {
  const basePath = import.meta.env.BASE_URL;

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
      <header className="relative z-10 flex items-center justify-between px-8 pt-6">
        <div className="flex items-center gap-2">
          <Zap className="text-pink-500" size={20} />
          <span className="text-sm text-zinc-400 font-medium">10K Squad Universe</span>
        </div>
        <div className="flex items-center gap-1 bg-zinc-800/60 border border-zinc-700 rounded-full px-3 py-1.5">
          <Trophy size={14} className="text-yellow-400" />
          <span className="text-xs text-zinc-300 font-medium">Season 1</span>
        </div>
      </header>

      {/* Hero section */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 py-12 gap-10">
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
          className="flex flex-col sm:flex-row gap-4 w-full max-w-md"
        >
          <Link href="/deck-builder" className="flex-1">
            <motion.button
              data-testid="button-play-battle"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className="w-full flex items-center justify-center gap-3 bg-pink-600 hover:bg-pink-500 text-white font-game tracking-widest text-xl py-4 px-8 rounded-xl transition-colors duration-200"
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
      <footer className="relative z-10 pb-4 text-center">
        <p className="text-xs text-zinc-600">The 10K Squad — Parrot Card Battle Game</p>
      </footer>
    </div>
  );
}
