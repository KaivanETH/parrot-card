import { useState } from "react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Filter } from "lucide-react";
import { ALL_CARDS, Tier } from "@/data/cards";
import GameCard from "@/components/GameCard";

const TIER_FILTERS: { label: string; value: Tier | "all" }[] = [
  { label: "All", value: "all" },
  { label: "Legendary", value: "legendary" },
  { label: "Rare", value: "rare" },
  { label: "Uncommon", value: "uncommon" },
  { label: "Common", value: "common" },
];

const TIER_FILTER_STYLES: Record<string, string> = {
  all: "bg-pink-600 text-white border-pink-500",
  legendary: "bg-yellow-900/60 text-yellow-300 border-yellow-500",
  rare: "bg-blue-900/60 text-blue-300 border-blue-500",
  uncommon: "bg-emerald-900/60 text-emerald-300 border-emerald-500",
  common: "bg-zinc-800 text-zinc-300 border-zinc-600",
};

const TIER_FILTER_INACTIVE: Record<string, string> = {
  all: "bg-transparent text-zinc-400 border-zinc-700 hover:border-pink-500",
  legendary: "bg-transparent text-zinc-400 border-zinc-700 hover:border-yellow-500",
  rare: "bg-transparent text-zinc-400 border-zinc-700 hover:border-blue-500",
  uncommon: "bg-transparent text-zinc-400 border-zinc-700 hover:border-emerald-500",
  common: "bg-transparent text-zinc-400 border-zinc-700 hover:border-zinc-400",
};

export default function Collection() {
  const [activeTier, setActiveTier] = useState<Tier | "all">("all");

  const filtered =
    activeTier === "all"
      ? ALL_CARDS
      : ALL_CARDS.filter((c) => c.tier === activeTier);

  const counts = {
    all: ALL_CARDS.length,
    legendary: ALL_CARDS.filter((c) => c.tier === "legendary").length,
    rare: ALL_CARDS.filter((c) => c.tier === "rare").length,
    uncommon: ALL_CARDS.filter((c) => c.tier === "uncommon").length,
    common: ALL_CARDS.filter((c) => c.tier === "common").length,
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-background/80 backdrop-blur-md border-b border-border px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/">
              <button
                data-testid="button-back-home"
                className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors"
              >
                <ArrowLeft size={18} />
                <span className="text-sm">Back</span>
              </button>
            </Link>
            <div>
              <h1 className="font-game text-2xl text-white tracking-widest">CARD COLLECTION</h1>
              <p className="text-xs text-zinc-500">{filtered.length} cards</p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-zinc-400">
            <Filter size={16} />
            <span className="text-xs font-medium uppercase tracking-wider">Filter</span>
          </div>
        </div>

        {/* Tier filter pills */}
        <div className="max-w-7xl mx-auto mt-3 flex gap-2 flex-wrap">
          {TIER_FILTERS.map((f) => (
            <button
              key={f.value}
              data-testid={`filter-tier-${f.value}`}
              onClick={() => setActiveTier(f.value)}
              className={[
                "border rounded-full px-3 py-1 text-xs font-bold font-game tracking-wider transition-all duration-200",
                activeTier === f.value
                  ? TIER_FILTER_STYLES[f.value]
                  : TIER_FILTER_INACTIVE[f.value],
              ].join(" ")}
            >
              {f.label} ({counts[f.value]})
            </button>
          ))}
        </div>
      </div>

      {/* Cards grid */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTier}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4"
          >
            {filtered.map((card, i) => (
              <motion.div
                key={card.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.02, duration: 0.2 }}
              >
                <GameCard card={card} compact />
              </motion.div>
            ))}
          </motion.div>
        </AnimatePresence>

        {filtered.length === 0 && (
          <div className="text-center py-24 text-zinc-500">
            <p className="font-game text-2xl mb-2">NO CARDS FOUND</p>
            <p className="text-sm">Try selecting a different tier</p>
          </div>
        )}
      </div>
    </div>
  );
}
