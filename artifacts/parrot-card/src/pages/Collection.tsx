import { useState } from "react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft, Filter, X, Zap, Shield, Wind, Heart,
  Swords, Star, Search,
} from "lucide-react";
import { ALL_CARDS, Tier, CardData } from "@/data/cards";
import { getBoardStats, MANA_COST } from "@/data/deckGameLogic";

// ─── Constants ────────────────────────────────────────────────────────────────
const TIER_PILL_ACTIVE: Record<string, string> = {
  all: "bg-pink-600 text-white border-pink-500 shadow-[0_0_12px_rgba(236,72,153,0.5)]",
  legendary: "bg-yellow-900/80 text-yellow-300 border-yellow-500 shadow-[0_0_12px_rgba(250,204,21,0.4)]",
  rare: "bg-blue-900/80 text-blue-300 border-blue-500 shadow-[0_0_12px_rgba(96,165,250,0.4)]",
  uncommon: "bg-emerald-900/80 text-emerald-300 border-emerald-500 shadow-[0_0_12px_rgba(52,211,153,0.4)]",
  common: "bg-zinc-700 text-zinc-200 border-zinc-500",
};
const TIER_PILL_INACTIVE: Record<string, string> = {
  all: "bg-transparent text-zinc-400 border-zinc-700 hover:border-pink-500",
  legendary: "bg-transparent text-zinc-500 border-zinc-700 hover:border-yellow-500",
  rare: "bg-transparent text-zinc-500 border-zinc-700 hover:border-blue-500",
  uncommon: "bg-transparent text-zinc-500 border-zinc-700 hover:border-emerald-500",
  common: "bg-transparent text-zinc-500 border-zinc-700 hover:border-zinc-400",
};

const TIER_CARD_BORDER: Record<string, string> = {
  common: "border-zinc-500/70",
  uncommon: "border-emerald-500 shadow-[0_0_10px_rgba(52,211,153,0.35)]",
  rare: "border-blue-400 shadow-[0_0_14px_rgba(96,165,250,0.45)]",
  legendary: "border-yellow-400 shadow-[0_0_22px_rgba(250,204,21,0.55)]",
};
const TIER_CARD_BG: Record<string, string> = {
  common: "from-zinc-800 to-zinc-900",
  uncommon: "from-emerald-950 to-zinc-900",
  rare: "from-blue-950 to-zinc-900",
  legendary: "from-yellow-950 to-zinc-900",
};
const TIER_LABEL_COLOR: Record<string, string> = {
  common: "text-zinc-400",
  uncommon: "text-emerald-400",
  rare: "text-blue-400",
  legendary: "text-yellow-400",
};
const KEYWORD_STYLE: Record<string, string> = {
  Rush: "bg-orange-900/60 text-orange-300 border border-orange-600/50",
  Taunt: "bg-blue-900/60 text-blue-300 border border-blue-600/50",
  Lifesteal: "bg-red-900/60 text-red-300 border border-red-600/50",
  "Divine Shield": "bg-yellow-900/60 text-yellow-300 border border-yellow-600/50",
};

// Derive unique characters from ALL_CARDS
const CHARACTERS = Array.from(
  new Map(ALL_CARDS.map((c) => [c.characterId, { id: c.characterId, name: c.name, image: c.image, cls: c.characterClass }])).values()
).sort((a, b) => a.id - b.id);

function getKeywords(card: CardData): string[] {
  const kw: string[] = [];
  if (card.tier === "uncommon") kw.push("Rush");
  if (card.tier === "rare") kw.push("Taunt");
  if (card.tier === "legendary") {
    kw.push("Lifesteal");
    if (card.characterId === 4) kw.push("Divine Shield");
  }
  return kw;
}

// ─── Card Grid Item ────────────────────────────────────────────────────────────
function CardGridItem({ card, onClick }: { card: CardData; onClick: () => void }) {
  const base = import.meta.env.BASE_URL;
  const imgSrc = `${base}characters/${card.image.replace("/characters/", "")}`;
  const keywords = getKeywords(card);

  return (
    <motion.div
      layoutId={`card-${card.id}`}
      onClick={onClick}
      whileHover={{ scale: 1.04, y: -4 }}
      whileTap={{ scale: 0.97 }}
      className={[
        "relative rounded-xl border-2 overflow-hidden cursor-pointer select-none",
        `bg-gradient-to-b ${TIER_CARD_BG[card.tier]}`,
        TIER_CARD_BORDER[card.tier],
      ].join(" ")}
    >
      {/* Tier label */}
      <div className="absolute top-1.5 left-1.5 z-10">
        <span className={`text-[8px] font-game font-bold px-1 py-0.5 rounded bg-black/50 ${TIER_LABEL_COLOR[card.tier]} uppercase tracking-wider`}>
          {card.tier}
        </span>
      </div>
      {/* NFT badge */}
      {card.isNFT && (
        <div className="absolute top-1.5 right-1.5 z-10">
          <span className="text-[8px] font-game px-1 py-0.5 rounded bg-pink-600 text-white">NFT</span>
        </div>
      )}

      {/* Art */}
      <div className="flex items-center justify-center h-28 bg-black/20">
        <img src={imgSrc} alt={card.name} className="h-full object-contain drop-shadow-lg" loading="lazy" />
      </div>

      {/* Name + class */}
      <div className="px-2 pt-1 pb-0.5">
        <p className="font-game text-white text-xs tracking-wide truncate">{card.name}</p>
        <p className="text-[9px] text-zinc-500 truncate">{card.characterClass}</p>
      </div>

      {/* Quick stats row */}
      <div className="flex items-center justify-between px-2 py-1 gap-1 bg-black/20">
        <span className="text-[9px] text-red-300 font-bold flex items-center gap-0.5">
          <Zap size={8} />{card.stats.atk}
        </span>
        <span className="text-[9px] text-blue-300 font-bold flex items-center gap-0.5">
          <Shield size={8} />{card.stats.def}
        </span>
        <span className="text-[9px] text-pink-300 font-bold flex items-center gap-0.5">
          <Heart size={8} />{card.stats.hp}
        </span>
      </div>

      {/* Keywords */}
      {keywords.length > 0 && (
        <div className="flex flex-wrap gap-0.5 px-1.5 pb-1.5">
          {keywords.map((kw) => (
            <span key={kw} className={`text-[7px] font-game px-1 py-0.5 rounded ${KEYWORD_STYLE[kw]}`}>{kw}</span>
          ))}
        </div>
      )}
    </motion.div>
  );
}

// ─── Card Detail Modal ─────────────────────────────────────────────────────────
function CardDetailModal({ card, onClose }: { card: CardData; onClose: () => void }) {
  const base = import.meta.env.BASE_URL;
  const imgSrc = `${base}characters/${card.image.replace("/characters/", "")}`;
  const keywords = getKeywords(card);
  const board = getBoardStats(card);
  const mana = MANA_COST[card.tier];

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" />

      {/* Panel */}
      <motion.div
        className="relative z-10 w-full max-w-sm rounded-2xl border-2 overflow-hidden"
        style={{
          borderColor:
            card.tier === "legendary" ? "rgba(250,204,21,0.6)"
            : card.tier === "rare" ? "rgba(96,165,250,0.6)"
            : card.tier === "uncommon" ? "rgba(52,211,153,0.5)"
            : "rgba(113,113,122,0.5)",
          background:
            card.tier === "legendary" ? "linear-gradient(160deg, #2d1a00 0%, #0a0a12 100%)"
            : card.tier === "rare" ? "linear-gradient(160deg, #0d1a33 0%, #0a0a12 100%)"
            : card.tier === "uncommon" ? "linear-gradient(160deg, #0a1f17 0%, #0a0a12 100%)"
            : "linear-gradient(160deg, #18181b 0%, #0a0a12 100%)",
        }}
        initial={{ scale: 0.88, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0, y: 10 }}
        transition={{ type: "spring", stiffness: 280, damping: 22 }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 z-20 w-7 h-7 rounded-full bg-zinc-800/80 hover:bg-zinc-700 flex items-center justify-center transition-colors"
        >
          <X size={14} className="text-zinc-400" />
        </button>

        {/* Hero art + title bar */}
        <div className="relative flex items-end gap-4 px-5 pt-5 pb-4"
          style={{
            background: card.tier === "legendary"
              ? "linear-gradient(135deg, rgba(120,80,0,0.5) 0%, rgba(0,0,0,0.4) 100%)"
              : "linear-gradient(135deg, rgba(30,15,60,0.5) 0%, rgba(0,0,0,0.4) 100%)",
          }}
        >
          {/* Art */}
          <div className={[
            "w-24 h-24 rounded-xl border-2 overflow-hidden flex items-center justify-center flex-shrink-0",
            `bg-gradient-to-b ${TIER_CARD_BG[card.tier]}`,
            TIER_CARD_BORDER[card.tier],
          ].join(" ")}>
            <img src={imgSrc} alt={card.name} className="h-full object-contain" />
          </div>

          {/* Title block */}
          <div className="flex-1 min-w-0">
            <p className={`text-[10px] font-game tracking-widest uppercase ${TIER_LABEL_COLOR[card.tier]}`}>{card.tier}</p>
            <h2 className="font-game text-white text-xl tracking-wide leading-tight">{card.name}</h2>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-[10px] text-zinc-400 font-medium">{card.characterClass}</span>
              {card.isNFT && (
                <span className="text-[9px] font-game px-1.5 py-0.5 rounded bg-pink-600 text-white">NFT</span>
              )}
            </div>
            {/* Mana cost */}
            <div className="flex items-center gap-1 mt-2">
              <div className="w-6 h-6 rounded-full bg-blue-700 border border-blue-400 flex items-center justify-center shadow-[0_0_8px_rgba(96,165,250,0.6)]">
                <span className="text-[11px] font-black text-white font-game">{mana}</span>
              </div>
              <span className="text-[9px] text-zinc-500 font-game">MANA</span>
            </div>
          </div>
        </div>

        <div className="px-5 pb-5 flex flex-col gap-3">
          {/* Keywords */}
          {keywords.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {keywords.map((kw) => (
                <span key={kw} className={`text-[10px] font-game px-2 py-0.5 rounded-full ${KEYWORD_STYLE[kw]}`}>{kw}</span>
              ))}
            </div>
          )}

          {/* Description */}
          <p className="text-xs text-zinc-400 leading-relaxed">{card.description}</p>

          {/* Full stats */}
          <div>
            <p className="text-[9px] font-game tracking-widest text-zinc-600 uppercase mb-1.5">Character Stats</p>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { icon: <Zap size={11} className="text-red-400" />, label: "ATK", value: card.stats.atk },
                { icon: <Shield size={11} className="text-blue-400" />, label: "DEF", value: card.stats.def },
                { icon: <Wind size={11} className="text-emerald-400" />, label: "SPD", value: card.stats.spd },
                { icon: <Heart size={11} className="text-pink-400" />, label: "HP", value: card.stats.hp },
              ].map(({ icon, label, value }) => (
                <div key={label} className="flex items-center gap-2 bg-black/30 rounded-lg px-2.5 py-1.5">
                  {icon}
                  <span className="text-[10px] text-zinc-400">{label}</span>
                  <span className="ml-auto text-xs font-bold text-white font-game">{value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Board stats */}
          <div>
            <p className="text-[9px] font-game tracking-widest text-zinc-600 uppercase mb-1.5">On Board</p>
            <div className="flex gap-2">
              <div className="flex-1 flex items-center gap-2 bg-red-950/40 border border-red-800/40 rounded-lg px-2.5 py-1.5">
                <Swords size={11} className="text-red-400" />
                <span className="text-[10px] text-zinc-400">ATK</span>
                <span className="ml-auto text-sm font-black text-red-300 font-game">{board.atk}</span>
              </div>
              <div className="flex-1 flex items-center gap-2 bg-blue-950/40 border border-blue-800/40 rounded-lg px-2.5 py-1.5">
                <Shield size={11} className="text-blue-400" />
                <span className="text-[10px] text-zinc-400">HP</span>
                <span className="ml-auto text-sm font-black text-blue-300 font-game">{board.hp}</span>
              </div>
            </div>
          </div>

          {/* Ability */}
          <div className="rounded-xl border px-3 py-2.5"
            style={{
              borderColor: card.tier === "legendary" ? "rgba(250,204,21,0.25)"
                : card.tier === "rare" ? "rgba(96,165,250,0.2)"
                : card.tier === "uncommon" ? "rgba(52,211,153,0.2)"
                : "rgba(113,113,122,0.2)",
              background: "rgba(0,0,0,0.3)",
            }}
          >
            <div className="flex items-center gap-2 mb-1">
              <Star size={11} className={TIER_LABEL_COLOR[card.tier]} />
              <p className={`text-[11px] font-game font-bold ${TIER_LABEL_COLOR[card.tier]}`}>{card.ability}</p>
            </div>
            <p className="text-[11px] text-zinc-400 leading-relaxed">{card.abilityDescription}</p>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Main Collection Page ──────────────────────────────────────────────────────
export default function Collection() {
  const [activeTier, setActiveTier] = useState<Tier | "all">("all");
  const [activeChar, setActiveChar] = useState<number | "all">("all");
  const [search, setSearch] = useState("");
  const [selectedCard, setSelectedCard] = useState<CardData | null>(null);

  const base = import.meta.env.BASE_URL;

  const filtered = ALL_CARDS.filter((c) => {
    if (activeTier !== "all" && c.tier !== activeTier) return false;
    if (activeChar !== "all" && c.characterId !== activeChar) return false;
    if (search && !c.name.toLowerCase().includes(search.toLowerCase()) && !c.characterClass.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const tierCounts: Record<string, number> = {
    all: ALL_CARDS.length,
    legendary: ALL_CARDS.filter((c) => c.tier === "legendary").length,
    rare: ALL_CARDS.filter((c) => c.tier === "rare").length,
    uncommon: ALL_CARDS.filter((c) => c.tier === "uncommon").length,
    common: ALL_CARDS.filter((c) => c.tier === "common").length,
  };

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ background: "linear-gradient(160deg, hsl(260 25% 6%) 0%, hsl(260 20% 5%) 100%)" }}
    >
      {/* ── Sticky header ── */}
      <div className="sticky top-0 z-30 bg-black/60 backdrop-blur-md border-b border-zinc-800">
        <div className="max-w-7xl mx-auto px-5 py-3">
          <div className="flex items-center gap-4">
            <Link href="/">
              <button className="flex items-center gap-1.5 text-zinc-400 hover:text-white transition-colors">
                <ArrowLeft size={16} />
                <span className="text-sm">Back</span>
              </button>
            </Link>
            <div className="flex-1">
              <h1 className="font-game text-xl text-white tracking-widest">CARD LIBRARY</h1>
              <p className="text-[10px] text-zinc-600">{filtered.length} of {ALL_CARDS.length} cards</p>
            </div>
            {/* Search */}
            <div className="relative hidden sm:block">
              <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search…"
                className="bg-zinc-900/80 border border-zinc-700 rounded-lg pl-7 pr-3 py-1.5 text-xs text-white placeholder-zinc-600 outline-none focus:border-pink-500 transition-colors w-36"
              />
            </div>
          </div>

          {/* ── Tier filter ── */}
          <div className="flex gap-1.5 mt-3 flex-wrap">
            <span className="text-[9px] text-zinc-600 font-game tracking-widest self-center mr-1 flex items-center gap-1">
              <Filter size={9} /> TIER
            </span>
            {(["all", "legendary", "rare", "uncommon", "common"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setActiveTier(t)}
                className={[
                  "border rounded-full px-2.5 py-0.5 text-[10px] font-bold font-game tracking-wider transition-all duration-200",
                  activeTier === t ? TIER_PILL_ACTIVE[t] : TIER_PILL_INACTIVE[t],
                ].join(" ")}
              >
                {t === "all" ? "All" : t.charAt(0).toUpperCase() + t.slice(1)} ({tierCounts[t]})
              </button>
            ))}
          </div>

          {/* ── Character filter ── */}
          <div className="flex gap-1.5 mt-2 flex-wrap items-center">
            <span className="text-[9px] text-zinc-600 font-game tracking-widest self-center mr-1 flex items-center gap-1">
              <Filter size={9} /> CHAR
            </span>
            <button
              onClick={() => setActiveChar("all")}
              className={[
                "border rounded-full px-2.5 py-0.5 text-[10px] font-bold font-game tracking-wider transition-all duration-200",
                activeChar === "all" ? TIER_PILL_ACTIVE.all : TIER_PILL_INACTIVE.all,
              ].join(" ")}
            >
              All
            </button>
            {CHARACTERS.map((char) => {
              const imgSrc = `${base}characters/${char.image.replace("/characters/", "")}`;
              const isActive = activeChar === char.id;
              return (
                <button
                  key={char.id}
                  onClick={() => setActiveChar(isActive ? "all" : char.id)}
                  className={[
                    "flex items-center gap-1 border rounded-full pl-0.5 pr-2 py-0.5 text-[10px] font-bold font-game tracking-wider transition-all duration-200",
                    isActive
                      ? "bg-pink-700 border-pink-400 text-white shadow-[0_0_10px_rgba(236,72,153,0.5)]"
                      : "bg-transparent border-zinc-700 text-zinc-400 hover:border-pink-600",
                  ].join(" ")}
                >
                  <img src={imgSrc} alt={char.name} className="w-5 h-5 rounded-full object-cover bg-zinc-800" />
                  <span className="hidden sm:inline">{char.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── Cards grid ── */}
      <div className="max-w-7xl mx-auto w-full px-5 py-6 flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${activeTier}-${activeChar}-${search}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3"
          >
            {filtered.map((card, i) => (
              <motion.div
                key={card.id}
                initial={{ opacity: 0, scale: 0.88 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.015, duration: 0.18 }}
              >
                <CardGridItem card={card} onClick={() => setSelectedCard(card)} />
              </motion.div>
            ))}
          </motion.div>
        </AnimatePresence>

        {filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-24 text-zinc-600">
            <p className="font-game text-2xl mb-2">NO CARDS FOUND</p>
            <p className="text-sm">Try adjusting your filters</p>
          </div>
        )}
      </div>

      {/* ── Card detail modal ── */}
      <AnimatePresence>
        {selectedCard && (
          <CardDetailModal card={selectedCard} onClose={() => setSelectedCard(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}
