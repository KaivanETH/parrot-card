import { useState, useMemo } from "react";
import { Link, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Swords, Trash2, Plus, Minus, Info, Check } from "lucide-react";
import { ALL_CARDS, CardData, Tier, TIER_COLORS } from "@/data/cards";
import { MANA_COST, getBoardStats } from "@/data/deckGameLogic";

const DECK_SIZE = 14;
const MAX_COPIES = 2;

const TIER_ORDER: Tier[] = ["common", "uncommon", "rare", "legendary"];
const TIER_LABELS: Record<Tier, string> = {
  common: "Common",
  uncommon: "Uncommon",
  rare: "Rare",
  legendary: "Legendary",
};

function cardCountInDeck(deck: CardData[], card: CardData) {
  return deck.filter((c) => c.id === card.id).length;
}

// ─── Card Preview (full-size for collection grid) ─────────────────────────────
function CollectionCard({ card, count, onAdd, onRemove, deckFull }: {
  card: CardData;
  count: number;
  onAdd: () => void;
  onRemove: () => void;
  deckFull: boolean;
}) {
  const base = import.meta.env.BASE_URL;
  const imgSrc = `${base}characters/${card.image.replace("/characters/", "")}`;
  const tc = TIER_COLORS[card.tier];
  const cost = MANA_COST[card.tier];
  const stats = getBoardStats(card);
  const canAdd = count < MAX_COPIES && !deckFull;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className={[
        "relative flex flex-col rounded-xl border-2 overflow-hidden group",
        tc.border, tc.bg,
        card.tier !== "common" ? tc.glow : "",
      ].join(" ")}
    >
      {/* Mana cost */}
      <div className="absolute top-1.5 left-1.5 z-10 w-7 h-7 rounded-full bg-blue-700 border-2 border-blue-300 flex items-center justify-center shadow-[0_0_8px_rgba(96,165,250,0.9)]">
        <span className="text-xs font-black text-white">{cost}</span>
      </div>

      {/* NFT badge */}
      {card.isNFT && (
        <div className="absolute top-1.5 right-1.5 z-10 bg-pink-600 border border-pink-300 rounded text-[7px] font-black text-white px-1 tracking-wider">NFT</div>
      )}

      {/* In-deck count badge */}
      {count > 0 && (
        <div className="absolute top-8 left-1.5 z-10 flex gap-0.5">
          {Array.from({ length: count }).map((_, i) => (
            <div key={i} className="w-2 h-2 rounded-full bg-pink-500 border border-pink-300" />
          ))}
        </div>
      )}

      {/* Character image */}
      <div className="h-28 flex items-center justify-center bg-black/20 pt-4 px-2">
        <img src={imgSrc} alt={card.name} className="h-full object-contain" />
      </div>

      {/* Info section */}
      <div className="flex flex-col gap-0.5 px-2 pt-1 pb-1 bg-black/30">
        <p className="text-white font-black text-xs font-game tracking-wide truncate">{card.name}</p>
        <div className="flex items-center justify-between">
          <span className={`text-[9px] font-bold capitalize ${tc.label}`}>{card.tier}</span>
          <span className="text-[9px] text-zinc-400">{card.characterClass}</span>
        </div>
      </div>

      {/* Stats row */}
      <div className="flex justify-between items-center px-2 pb-1 bg-black/40">
        <div className="flex items-center gap-1">
          <div className="w-4 h-4 rounded-full bg-red-700 border border-red-400 flex items-center justify-center">
            <span className="text-[8px] font-black text-white">{stats.atk}</span>
          </div>
          <span className="text-[8px] text-zinc-500">ATK</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="text-[8px] text-zinc-500">HP</span>
          <div className="w-4 h-4 rounded-full bg-emerald-800 border border-emerald-400 flex items-center justify-center">
            <span className="text-[8px] font-black text-white">{stats.hp}</span>
          </div>
        </div>
      </div>

      {/* Ability tooltip (hover) */}
      <div className="absolute inset-0 bg-zinc-900/95 flex flex-col justify-center p-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none rounded-xl">
        <p className="text-yellow-300 text-[9px] font-black font-game mb-1">{card.ability}</p>
        <p className="text-zinc-300 text-[8px] leading-relaxed">{card.abilityDescription}</p>
      </div>

      {/* Add/Remove buttons */}
      <div className="flex border-t border-zinc-700/50">
        <button
          onClick={onRemove}
          disabled={count === 0}
          className="flex-1 flex items-center justify-center py-1.5 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          <Minus size={12} className="text-zinc-300" />
        </button>
        <div className="px-3 flex items-center justify-center bg-zinc-900 text-sm font-black text-white min-w-[32px]">
          {count}
        </div>
        <button
          onClick={onAdd}
          disabled={!canAdd}
          className="flex-1 flex items-center justify-center py-1.5 bg-pink-800 hover:bg-pink-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          <Plus size={12} className="text-white" />
        </button>
      </div>
    </motion.div>
  );
}

// ─── Deck Slot (small card in deck list) ──────────────────────────────────────
function DeckSlot({ card, index, onRemove }: { card: CardData; index: number; onRemove: () => void }) {
  const base = import.meta.env.BASE_URL;
  const imgSrc = `${base}characters/${card.image.replace("/characters/", "")}`;
  const tc = TIER_COLORS[card.tier];
  const cost = MANA_COST[card.tier];
  const stats = getBoardStats(card);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 ${tc.border} bg-black/40`}
    >
      <span className="text-[10px] text-zinc-600 w-4 text-right">{index + 1}</span>
      <img src={imgSrc} alt={card.name} className="w-6 h-6 object-contain flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-[10px] font-bold text-white truncate">{card.name}</p>
        <p className={`text-[8px] capitalize ${tc.label}`}>{card.tier}</p>
      </div>
      <div className="flex items-center gap-1 flex-shrink-0">
        <div className="w-4 h-4 rounded-full bg-blue-700 border border-blue-400 flex items-center justify-center">
          <span className="text-[7px] font-black text-white">{cost}</span>
        </div>
        <span className="text-[8px] text-red-400 font-bold">{stats.atk}</span>
        <span className="text-[8px] text-zinc-600">/</span>
        <span className="text-[8px] text-emerald-400 font-bold">{stats.hp}</span>
      </div>
      <button onClick={onRemove} className="text-zinc-600 hover:text-red-400 transition-colors flex-shrink-0">
        <Trash2 size={10} />
      </button>
    </motion.div>
  );
}

// ─── Main DeckBuilder ─────────────────────────────────────────────────────────
export default function DeckBuilder() {
  const [, navigate] = useLocation();
  const [deck, setDeck] = useState<CardData[]>([]);
  const [filterTier, setFilterTier] = useState<Tier | "all">("all");
  const [filterChar, setFilterChar] = useState<string>("all");
  const [hoveredCard, setHoveredCard] = useState<CardData | null>(null);

  const deckFull = deck.length >= DECK_SIZE;

  const uniqueChars = useMemo(() => {
    const names = Array.from(new Set(ALL_CARDS.map((c) => c.name)));
    return names;
  }, []);

  const filteredCards = useMemo(() => {
    return ALL_CARDS.filter((c) => {
      if (filterTier !== "all" && c.tier !== filterTier) return false;
      if (filterChar !== "all" && c.name !== filterChar) return false;
      return true;
    });
  }, [filterTier, filterChar]);

  // Group cards by character for display
  const groupedCards = useMemo(() => {
    if (filterChar !== "all" || filterTier !== "all") return [{ label: "", cards: filteredCards }];
    const groups: Record<string, CardData[]> = {};
    for (const c of filteredCards) {
      if (!groups[c.name]) groups[c.name] = [];
      groups[c.name].push(c);
    }
    return Object.entries(groups).map(([label, cards]) => ({ label, cards }));
  }, [filteredCards, filterChar, filterTier]);

  const addCard = (card: CardData) => {
    if (deck.length >= DECK_SIZE) return;
    const count = cardCountInDeck(deck, card);
    if (count >= MAX_COPIES) return;
    setDeck((d) => [...d, card]);
  };

  const removeCard = (card: CardData) => {
    const idx = deck.findIndex((c) => c.id === card.id);
    if (idx === -1) return;
    setDeck((d) => [...d.slice(0, idx), ...d.slice(idx + 1)]);
  };

  const removeAtIndex = (i: number) => {
    setDeck((d) => d.filter((_, idx) => idx !== i));
  };

  const clearDeck = () => setDeck([]);

  const startBattle = () => {
    if (deck.length !== DECK_SIZE) return;
    // Shuffle and store in sessionStorage for DeckBattle to read
    const shuffled = [...deck].sort(() => Math.random() - 0.5);
    sessionStorage.setItem("parrot-card-deck", JSON.stringify(shuffled.map((c) => c.id)));
    navigate("/battle");
  };

  const autoFill = () => {
    // Fill remaining slots with random affordable cards
    let d = [...deck];
    const pool = [...ALL_CARDS].sort(() => Math.random() - 0.5);
    for (const card of pool) {
      if (d.length >= DECK_SIZE) break;
      const count = cardCountInDeck(d, card);
      if (count < MAX_COPIES) d.push(card);
    }
    setDeck(d);
  };

  // Cost distribution stats
  const costGroups = useMemo(() => {
    const g: Record<number, number> = {};
    for (const c of deck) {
      const cost = MANA_COST[c.tier];
      g[cost] = (g[cost] || 0) + 1;
    }
    return g;
  }, [deck]);

  // Sort deck: by mana cost, then alphabetically
  const sortedDeck = useMemo(() => {
    return [...deck].sort((a, b) => {
      const ca = MANA_COST[a.tier];
      const cb = MANA_COST[b.tier];
      if (ca !== cb) return ca - cb;
      return a.name.localeCompare(b.name);
    });
  }, [deck]);

  return (
    <div className="h-screen flex overflow-hidden bg-background"
      style={{ background: "radial-gradient(ellipse at 30% 0%, rgba(168,85,247,0.15) 0%, transparent 50%), hsl(260 25% 7%)" }}
    >
      {/* ─── LEFT: Collection browser ─────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 border-r border-zinc-800/60">
        {/* Header */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-zinc-800/60 bg-zinc-900/40">
          <Link href="/">
            <motion.button
              whileHover={{ scale: 1.05 }}
              className="flex items-center gap-1.5 text-zinc-400 hover:text-white text-sm transition-colors"
            >
              <ArrowLeft size={15} />
              Back
            </motion.button>
          </Link>
          <div className="flex-1">
            <h1 className="font-game text-2xl text-white tracking-widest">
              DECK<span className="text-pink-500"> BUILDER</span>
            </h1>
          </div>
          <span className="text-xs text-zinc-500">Pick {DECK_SIZE} cards · max {MAX_COPIES} copies</span>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 px-4 py-2 bg-zinc-900/30 border-b border-zinc-800/40 flex-wrap">
          {/* Tier filter */}
          <div className="flex items-center gap-1">
            {(["all", ...TIER_ORDER] as const).map((t) => (
              <button
                key={t}
                onClick={() => setFilterTier(t)}
                className={[
                  "px-2.5 py-1 rounded-lg text-[10px] font-bold font-game tracking-wider transition-all",
                  filterTier === t
                    ? t === "all"
                      ? "bg-pink-700 text-white border border-pink-500"
                      : t === "common"
                      ? "bg-zinc-600 text-white border border-zinc-400"
                      : t === "uncommon"
                      ? "bg-emerald-800 text-emerald-200 border border-emerald-500"
                      : t === "rare"
                      ? "bg-blue-800 text-blue-200 border border-blue-500"
                      : "bg-yellow-900 text-yellow-200 border border-yellow-500"
                    : "bg-zinc-800/60 text-zinc-500 border border-zinc-700 hover:text-zinc-300",
                ].join(" ")}
              >
                {t === "all" ? "ALL" : TIER_LABELS[t].toUpperCase()}
              </button>
            ))}
          </div>

          <div className="w-px h-5 bg-zinc-700" />

          {/* Character filter */}
          <div className="flex items-center gap-1 flex-wrap">
            <button
              onClick={() => setFilterChar("all")}
              className={`px-2 py-1 rounded text-[9px] font-bold transition-colors ${filterChar === "all" ? "bg-zinc-600 text-white" : "text-zinc-500 hover:text-zinc-300"}`}
            >
              ALL CHARS
            </button>
            {uniqueChars.map((name) => (
              <button
                key={name}
                onClick={() => setFilterChar(name === filterChar ? "all" : name)}
                className={`px-2 py-1 rounded text-[9px] font-bold transition-colors ${filterChar === name ? "bg-violet-700 text-white" : "text-zinc-500 hover:text-zinc-300"}`}
              >
                {name}
              </button>
            ))}
          </div>
        </div>

        {/* Card grid */}
        <div className="flex-1 overflow-y-auto px-4 py-3">
          {groupedCards.map(({ label, cards }) => (
            <div key={label || "all"} className="mb-6">
              {label && (
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs font-black text-zinc-400 font-game tracking-widest uppercase">{label}</span>
                  <div className="flex-1 h-px bg-zinc-800" />
                </div>
              )}
              <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-7 xl:grid-cols-8 gap-2">
                {cards.map((card) => {
                  const count = cardCountInDeck(deck, card);
                  return (
                    <CollectionCard
                      key={card.id}
                      card={card}
                      count={count}
                      onAdd={() => addCard(card)}
                      onRemove={() => removeCard(card)}
                      deckFull={deckFull}
                    />
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ─── RIGHT: Deck list ──────────────────────────────────────────────────── */}
      <div className="w-72 flex flex-col flex-shrink-0 bg-zinc-950/60">
        {/* Deck header */}
        <div className="px-4 py-3 border-b border-zinc-800/60 bg-zinc-900/40">
          <div className="flex items-center justify-between mb-1">
            <h2 className="font-game text-base tracking-widest text-white">YOUR DECK</h2>
            {deck.length > 0 && (
              <button onClick={clearDeck} className="text-zinc-600 hover:text-red-400 text-xs flex items-center gap-1 transition-colors">
                <Trash2 size={10} /> Clear
              </button>
            )}
          </div>

          {/* Progress bar */}
          <div className="flex items-center gap-2 mb-2">
            <div className="flex-1 h-2 bg-zinc-800 rounded-full overflow-hidden border border-zinc-700">
              <motion.div
                className={`h-full rounded-full ${deck.length === DECK_SIZE ? "bg-emerald-500" : "bg-pink-600"}`}
                animate={{ width: `${(deck.length / DECK_SIZE) * 100}%` }}
                transition={{ duration: 0.3 }}
              />
            </div>
            <span className={`text-xs font-black tabular-nums ${deck.length === DECK_SIZE ? "text-emerald-400" : "text-zinc-400"}`}>
              {deck.length}/{DECK_SIZE}
            </span>
          </div>

          {/* Mana curve mini chart */}
          {deck.length > 0 && (
            <div className="flex items-end gap-0.5 h-8 mb-2">
              {[1, 2, 3, 5].map((cost) => {
                const count = costGroups[cost] || 0;
                const maxCount = Math.max(...Object.values(costGroups), 1);
                const pct = count / maxCount;
                return (
                  <div key={cost} className="flex-1 flex flex-col items-center gap-0.5">
                    <div
                      className="w-full rounded-t bg-blue-600/70 transition-all duration-300"
                      style={{ height: `${pct * 24}px`, minHeight: count > 0 ? 4 : 0 }}
                    />
                    <span className="text-[7px] text-zinc-600">{cost}</span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Tier breakdown */}
          {deck.length > 0 && (
            <div className="flex gap-1 text-[9px]">
              {TIER_ORDER.map((t) => {
                const n = deck.filter((c) => c.tier === t).length;
                if (n === 0) return null;
                return (
                  <span key={t} className={`px-1.5 py-0.5 rounded bg-black/40 ${TIER_COLORS[t].label}`}>
                    {TIER_LABELS[t][0]}{n}
                  </span>
                );
              })}
            </div>
          )}
        </div>

        {/* Deck card list */}
        <div className="flex-1 overflow-y-auto px-3 py-2 flex flex-col gap-1">
          <AnimatePresence>
            {sortedDeck.map((card, i) => (
              <DeckSlot
                key={`${card.id}-${i}`}
                card={card}
                index={i}
                onRemove={() => removeAtIndex(deck.indexOf(card))}
              />
            ))}
          </AnimatePresence>

          {deck.length === 0 && (
            <div className="flex-1 flex flex-col items-center justify-center gap-2 text-center py-8">
              <p className="text-zinc-600 text-xs font-game tracking-widest">EMPTY DECK</p>
              <p className="text-zinc-700 text-[10px]">Click cards to add them</p>
            </div>
          )}

          {/* Empty slots */}
          {deck.length < DECK_SIZE && deck.length > 0 && (
            <div className="flex flex-col gap-1 mt-1">
              {Array.from({ length: DECK_SIZE - deck.length }).map((_, i) => (
                <div key={i} className="flex items-center gap-2 rounded-lg border border-zinc-800/40 border-dashed px-2 py-1.5 opacity-40">
                  <span className="text-[10px] text-zinc-700 w-4 text-right">{deck.length + i + 1}</span>
                  <div className="flex-1 h-px bg-zinc-800" />
                  <span className="text-[9px] text-zinc-700">empty</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Action buttons */}
        <div className="px-3 pb-4 pt-2 border-t border-zinc-800/60 flex flex-col gap-2">
          {deck.length < DECK_SIZE && (
            <motion.button
              onClick={autoFill}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="w-full flex items-center justify-center gap-2 bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-white font-game tracking-wider text-sm py-2 rounded-xl transition-colors"
            >
              Auto-Fill ({DECK_SIZE - deck.length} left)
            </motion.button>
          )}

          <motion.button
            onClick={startBattle}
            disabled={deck.length !== DECK_SIZE}
            whileHover={deck.length === DECK_SIZE ? { scale: 1.02 } : {}}
            whileTap={deck.length === DECK_SIZE ? { scale: 0.98 } : {}}
            className={[
              "w-full flex items-center justify-center gap-2 font-game tracking-widest text-lg py-3 rounded-xl border transition-all duration-200",
              deck.length === DECK_SIZE
                ? "bg-pink-600 hover:bg-pink-500 border-pink-400 text-white shadow-[0_0_20px_rgba(236,72,153,0.5)]"
                : "bg-zinc-800/50 border-zinc-700 text-zinc-600 cursor-not-allowed",
            ].join(" ")}
          >
            {deck.length === DECK_SIZE ? (
              <>
                <Check size={18} />
                START BATTLE!
              </>
            ) : (
              <>
                <Swords size={18} />
                {DECK_SIZE - deck.length} MORE NEEDED
              </>
            )}
          </motion.button>
        </div>
      </div>
    </div>
  );
}
