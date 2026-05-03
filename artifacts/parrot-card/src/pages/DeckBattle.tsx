import { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Swords, RotateCcw, Trophy, Skull, ChevronRight, Zap, ScrollText, X, ChevronUp, Coins, Timer, ChevronDown, Volume2, VolumeX, Share2, User } from "lucide-react";
import { getHandle, saveHandle, saveResult, getRank, getEntry, checkHandlePIN, verifyPINForHandle, setPINForHandle } from "@/lib/leaderboard";
import { PinModal } from "@/components/PinModal";
import { HERO_ATTACKER_IDS, Difficulty, DIFFICULTY_CONFIGS } from "@/data/deckGameLogic";
import {
  playCardPlay, playAttack, playMinionDeath, playTurnStart, playEnemyTurnStart,
  playHeroHit, playVictory, playDefeat, playTimerUrgent, playDraw, playBurnCrackle,
  startBackgroundMusic, stopBackgroundMusic, setMuted, isMuted, resumeContext,
} from "@/lib/sounds";
import {
  GameState,
  BoardMinion,
  BattleEntry,
  createGame,
  playCard,
  selectMinion,
  attackEnemyMinion,
  attackEnemyHero,
  endPlayerTurn,
  buildEnemyTurnSteps,
  EnemyTurnStep,
  MANA_COST,
  MAX_BOARD_SIZE,
  getBoardStats,
} from "@/data/deckGameLogic";
import { CardData } from "@/data/cards";

// ─── Helpers ──────────────────────────────────────────────────────────────────
const TIER_BORDER_GLOW: Record<string, string> = {
  common: "border-zinc-500",
  uncommon: "border-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.5)]",
  rare: "border-blue-400 shadow-[0_0_14px_rgba(96,165,250,0.6)]",
  legendary: "border-yellow-400 shadow-[0_0_20px_rgba(250,204,21,0.7)]",
};
const TIER_GRADIENT: Record<string, string> = {
  common: "from-zinc-800 to-zinc-900",
  uncommon: "from-emerald-950 to-zinc-900",
  rare: "from-blue-950 to-zinc-900",
  legendary: "from-yellow-950 to-zinc-900",
};
const LOG_COLORS: Record<string, string> = {
  player: "text-cyan-300",
  enemy: "text-rose-400",
  system: "text-zinc-400",
  death: "text-orange-400",
  draw: "text-violet-300",
};

function useBasePath() {
  const base = import.meta.env.BASE_URL;
  return (img: string) => `${base}characters/${img.replace("/characters/", "")}`;
}

// ─── Mana Crystals ────────────────────────────────────────────────────────────
function ManaCrystals({ mana, maxMana }: { mana: number; maxMana: number }) {
  return (
    <div className="flex flex-col items-center gap-0.5">
      <div className="flex flex-wrap gap-0.5 max-w-[72px] justify-center">
        {Array.from({ length: Math.max(maxMana, 1) }).map((_, i) => (
          <motion.div
            key={i}
            animate={i < mana ? { scale: [1, 1.2, 1] } : { scale: 1 }}
            transition={{ duration: 0.3, delay: i * 0.04 }}
            className={`w-3.5 h-3.5 rounded-full border transition-all duration-300 ${
              i < mana
                ? "bg-blue-400 border-blue-200 shadow-[0_0_6px_rgba(96,165,250,1)]"
                : "bg-zinc-800 border-zinc-600"
            }`}
          />
        ))}
      </div>
      <span className="text-blue-300 font-bold text-xs tabular-nums">{mana}/{maxMana}</span>
    </div>
  );
}

// ─── Hero Portrait ────────────────────────────────────────────────────────────
function HeroPortrait({
  image, hp, maxHP, armor, isEnemy, isTargetable, isHit, onClick, burnTurns, burnDmg,
}: {
  image: string; hp: number; maxHP: number; armor: number;
  isEnemy: boolean; isTargetable?: boolean; isHit?: boolean; onClick?: () => void;
  burnTurns?: number; burnDmg?: number;
}) {
  const toSrc = useBasePath();
  const hpPct = Math.max(0, (hp / maxHP) * 100);
  const isLow = hp <= 10;
  const isBurning = (burnTurns ?? 0) > 0;

  return (
    <motion.div
      onClick={onClick}
      whileHover={isTargetable ? { scale: 1.08 } : {}}
      whileTap={isTargetable ? { scale: 0.93 } : {}}
      className={`flex flex-col items-center gap-1 ${isTargetable ? "cursor-pointer" : "cursor-default"}`}
    >
      {/* Circle portrait */}
      <motion.div
        animate={isHit ? { x: [-8, 8, -6, 6, -3, 0], scale: [1, 1.05, 1] } : {}}
        transition={{ duration: 0.35 }}
        className={[
          "relative w-20 h-20 rounded-full border-4 overflow-hidden transition-all duration-200",
          isEnemy ? "border-rose-500" : "border-emerald-500",
          isBurning ? "shadow-[0_0_20px_rgba(251,146,60,0.7)]" : "",
          isTargetable ? "border-pink-400 shadow-[0_0_24px_rgba(236,72,153,0.9)]" : "",
          isHit ? "border-red-400 shadow-[0_0_30px_rgba(239,68,68,0.9)]" : "",
        ].join(" ")}
      >
        <img src={toSrc(image)} alt="hero" className="w-full h-full object-cover" />
        {isHit && (
          <motion.div
            className="absolute inset-0 bg-red-500/60"
            initial={{ opacity: 1 }}
            animate={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
          />
        )}
        {isBurning && !isHit && (
          <motion.div
            className="absolute inset-0 bg-orange-500/20"
            animate={{ opacity: [0.2, 0.45, 0.2] }}
            transition={{ repeat: Infinity, duration: 0.9 }}
          />
        )}
        {isTargetable && !isHit && (
          <motion.div
            className="absolute inset-0 bg-pink-500/25"
            animate={{ opacity: [0.25, 0.5, 0.25] }}
            transition={{ repeat: Infinity, duration: 0.8 }}
          />
        )}
        {isTargetable && !isHit && (
          <div className="absolute inset-0 flex items-center justify-center">
            <Swords className="text-white drop-shadow-lg" size={28} />
          </div>
        )}
      </motion.div>

      {/* HP bar */}
      <div className="w-20 h-2 bg-zinc-700/80 rounded-full overflow-hidden border border-zinc-600">
        <motion.div
          className={`h-full rounded-full ${hpPct > 50 ? "bg-emerald-400" : hpPct > 25 ? "bg-yellow-400" : "bg-red-500"}`}
          animate={{ width: `${hpPct}%` }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        />
      </div>

      {/* HP number + burn badge */}
      <div className="flex items-center gap-1 flex-wrap justify-center">
        <motion.span
          key={hp}
          animate={{ scale: [1.3, 1] }}
          transition={{ duration: 0.3 }}
          className={`text-base font-black ${isLow ? "text-red-400" : "text-white"}`}
        >
          {hp}
        </motion.span>
        {armor > 0 && <span className="text-xs text-blue-300 font-bold">🛡{armor}</span>}
        {isBurning && (
          <motion.span
            className="text-[10px] font-black text-orange-400 bg-orange-950/80 border border-orange-500/50 px-1 rounded"
            animate={{ opacity: [1, 0.6, 1] }}
            transition={{ repeat: Infinity, duration: 0.8 }}
            title={`Burning! ${burnDmg} dmg/turn for ${burnTurns} more turns`}
          >
            🔥{burnTurns}
          </motion.span>
        )}
      </div>
    </motion.div>
  );
}

// ─── Enemy Hand (face-down cards) ─────────────────────────────────────────────
function EnemyHand({ count }: { count: number }) {
  const cards = Array.from({ length: Math.min(count, 10) });
  return (
    <div className="flex items-end justify-center gap-0.5">
      {cards.map((_, i) => {
        const center = (cards.length - 1) / 2;
        const rot = (i - center) * 5;
        const ty = Math.abs(i - center) * 4;
        return (
          <motion.div
            key={i}
            style={{ rotate: `${rot}deg`, translateY: `${ty}px` }}
            className="w-8 h-12 rounded-md bg-gradient-to-b from-violet-800 to-zinc-900 border-2 border-violet-600 flex-shrink-0"
          />
        );
      })}
    </div>
  );
}

const KEYWORD_LABEL: Record<string, { label: string; color: string }> = {
  Rush: { label: "⚡ RUSH", color: "text-yellow-300" },
  Taunt: { label: "🛡 TAUNT", color: "text-amber-400" },
  Lifesteal: { label: "♥ LIFESTEAL", color: "text-pink-400" },
  "Divine Shield": { label: "✦ DIVINE SHIELD", color: "text-blue-300" },
  "Direct Strike": { label: "⚡ DIRECT STRIKE", color: "text-cyan-300" },
  Burn: { label: "🔥 BURN", color: "text-orange-400" },
  Poison: { label: "☠️ POISON", color: "text-green-400" },
};

const KEYWORD_TOOLTIP: Record<string, string> = {
  "Direct Strike": "Can attack the enemy hero directly even when they have minions on board. Other minions must clear the board first.",
  Burn: "When this minion attacks the enemy hero, it ignites them — dealing 2 damage at the start of each of their next 3 turns.",
  Poison: "When this minion attacks an enemy minion, it poisons it — dealing 1 damage at the start of each of the enemy's next 2 turns.",
};

// ─── Keyword Tooltip ──────────────────────────────────────────────────────────
function KeywordTooltip({ keyword, children }: { keyword: string; children: React.ReactNode }) {
  const tooltipText = KEYWORD_TOOLTIP[keyword];
  const triggerRef = useRef<HTMLSpanElement>(null);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);

  if (!tooltipText) return <>{children}</>;

  const show = (e: React.MouseEvent) => {
    e.stopPropagation();
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    setPos({ x: rect.left + rect.width / 2, y: rect.top });
  };
  const hide = () => setPos(null);

  return (
    <span ref={triggerRef} onMouseEnter={show} onMouseLeave={hide} className="relative cursor-default">
      {children}
      {pos && createPortal(
        <div
          style={{
            position: "fixed",
            left: pos.x,
            top: pos.y - 10,
            transform: "translate(-50%, -100%)",
            zIndex: 9999,
            pointerEvents: "none",
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 4, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12 }}
            className="bg-zinc-950 border border-cyan-500/60 text-cyan-200 text-xs font-bold px-3 py-1.5 rounded-xl shadow-[0_0_16px_rgba(34,211,238,0.25)] whitespace-nowrap max-w-[220px] text-center leading-snug"
          >
            {tooltipText}
            <div className="absolute left-1/2 -translate-x-1/2 top-full w-0 h-0 border-l-[5px] border-r-[5px] border-t-[5px] border-l-transparent border-r-transparent border-t-cyan-500/60" />
          </motion.div>
        </div>,
        document.body
      )}
    </span>
  );
}

// ─── Card Detail Modal ────────────────────────────────────────────────────────
function CardDetailModal({ card, onClose }: { card: CardData; onClose: () => void }) {
  const base = import.meta.env.BASE_URL;
  const imgSrc = `${base}characters/${card.image.replace("/characters/", "")}`;
  const boardStats = getBoardStats(card);
  const tierStyle = TIER_BORDER_GLOW[card.tier];
  const tierGrad = TIER_GRADIENT[card.tier];

  const keywords: string[] = [];
  if (card.tier === "uncommon") keywords.push("Rush");
  if (card.tier === "rare") keywords.push("Taunt");
  if (card.tier === "legendary") {
    keywords.push("Lifesteal");
    if (card.characterId === 4) keywords.push("Divine Shield");
    if (HERO_ATTACKER_IDS.has(card.characterId)) keywords.push("Direct Strike");
  }
  if (card.characterId === 8 && (card.tier === "rare" || card.tier === "legendary")) keywords.push("Burn");
  if (card.characterId === 7 && (card.tier === "rare" || card.tier === "legendary")) keywords.push("Poison");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[950] flex items-center justify-center"
      onContextMenu={(e) => e.preventDefault()}
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <motion.div
        initial={{ scale: 0.82, opacity: 0, y: 12 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.82, opacity: 0, y: 12 }}
        transition={{ type: "spring", stiffness: 340, damping: 26 }}
        className={`relative z-10 rounded-2xl border-2 overflow-hidden w-64 ${tierStyle} bg-gradient-to-b ${tierGrad}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-2 right-2 z-20 text-zinc-500 hover:text-white transition-colors"
        >
          <X size={14} />
        </button>

        {/* Tier badge + mana cost */}
        <div className="absolute top-2 left-2 z-20 flex items-center gap-1.5">
          <div className="w-7 h-7 rounded-full bg-blue-700 border-2 border-blue-300 flex items-center justify-center shadow-[0_0_10px_rgba(96,165,250,0.9)]">
            <span className="text-xs font-black text-white">{boardStats.manaCost}</span>
          </div>
          {card.isNFT && (
            <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-pink-600 text-white tracking-wider">NFT</span>
          )}
        </div>

        {/* Character image */}
        <div className="flex items-center justify-center h-44 pt-6 px-4 bg-black/20">
          <img src={imgSrc} alt={card.name} className="h-full object-contain drop-shadow-2xl" />
        </div>

        {/* Name + class + tier */}
        <div className="px-4 pt-2 pb-1 text-center">
          <h2 className="font-game text-white text-base tracking-wide leading-tight">{card.name}</h2>
          <p className="text-[10px] text-zinc-400">{card.characterClass} · <span className="capitalize">{card.tier}</span></p>
        </div>

        {/* Keywords */}
        {keywords.length > 0 && (
          <div className="flex flex-wrap gap-1 justify-center px-4 pb-2">
            {keywords.map((kw) => (
              <KeywordTooltip key={kw} keyword={kw}>
                <span className={`text-[10px] font-black tracking-tight px-2 py-0.5 rounded-full bg-black/40 ${KEYWORD_LABEL[kw].color} ${kw === "Direct Strike" ? "ring-1 ring-cyan-500/50" : ""}`}>
                  {KEYWORD_LABEL[kw].label}
                </span>
              </KeywordTooltip>
            ))}
          </div>
        )}

        <div className="px-3 pb-3 space-y-2">
          {/* Board stats (battle values) */}
          <div className="rounded-xl bg-black/40 p-2">
            <p className="text-[9px] text-zinc-500 font-game tracking-widest mb-1.5 text-center">BATTLE STATS</p>
            <div className="flex justify-around">
              <div className="flex flex-col items-center gap-0.5">
                <div className="w-8 h-8 rounded-full bg-red-700 border-2 border-red-400 flex items-center justify-center shadow-[0_0_8px_rgba(239,68,68,0.6)]">
                  <span className="text-sm font-black text-white">{boardStats.atk}</span>
                </div>
                <span className="text-[8px] text-red-400 font-bold">ATK</span>
              </div>
              <div className="flex flex-col items-center gap-0.5">
                <div className="w-8 h-8 rounded-full bg-emerald-800 border-2 border-emerald-400 flex items-center justify-center shadow-[0_0_8px_rgba(52,211,153,0.5)]">
                  <span className="text-sm font-black text-white">{boardStats.hp}</span>
                </div>
                <span className="text-[8px] text-emerald-400 font-bold">HP</span>
              </div>
            </div>
          </div>

          {/* Original character stats */}
          <div className="rounded-xl bg-black/30 p-2">
            <p className="text-[9px] text-zinc-500 font-game tracking-widest mb-1.5 text-center">CHARACTER STATS</p>
            <div className="grid grid-cols-4 gap-1">
              {[
                { label: "ATK", val: card.stats.atk, color: "text-red-400" },
                { label: "DEF", val: card.stats.def, color: "text-blue-400" },
                { label: "SPD", val: card.stats.spd, color: "text-emerald-400" },
                { label: "HP", val: card.stats.hp, color: "text-pink-400" },
              ].map(({ label, val, color }) => (
                <div key={label} className="flex flex-col items-center gap-0.5 bg-black/30 rounded-lg py-1">
                  <span className={`text-[11px] font-black ${color}`}>{val}</span>
                  <span className="text-[8px] text-zinc-500">{label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Ability */}
          <div className="rounded-xl bg-black/40 p-2">
            <p className="text-[9px] text-pink-400 font-black tracking-wider mb-0.5">{card.ability}</p>
            <p className="text-[9px] text-zinc-400 leading-snug">{card.abilityDescription}</p>
          </div>
        </div>

        {/* Hint */}
        <p className="text-center text-[8px] text-zinc-600 pb-2 font-game tracking-widest">CLICK OUTSIDE OR ESC TO CLOSE</p>
      </motion.div>
    </div>
  );
}

// ─── Board Minion Token ───────────────────────────────────────────────────────
function MinionToken({
  minion, isEnemy, isSelected, isTargetable, isAttacking, isHit, onClick, onDetail,
}: {
  minion: BoardMinion; isEnemy: boolean;
  isSelected?: boolean; isTargetable?: boolean;
  isAttacking?: boolean; isHit?: boolean;
  onClick?: () => void;
  onDetail?: (card: CardData) => void;
}) {
  const toSrc = useBasePath();
  const asleep = !minion.canAttack && !isEnemy && !minion.hasRush;
  const longPressRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onDetail?.(minion.card);
  };
  const handlePointerDown = () => {
    longPressRef.current = setTimeout(() => onDetail?.(minion.card), 500);
  };
  const cancelLong = () => {
    if (longPressRef.current) { clearTimeout(longPressRef.current); longPressRef.current = null; }
  };

  const keywords: string[] = [];
  if (minion.hasRush) keywords.push("Rush");
  if (minion.hasTaunt) keywords.push("Taunt");
  if (minion.hasLifesteal) keywords.push("Lifesteal");
  if (minion.isDivineShield) keywords.push("Divine Shield");
  if (minion.canAttackHero) keywords.push("Direct Strike");
  if (minion.hasBurn) keywords.push("Burn");
  if (minion.hasPoison) keywords.push("Poison");

  // Deterministic float timing so each minion bobs at a slightly different rate
  const seed = minion.instanceId.charCodeAt(minion.instanceId.length - 1) % 7;
  const floatDuration = 2.1 + seed * 0.13;
  const floatDelay = (minion.instanceId.charCodeAt(0) % 5) * 0.28;

  return (
    <motion.div
      onClick={isAttacking || isHit ? undefined : onClick}
      onContextMenu={handleContextMenu}
      onPointerDown={handlePointerDown}
      onPointerUp={cancelLong}
      onPointerLeave={cancelLong}
      initial={{ scale: 0, opacity: 0, y: isEnemy ? -20 : 20 }}
      animate={
        isAttacking
          ? { scale: 1.18, filter: "brightness(1.6) drop-shadow(0 0 10px #facc15)", y: isEnemy ? 12 : -12, opacity: 1 }
          : isHit
          ? { scale: [1, 0.88, 1.05, 0.95, 1], x: [-6, 6, -4, 4, 0], opacity: 1, filter: "brightness(2) sepia(1) hue-rotate(-20deg)" }
          : { scale: 1, opacity: 1, filter: "none" }
      }
      exit={{ scale: 0, opacity: 0, transition: { duration: 0.2 } }}
      whileHover={!isAttacking && !isHit && onClick ? { scale: 1.12, y: isEnemy ? 4 : -6 } : {}}
      whileTap={!isAttacking && !isHit && onClick ? { scale: 0.92 } : {}}
      transition={{ type: "spring", stiffness: 320, damping: 20 }}
      className={[
        "relative w-[68px] h-[84px] sm:w-20 sm:h-24 rounded-xl border-2 flex flex-col overflow-hidden transition-shadow duration-150 flex-shrink-0",
        minion.hasBurn
          ? "border-orange-500 shadow-[0_0_22px_rgba(251,146,60,1),0_0_8px_rgba(251,100,20,0.6)]"
          : minion.poisoned
          ? "border-green-400 shadow-[0_0_20px_rgba(74,222,128,0.9),0_0_8px_rgba(52,211,153,0.5)]"
          : TIER_BORDER_GLOW[minion.card.tier],
        isSelected ? "ring-2 ring-cyan-400 ring-offset-1 ring-offset-zinc-950 scale-105" : "",
        isTargetable ? "ring-2 ring-pink-500 ring-offset-1 ring-offset-zinc-950 cursor-pointer shadow-[0_0_20px_rgba(236,72,153,0.8)]" : "",
        asleep ? "opacity-55" : "",
        onClick && !isAttacking && !isHit ? "cursor-pointer" : "cursor-default",
      ].join(" ")}
    >
      {/* ── Static inner wrapper (overflow-hidden keeps everything inside card) ── */}
      <div className={`absolute inset-0 rounded-xl overflow-hidden bg-gradient-to-b ${TIER_GRADIENT[minion.card.tier]} flex flex-col`}>
        {/* Taunt border glow */}
        {minion.hasTaunt && (
          <div className="absolute inset-0 rounded-xl border-[3px] border-amber-400/70 pointer-events-none z-10" />
        )}
        {/* Divine shield shimmer */}
        {minion.isDivineShield && (
          <motion.div
            className="absolute inset-0 rounded-xl pointer-events-none bg-blue-300/15 z-10"
            animate={{ opacity: [0.15, 0.4, 0.15] }}
            transition={{ repeat: Infinity, duration: 1.5 }}
          />
        )}
        {/* Lifesteal glow */}
        {minion.hasLifesteal && (
          <div className="absolute inset-0 rounded-xl border border-pink-500/30 pointer-events-none z-10" />
        )}
        {/* Burn ability fire shimmer */}
        {minion.hasBurn && (
          <motion.div
            className="absolute inset-x-0 bottom-0 pointer-events-none z-10"
            style={{ height: "55%", background: "linear-gradient(to top, rgba(251,80,10,0.55) 0%, rgba(251,146,60,0.25) 55%, transparent 100%)" }}
            animate={{ opacity: [0.7, 1, 0.7] }}
            transition={{ repeat: Infinity, duration: 0.65 }}
          />
        )}
        {minion.hasBurn && (
          <motion.div
            className="absolute inset-0 rounded-xl pointer-events-none z-10"
            animate={{ opacity: [0, 0.18, 0] }}
            transition={{ repeat: Infinity, duration: 0.5, ease: "easeInOut" }}
            style={{ background: "rgba(251,146,60,0.25)" }}
          />
        )}
        {/* Poisoned shimmer */}
        {minion.poisoned && (
          <motion.div
            className="absolute inset-0 rounded-xl pointer-events-none z-10"
            style={{ background: "rgba(74,222,128,0.28)", border: "2px solid rgba(74,222,128,0.65)" }}
            animate={{ opacity: [0.7, 1, 0.7] }}
            transition={{ repeat: Infinity, duration: 1.1 }}
          />
        )}

        {/* Card image — only the image floats, nothing else overflows */}
        <motion.div
          className="flex-1 flex items-center justify-center pt-1 overflow-hidden"
          animate={!isAttacking && !isHit ? { y: [0, -4, 0] } : { y: 0 }}
          transition={{ duration: floatDuration, repeat: Infinity, ease: "easeInOut", delay: floatDelay, repeatType: "mirror" }}
        >
          <img src={toSrc(minion.card.image)} alt={minion.card.name} className="h-12 sm:h-14 object-contain" />
        </motion.div>

        {/* ATK | Name | HP — fixed height, never expands */}
        <div className="flex justify-between items-center px-1.5 pb-1 pt-0.5 bg-black/60 flex-shrink-0 min-h-[26px]">
          <div className="w-6 h-6 rounded-full bg-red-700 border border-red-400 flex items-center justify-center flex-shrink-0">
            <span className="text-[10px] font-black text-white">{minion.atk}</span>
          </div>
          <div className="flex flex-col items-center flex-1 mx-0.5 overflow-hidden">
            <span className="text-[7px] text-white/80 font-bold font-game truncate w-full text-center leading-tight">{minion.card.name}</span>
            {keywords.length > 0 && (
              <KeywordTooltip keyword={keywords[0]}>
                <span className={`text-[5px] font-black tracking-tight leading-none truncate ${KEYWORD_LABEL[keywords[0]].color}`}>
                  {keywords.length > 1 ? `${KEYWORD_LABEL[keywords[0]].label} +${keywords.length - 1}` : KEYWORD_LABEL[keywords[0]].label}
                </span>
              </KeywordTooltip>
            )}
          </div>
          <div className={`w-6 h-6 rounded-full border flex items-center justify-center flex-shrink-0 ${
            minion.currentHP <= 1 ? "bg-red-700 border-red-400" : "bg-emerald-800 border-emerald-400"
          }`}>
            <span className="text-[10px] font-black text-white">{minion.currentHP}</span>
          </div>
        </div>

        {/* Burn ability fire badge */}
        {minion.hasBurn && (
          <motion.div
            className="absolute top-0.5 left-0.5 bg-orange-950/95 border border-orange-400/80 rounded-full w-5 h-5 flex items-center justify-center z-20 shadow-[0_0_8px_rgba(251,146,60,0.9)]"
            animate={{ scale: [1, 1.18, 1] }}
            transition={{ repeat: Infinity, duration: 0.6 }}
          >
            <span className="text-[10px] leading-none">🔥</span>
          </motion.div>
        )}
        {/* Poisoned skull badge */}
        {minion.poisoned && (
          <motion.div
            className="absolute top-0.5 right-0.5 bg-green-950/95 border border-green-400/80 rounded-full w-5 h-5 flex items-center justify-center z-20 shadow-[0_0_8px_rgba(74,222,128,0.9)]"
            animate={{ scale: [1, 1.2, 1] }}
            transition={{ repeat: Infinity, duration: 0.85 }}
          >
            <span className="text-[10px] leading-none">☠</span>
          </motion.div>
        )}
        {/* Sleep "zzz" badge */}
        {asleep && !minion.poisoned && (
          <div className="absolute top-1 right-1 bg-zinc-700/80 rounded-full w-4 h-4 flex items-center justify-center z-20">
            <span className="text-[8px] text-zinc-300">z</span>
          </div>
        )}

        {/* Hit flash */}
        {isHit && (
          <div className="absolute inset-0 rounded-xl bg-red-500/40 pointer-events-none z-30" />
        )}
      </div>

      {/* Target crosshair — outside the float wrapper so it doesn't drift */}
      {isTargetable && !isHit && (
        <motion.div
          className="absolute inset-0 bg-pink-600/20 rounded-xl pointer-events-none"
          animate={{ opacity: [0.2, 0.4, 0.2] }}
          transition={{ repeat: Infinity, duration: 0.7 }}
        />
      )}
    </motion.div>
  );
}

// ─── Board Row (unified 5-slot grid) ─────────────────────────────────────────
function BoardRow({
  minions, isEnemy, selectedMinionId, attackingId, hitId,
  onEnemyMinionClick, onPlayerMinionClick, onDetail,
}: {
  minions: BoardMinion[]; isEnemy: boolean;
  selectedMinionId?: string | null;
  attackingId?: string | null;
  hitId?: string | null;
  onEnemyMinionClick?: (id: string) => void;
  onPlayerMinionClick?: (id: string) => void;
  onDetail?: (card: CardData) => void;
}) {
  return (
    <div className="flex items-center justify-center gap-1 sm:gap-2.5 px-2 sm:px-4">
      {Array.from({ length: MAX_BOARD_SIZE }).map((_, i) => {
        const m = minions[i];
        if (!m) {
          return (
            <div
              key={`empty-${i}`}
              className="w-[68px] h-[84px] sm:w-20 sm:h-24 rounded-xl flex-shrink-0 flex items-center justify-center"
              style={{
                background: isEnemy
                  ? "linear-gradient(145deg, rgba(239,68,68,0.07) 0%, rgba(120,20,20,0.05) 100%)"
                  : "linear-gradient(215deg, rgba(168,85,247,0.07) 0%, rgba(60,20,120,0.05) 100%)",
                border: isEnemy ? "1px solid rgba(239,68,68,0.22)" : "1px solid rgba(168,85,247,0.22)",
                boxShadow: isEnemy
                  ? "inset 0 0 12px rgba(239,68,68,0.06)"
                  : "inset 0 0 12px rgba(168,85,247,0.06)",
              }}
            >
              <div className={`w-5 h-5 rounded-full border opacity-25 ${isEnemy ? "border-rose-700" : "border-violet-700"}`} />
            </div>
          );
        }
        const isEnemyTarget = isEnemy && !!selectedMinionId && !attackingId;
        const isPlayerSelected = !isEnemy && selectedMinionId === m.instanceId;
        const isAtk = m.instanceId === attackingId;
        const isBeingHit = m.instanceId === hitId;
        return (
          <MinionToken
            key={m.instanceId}
            minion={m}
            isEnemy={isEnemy}
            isSelected={isPlayerSelected}
            isTargetable={isEnemyTarget && !isBeingHit}
            isAttacking={isAtk}
            isHit={isBeingHit}
            onClick={
              isAtk || isBeingHit
                ? undefined
                : isEnemy && onEnemyMinionClick
                ? () => onEnemyMinionClick(m.instanceId)
                : !isEnemy && onPlayerMinionClick
                ? () => onPlayerMinionClick(m.instanceId)
                : undefined
            }
            onDetail={onDetail}
          />
        );
      })}
    </div>
  );
}

// ─── Hand Card ────────────────────────────────────────────────────────────────
function HandCard({
  card, index, total, isSelected, canPlay, onClick, onDetail,
}: {
  card: CardData; index: number; total: number;
  isSelected: boolean; canPlay: boolean; onClick: () => void;
  onDetail?: (card: CardData) => void;
}) {
  const base = import.meta.env.BASE_URL;
  const imgSrc = `${base}characters/${card.image.replace("/characters/", "")}`;
  const cost = MANA_COST[card.tier];
  const center = (total - 1) / 2;
  const offset = index - center;
  const baseRotate = offset * 4;
  const baseY = -(Math.abs(offset) * 10);
  const longPressRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onDetail?.(card);
  };
  const handlePointerDown = () => {
    longPressRef.current = setTimeout(() => onDetail?.(card), 500);
  };
  const cancelLong = () => {
    if (longPressRef.current) { clearTimeout(longPressRef.current); longPressRef.current = null; }
  };

  return (
    <motion.div
      onClick={onClick}
      onContextMenu={handleContextMenu}
      onPointerDown={handlePointerDown}
      onPointerUp={cancelLong}
      onPointerLeave={cancelLong}
      animate={
        isSelected
          ? { y: baseY - 36, rotate: 0, scale: 1.13, zIndex: 50 }
          : { y: baseY, rotate: baseRotate, scale: 1, zIndex: index + 1 }
      }
      whileHover={
        !isSelected
          ? { y: baseY - 28, rotate: 0, scale: 1.1, zIndex: 50, transition: { duration: 0.15 } }
          : {}
      }
      whileTap={{ scale: 0.93 }}
      transition={{ type: "spring", stiffness: 280, damping: 24 }}
      className={[
        "relative w-[96px] sm:w-24 flex-shrink-0 rounded-xl border-2 cursor-pointer overflow-visible",
        TIER_BORDER_GLOW[card.tier],
        isSelected ? "ring-2 ring-pink-400 ring-offset-1 ring-offset-zinc-950" : "",
      ].join(" ")}
      style={{ originX: 0.5, originY: 1, position: "relative" }}
    >
      {/* Inner card content */}
      <div className={`w-full rounded-xl overflow-hidden bg-gradient-to-b ${TIER_GRADIENT[card.tier]}`}>
        {/* Mana cost gem */}
        <div className="absolute -top-2.5 -left-2.5 z-20 w-8 h-8 sm:w-7 sm:h-7 rounded-full bg-blue-700 border-2 border-blue-300 flex items-center justify-center shadow-[0_0_10px_rgba(96,165,250,0.9)]">
          <span className="text-sm sm:text-xs font-black text-white">{cost}</span>
        </div>

        {/* NFT badge */}
        {card.isNFT && (
          <div className="absolute -top-2 -right-2 z-20 bg-pink-600 border border-pink-300 rounded-sm px-1 text-[7px] font-black text-white tracking-wider">NFT</div>
        )}

        {/* Image */}
        <div className="flex items-center justify-center h-20 sm:h-20 pt-3 px-1 bg-black/20" style={{ height: "clamp(80px, 22vw, 88px)" }}>
          <img src={imgSrc} alt={card.name} className="h-full object-contain" />
        </div>

        {/* Name + tier + keyword */}
        <div className="px-1.5 pt-1 pb-0.5 bg-black/30">
          <p className="text-[11px] sm:text-[9px] font-black text-white font-game tracking-wide truncate text-center leading-tight">{card.name}</p>
          <p className="text-[9px] sm:text-[7px] text-zinc-400 text-center capitalize leading-tight">{card.tier}</p>
          {card.tier === "uncommon" && <p className="text-[8px] sm:text-[6px] text-yellow-300 font-black text-center tracking-tight leading-none">⚡RUSH</p>}
          {card.tier === "rare" && <p className="text-[8px] sm:text-[6px] text-amber-400 font-black text-center tracking-tight leading-none">🛡TAUNT</p>}
          {card.tier === "legendary" && <p className="text-[8px] sm:text-[6px] text-pink-400 font-black text-center tracking-tight leading-none">♥LIFESTEAL</p>}
          {card.tier === "legendary" && HERO_ATTACKER_IDS.has(card.characterId) && (
            <KeywordTooltip keyword="Direct Strike">
              <p className="text-[6px] text-cyan-300 font-black text-center tracking-tight leading-none">⚡DIRECT STRIKE</p>
            </KeywordTooltip>
          )}
        </div>

        {/* ATK / HP row */}
        <div className="flex justify-between items-center px-2 pb-2 bg-black/40">
          <div className="w-6 h-6 sm:w-5 sm:h-5 rounded-full bg-red-700 border border-red-400 flex items-center justify-center">
            <span className="text-[10px] sm:text-[9px] font-black text-white">{Math.max(1, Math.round(card.stats.atk / 7))}</span>
          </div>
          <div className="w-6 h-6 sm:w-5 sm:h-5 rounded-full bg-emerald-800 border border-emerald-400 flex items-center justify-center">
            <span className="text-[10px] sm:text-[9px] font-black text-white">{Math.max(1, Math.round(card.stats.def / 7))}</span>
          </div>
        </div>

        {/* Unplayable overlay */}
        {!canPlay && (
          <div className="absolute inset-0 bg-zinc-900/70 rounded-xl pointer-events-none" />
        )}

        {/* Selected pulse border */}
        {isSelected && (
          <motion.div
            className="absolute inset-0 rounded-xl pointer-events-none border-2 border-pink-400"
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ repeat: Infinity, duration: 0.7 }}
          />
        )}
      </div>
    </motion.div>
  );
}

// ─── Deck Pile ────────────────────────────────────────────────────────────────
function DeckPile({ count, isEnemy }: { count: number; isEnemy: boolean }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative w-12 h-16 rounded-lg">
        {[2, 1, 0].map((i) => (
          <div
            key={i}
            className={`absolute w-full h-full rounded-lg border-2 ${isEnemy ? "border-rose-700 bg-rose-950" : "border-violet-700 bg-violet-950"}`}
            style={{ top: `${-i * 2}px`, left: `${i * 1}px`, zIndex: i === 0 ? 3 : i === 1 ? 2 : 1 }}
          />
        ))}
        <div className="absolute inset-0 z-10 flex items-center justify-center rounded-lg bg-gradient-to-b from-violet-900/60 to-zinc-900/60 border-2 border-violet-600">
          <span className="text-white font-black text-lg">{count}</span>
        </div>
      </div>
      <span className="text-[9px] text-zinc-500 font-game tracking-wider">DECK</span>
    </div>
  );
}

// ─── Burn Fire Particles ──────────────────────────────────────────────────────
const FIRE_PARTICLES = ["🔥", "🔥", "🔥", "🔥", "🔥", "🔥", "💥", "✨"];
function BurnFireBurst() {
  const particles = FIRE_PARTICLES.map((emoji, i) => {
    const x = -40 + (i / (FIRE_PARTICLES.length - 1)) * 80;
    const delay = i * 0.055;
    const yEnd = -55 - Math.random() * 30;
    const rot = -30 + Math.random() * 60;
    return { emoji, x, delay, yEnd, rot, key: i };
  });

  return (
    <div className="absolute inset-0 pointer-events-none overflow-visible z-30 flex items-end justify-center">
      {/* Orange flash sweep */}
      <motion.div
        className="absolute inset-0 rounded-lg"
        initial={{ opacity: 0.55 }}
        animate={{ opacity: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        style={{ background: "linear-gradient(to top, rgba(251,100,20,0.45) 0%, rgba(251,146,60,0.18) 60%, transparent 100%)" }}
      />
      {/* Fire emoji particles */}
      {particles.map(({ emoji, x, delay, yEnd, rot, key }) => (
        <motion.span
          key={key}
          className="absolute bottom-2 text-lg select-none"
          style={{ left: `calc(50% + ${x}px)` }}
          initial={{ y: 0, opacity: 1, scale: 0.7, rotate: 0 }}
          animate={{ y: yEnd, opacity: 0, scale: [0.7, 1.3, 0.5], rotate: rot }}
          transition={{ duration: 0.75, delay, ease: [0.22, 1, 0.36, 1] }}
        >
          {emoji}
        </motion.span>
      ))}
    </div>
  );
}

// ─── Battle Log ───────────────────────────────────────────────────────────────
const isBurnEntry = (text: string) => text.startsWith("🔥");

function BattleLog({ logs }: { logs: BattleEntry[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [burstKey, setBurstKey] = useState<number | null>(null);
  const lastBurnId = useRef<number | null>(null);

  useEffect(() => { ref.current?.scrollIntoView({ behavior: "smooth" }); }, [logs.length]);

  useEffect(() => {
    const latestBurn = [...logs].reverse().find((l) => isBurnEntry(l.text));
    if (latestBurn && latestBurn.id !== lastBurnId.current) {
      lastBurnId.current = latestBurn.id;
      setBurstKey(Date.now());
      playBurnCrackle();
      const t = setTimeout(() => setBurstKey(null), 900);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [logs]);

  const recent = logs.slice(-12);

  return (
    <div className="relative flex-1 overflow-y-auto max-h-full min-w-0 pr-1">
      {recent.map((l) => {
        const burn = isBurnEntry(l.text);
        return (
          <motion.p
            key={l.id}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            className={[
              "text-[10px] leading-[1.5]",
              burn
                ? "font-black text-orange-400 drop-shadow-[0_0_6px_rgba(251,146,60,0.8)]"
                : LOG_COLORS[l.type],
            ].join(" ")}
          >
            {l.text}
          </motion.p>
        );
      })}
      <div ref={ref} />
      <AnimatePresence>
        {burstKey !== null && <BurnFireBurst key={burstKey} />}
      </AnimatePresence>
    </div>
  );
}

// ─── Flying Enemy Card Overlay ────────────────────────────────────────────────
function FlyingEnemyCard({ card }: { card: import("@/data/cards").CardData }) {
  const base = import.meta.env.BASE_URL;
  const imgSrc = `${base}characters/${card.image.replace("/characters/", "")}`;
  return (
    <motion.div
      className="fixed z-[200] pointer-events-none"
      style={{ top: 0, left: "50%", translateX: "-50%" }}
      initial={{ y: 72, scale: 0.7, opacity: 0, rotate: -6 }}
      animate={{ y: 220, scale: 1.15, opacity: 1, rotate: 0 }}
      exit={{ y: 260, scale: 0.85, opacity: 0 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
    >
      {/* Glow aura */}
      <motion.div
        className="absolute inset-0 rounded-2xl blur-xl"
        animate={{ opacity: [0.6, 1, 0.6] }}
        transition={{ repeat: Infinity, duration: 0.6 }}
        style={{ background: "radial-gradient(ellipse, rgba(168,85,247,0.8) 0%, transparent 70%)" }}
      />
      {/* Card */}
      <div className={[
        "relative w-24 rounded-xl border-2 overflow-hidden shadow-2xl",
        TIER_BORDER_GLOW[card.tier],
        `bg-gradient-to-b ${TIER_GRADIENT[card.tier]}`,
      ].join(" ")}>
        <div className="flex items-center justify-center h-16 bg-black/20">
          <img src={imgSrc} alt={card.name} className="h-full object-contain" />
        </div>
        <div className="px-1.5 pt-1 pb-1.5 bg-black/40 text-center">
          <p className="text-[9px] font-black text-white font-game truncate">{card.name}</p>
          <p className="text-[7px] text-zinc-400 capitalize">{card.tier}</p>
        </div>
      </div>
      {/* "PLAYED!" label */}
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25 }}
        className="absolute -bottom-7 left-1/2 -translate-x-1/2 whitespace-nowrap text-[10px] font-game tracking-widest text-purple-300 drop-shadow-lg"
      >
        ENEMY PLAYS!
      </motion.div>
    </motion.div>
  );
}

// ─── X Icon SVG ──────────────────────────────────────────────────────────────
const XIcon = ({ size = 14 }: { size?: number }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" style={{ width: size, height: size }}>
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.73-8.835L1.254 2.25H8.08l4.259 5.63zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

// ─── Game Over Screen ─────────────────────────────────────────────────────────
const TURN_SECONDS = 15;

function GameOverScreen({ game, onReset, timeBonus, difficulty }: { game: GameState; onReset: () => void; timeBonus: number; difficulty: Difficulty }) {
  const won = game.winner === "player";
  const isDraw = game.winner === "draw";
  const xpMultiplier = DIFFICULTY_CONFIGS[difficulty].xpMultiplier;
  const baseXp = won ? Math.max(20, 150 - game.turn * 8) : isDraw ? 0 : Math.min(30, 5 + game.turn * 2);
  const xp = Math.round((baseXp + (won ? timeBonus : 0)) * xpMultiplier);
  const squad = won ? Math.max(1, Math.floor(xp / 15)) : 0;
  const [logOpen, setLogOpen] = useState(false);

  // ── Leaderboard integration (skip for draws) ──
  const [handle, setHandle] = useState(getHandle);
  const [handleInput, setHandleInput] = useState("");
  const [showHandleInput, setShowHandleInput] = useState(!getHandle());
  const savedRef = useRef(false);

  // ── PIN state ──
  const [pinModal, setPinModal] = useState<{ mode: "create" | "verify"; candidate: string } | null>(null);
  const [pinLoading, setPinLoading] = useState(false);
  const [pinError, setPinError] = useState("");

  useEffect(() => {
    if (savedRef.current || isDraw) return;
    const h = getHandle();
    if (h) {
      savedRef.current = true;
      saveResult(h, won, xp, squad);
    }
  }, [won, isDraw, xp, squad]);

  const finaliseHandle = (h: string) => {
    saveHandle(h);
    const saved = getHandle();
    setHandle(saved);
    setShowHandleInput(false);
    if (!savedRef.current && !isDraw) {
      savedRef.current = true;
      saveResult(saved, won, xp, squad);
    }
  };

  const handleSaveHandle = async () => {
    const candidate = handleInput.trim();
    if (!candidate) return;
    setPinError("");
    try {
      const { hasPIN } = await checkHandlePIN(candidate);
      if (hasPIN) {
        setPinModal({ mode: "verify", candidate });
      } else {
        setPinModal({ mode: "create", candidate });
      }
    } catch {
      finaliseHandle(candidate);
    }
  };

  const handlePinSuccess = async (pin: string) => {
    if (!pinModal) return;
    setPinLoading(true);
    setPinError("");
    try {
      if (pinModal.mode === "verify") {
        const ok = await verifyPINForHandle(pinModal.candidate, pin);
        if (!ok) {
          setPinError("Wrong PIN — try again");
          setPinLoading(false);
          return;
        }
        setPinModal(null);
        finaliseHandle(pinModal.candidate);
      } else {
        await setPINForHandle(pinModal.candidate, pin);
        setPinModal(null);
        finaliseHandle(pinModal.candidate);
      }
    } catch {
      setPinError("Something went wrong. Try again.");
    }
    setPinLoading(false);
  };

  const handlePinSkip = () => {
    if (!pinModal) return;
    setPinModal(null);
    finaliseHandle(pinModal.candidate);
  };

  const myEntry = handle ? getEntry(handle) : null;
  const myRank = handle ? getRank(handle) : -1;

  const shareToX = () => {
    const gameUrl = window.location.origin + import.meta.env.BASE_URL;
    const lines = [
      isDraw
        ? `🤝 It's a DRAW! Both decks ran out after ${game.turn} turns on Parrot Card!`
        : won
          ? `🦜 I won in ${game.turn} turns on Parrot Card — The 10K Squad!`
          : `🦜 Survived ${game.turn} turns on Parrot Card — The 10K Squad!`,
      !isDraw && handle && myRank > 0
        ? `🏆 ${handle} — Rank #${myRank} | Score: ${myEntry?.totalScore ?? xp}`
        : `⚔️ Both decks empty — no winner!`,
      `Play now: ${gameUrl}`,
      `#ParrotCard #10KSquad #Monad`,
    ];
    const text = encodeURIComponent(lines.join("\n"));
    window.open(`https://x.com/intent/tweet?text=${text}`, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-6 p-8"
      style={{ background: "radial-gradient(ellipse at center, rgba(120,40,180,0.25) 0%, hsl(260 25% 6%) 70%)" }}
    >
      {/* Title */}
      <motion.div
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 180 }}
        className="text-center"
      >
        <motion.div
          animate={{ rotate: [0, -10, 10, -10, 10, 0] }}
          transition={{ delay: 0.4, duration: 0.6 }}
        >
          {isDraw
            ? <Share2 className="text-blue-400 mx-auto mb-3" size={80} />
            : won
              ? <Trophy className="text-yellow-400 mx-auto mb-3" size={80} />
              : <Skull className="text-red-500 mx-auto mb-3" size={80} />}
        </motion.div>
        <h1
          className="font-game text-6xl tracking-widest"
          style={{
            color: isDraw ? "#60a5fa" : won ? "#facc15" : "#ef4444",
            textShadow: isDraw
              ? "0 0 50px rgba(96,165,250,0.7), 6px 6px 0 #1e3a5f"
              : won
                ? "0 0 50px rgba(250,204,21,0.8), 6px 6px 0 #713f12"
                : "0 0 50px rgba(239,68,68,0.7), 6px 6px 0 #7f1d1d",
          }}
        >
          {isDraw ? "DRAW!" : won ? "VICTORY!" : "DEFEATED"}
        </h1>
        <p className="text-zinc-400 mt-2 text-sm">
          {isDraw
            ? `Both decks ran empty after ${game.turn} turns — no winner!`
            : won
              ? `Crushed the enemy in ${game.turn} turns!`
              : `Survived ${game.turn} turns — better luck next time!`}
        </p>
      </motion.div>

      {/* ── Rewards card ── */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5, type: "spring", stiffness: 200 }}
        className="w-full max-w-xs rounded-2xl border overflow-hidden"
        style={{
          borderColor: isDraw ? "rgba(96,165,250,0.3)" : won ? "rgba(250,204,21,0.4)" : "rgba(113,113,122,0.4)",
          background: isDraw
            ? "linear-gradient(135deg, rgba(15,30,60,0.8) 0%, rgba(10,10,20,0.9) 100%)"
            : won
              ? "linear-gradient(135deg, rgba(113,63,18,0.6) 0%, rgba(30,10,60,0.9) 100%)"
              : "linear-gradient(135deg, rgba(30,10,60,0.7) 0%, rgba(10,10,20,0.9) 100%)",
        }}
      >
        <div className="px-4 py-2 border-b" style={{ borderColor: isDraw ? "rgba(96,165,250,0.15)" : won ? "rgba(250,204,21,0.2)" : "rgba(113,113,122,0.2)" }}>
          <p className="text-[10px] font-game tracking-widest text-center" style={{ color: isDraw ? "#60a5fa" : won ? "#facc15" : "#a1a1aa" }}>
            {isDraw ? "🤝  DRAW — NO REWARDS" : won ? "⭐  REWARDS EARNED  ⭐" : "PARTICIPATION REWARD"}
          </p>
        </div>
        {isDraw ? (
          <div className="px-6 py-5 text-center">
            <p className="text-zinc-500 text-xs font-game tracking-wider">Both decks exhausted.</p>
            <p className="text-zinc-600 text-[10px] mt-1">No XP or $SQUAD awarded for draws.</p>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-center gap-6 px-6 py-4">
              {/* XP */}
              <motion.div
                className="flex flex-col items-center gap-1"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.7, type: "spring", stiffness: 300 }}
              >
                <div className="w-12 h-12 rounded-full flex items-center justify-center border-2"
                  style={{ background: won ? "rgba(250,204,21,0.15)" : "rgba(113,113,122,0.15)", borderColor: won ? "rgba(250,204,21,0.5)" : "rgba(113,113,122,0.4)" }}
                >
                  <Zap size={22} style={{ color: won ? "#facc15" : "#a1a1aa" }} />
                </div>
                <motion.p
                  className="text-2xl font-black font-game"
                  style={{ color: won ? "#facc15" : "#a1a1aa" }}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.9 }}
                >
                  +{xp}
                </motion.p>
                <p className="text-[9px] text-zinc-500 font-game tracking-widest">XP</p>
              </motion.div>

              {/* Divider */}
              <div className="w-px h-14 bg-zinc-700/60" />

              {/* $SQUAD */}
              <motion.div
                className="flex flex-col items-center gap-1"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.85, type: "spring", stiffness: 300 }}
              >
                <div className="w-12 h-12 rounded-full flex items-center justify-center border-2"
                  style={{ background: won ? "rgba(236,72,153,0.15)" : "rgba(113,113,122,0.1)", borderColor: won ? "rgba(236,72,153,0.5)" : "rgba(113,113,122,0.3)" }}
                >
                  <Coins size={22} style={{ color: won ? "#ec4899" : "#52525b" }} />
                </div>
                <motion.p
                  className="text-2xl font-black font-game"
                  style={{ color: won ? "#ec4899" : "#52525b" }}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 1.0 }}
                >
                  {won ? `+${squad}` : "—"}
                </motion.p>
                <p className="text-[9px] text-zinc-500 font-game tracking-widest">$SQUAD</p>
              </motion.div>
            </div>
            {won && (
              <div className="px-4 pb-3 text-center">
                <p className="text-[9px] text-zinc-600 font-game tracking-wider">
                  Completed in {game.turn} turns · time bonus: +{timeBonus} XP · faster = more
                </p>
              </div>
            )}
          </>
        )}
      </motion.div>

      {/* Summary log — collapsible */}
      <div className="w-full max-w-lg rounded-2xl border border-zinc-700/60 overflow-hidden">
        <button
          onClick={() => setLogOpen((o) => !o)}
          className="w-full flex items-center justify-between px-4 py-2.5 bg-zinc-900/80 hover:bg-zinc-800/80 transition-colors"
        >
          <div className="flex items-center gap-2">
            <ScrollText size={13} className="text-zinc-500" />
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-game">Battle Log</span>
          </div>
          <motion.div animate={{ rotate: logOpen ? 180 : 0 }} transition={{ duration: 0.2 }}>
            <ChevronDown size={14} className="text-zinc-600" />
          </motion.div>
        </button>
        <AnimatePresence initial={false}>
          {logOpen && (
            <motion.div
              key="log-body"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: "easeInOut" }}
              className="overflow-hidden"
            >
              <div className="max-h-44 overflow-y-auto bg-zinc-900/70 px-4 py-3">
                {game.logs.slice(-20).map((l) => (
                  <p
                    key={l.id}
                    className={[
                      "text-xs leading-5",
                      isBurnEntry(l.text)
                        ? "font-black text-orange-400 drop-shadow-[0_0_6px_rgba(251,146,60,0.8)]"
                        : LOG_COLORS[l.type],
                    ].join(" ")}
                  >
                    {l.text}
                  </p>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── X Handle + Leaderboard ── */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.9 }}
        className="w-full max-w-xs"
      >
        <AnimatePresence mode="wait">
          {showHandleInput ? (
            <motion.div
              key="input"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="rounded-2xl border px-4 py-3 flex flex-col gap-2"
              style={{ borderColor: "rgba(168,85,247,0.35)", background: "rgba(30,10,60,0.7)" }}
            >
              <p className="text-[10px] font-game tracking-widest text-pink-400 text-center">SET YOUR X HANDLE TO SAVE SCORE</p>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400 text-xs font-bold">@</span>
                  <input
                    value={handleInput}
                    onChange={(e) => setHandleInput(e.target.value.replace(/^@+/, ""))}
                    onKeyDown={(e) => e.key === "Enter" && handleSaveHandle()}
                    placeholder="yourhandle"
                    className="w-full pl-6 pr-2 py-1.5 bg-zinc-900 border border-zinc-700 rounded-lg text-white text-xs focus:outline-none focus:border-pink-500 placeholder-zinc-600 transition-colors"
                    autoFocus
                  />
                </div>
                <motion.button
                  whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
                  onClick={handleSaveHandle}
                  className="bg-pink-600 hover:bg-pink-500 text-white font-game text-[10px] px-3 py-1.5 rounded-lg tracking-wider transition-colors"
                >SAVE</motion.button>
              </div>
              <button onClick={() => setShowHandleInput(false)} className="text-zinc-700 hover:text-zinc-500 text-[9px] text-center transition-colors">skip for now</button>
            </motion.div>
          ) : handle ? (
            <motion.div
              key="handle"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="flex items-center justify-between rounded-2xl border px-4 py-2.5"
              style={{ borderColor: "rgba(168,85,247,0.3)", background: "rgba(30,10,60,0.6)" }}
            >
              <div>
                <p className="text-white font-bold text-sm">{handle}</p>
                {myRank > 0 && (
                  <p className="text-zinc-500 text-[10px]">Rank #{myRank} · {myEntry?.wins}W {myEntry?.losses}L · {myEntry?.totalScore} pts</p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <motion.button
                  whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.95 }}
                  onClick={shareToX}
                  className="flex items-center gap-1.5 bg-zinc-900 border border-zinc-700 hover:border-pink-500 text-zinc-300 hover:text-white text-[10px] font-bold px-3 py-1.5 rounded-xl transition-all"
                >
                  <XIcon size={12} /> SHARE
                </motion.button>
                <Link href="/leaderboard">
                  <motion.button
                    whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.95 }}
                    className="flex items-center gap-1 text-yellow-400 hover:text-yellow-300 text-[10px] font-game tracking-widest transition-colors"
                  >
                    <Trophy size={11} /> RANKS
                  </motion.button>
                </Link>
                <Link href="/profile">
                  <motion.button
                    whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.95 }}
                    className="flex items-center gap-1 text-violet-400 hover:text-violet-300 text-[10px] font-game tracking-widest transition-colors"
                  >
                    <User size={11} /> PROFILE
                  </motion.button>
                </Link>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </motion.div>

      {/* ── PIN Modal ── */}
      <AnimatePresence>
        {pinModal && (
          <PinModal
            key={pinModal.mode}
            mode={pinModal.mode}
            handle={`@${pinModal.candidate.replace(/^@/, "")}`}
            loading={pinLoading}
            error={pinError}
            onSuccess={handlePinSuccess}
            onSkip={pinModal.mode === "create" ? handlePinSkip : undefined}
            onCancel={pinModal.mode === "verify" ? () => { setPinModal(null); setPinError(""); } : undefined}
          />
        )}
      </AnimatePresence>

      <div className="flex gap-4">
        <motion.button
          onClick={onReset}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.96 }}
          className="flex items-center gap-2 bg-pink-600 hover:bg-pink-500 text-white font-game tracking-widest text-xl py-3 px-10 rounded-xl shadow-[0_0_20px_rgba(236,72,153,0.5)]"
        >
          <RotateCcw size={18} /> PLAY AGAIN
        </motion.button>
        <Link href="/">
          <motion.button
            whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
            className="flex items-center gap-2 bg-zinc-800 border border-zinc-600 text-white font-game tracking-widest text-xl py-3 px-10 rounded-xl"
          >
            <ArrowLeft size={18} /> HOME
          </motion.button>
        </Link>
      </div>
    </div>
  );
}

// ─── Difficulty Selector ──────────────────────────────────────────────────────
const DIFF_THEME = {
  easy:   { accent: "#4ade80", glow: "rgba(74,222,128,0.35)",  bg: "rgba(5,46,22,0.65)",   border: "rgba(74,222,128,0.55)",  icon: "🌿" },
  normal: { accent: "#60a5fa", glow: "rgba(96,165,250,0.35)",  bg: "rgba(15,23,42,0.65)",  border: "rgba(96,165,250,0.55)",  icon: "⚔️" },
  hard:   { accent: "#f87171", glow: "rgba(248,113,113,0.35)", bg: "rgba(69,10,10,0.65)",  border: "rgba(248,113,113,0.55)", icon: "💀" },
};
const DIFFICULTIES: Difficulty[] = ["easy", "normal", "hard"];

function DifficultyScreen({ onSelect }: { onSelect: (d: Difficulty) => void }) {
  const [selected, setSelected] = useState<Difficulty | null>(null);

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center gap-10 p-8 relative"
      style={{ background: "radial-gradient(ellipse at 50% 30%, rgba(109,40,217,0.18) 0%, rgba(10,5,25,1) 70%)" }}
    >
      {/* bg grid */}
      <div className="absolute inset-0 pointer-events-none" style={{
        backgroundImage: "linear-gradient(rgba(255,255,255,0.02) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.02) 1px,transparent 1px)",
        backgroundSize: "48px 48px",
      }} />

      <motion.div
        className="text-center z-10"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h1 className="font-game text-5xl tracking-widest text-white" style={{ textShadow: "0 0 30px rgba(139,92,246,0.8)" }}>
          CHOOSE YOUR CHALLENGE
        </h1>
        <p className="text-zinc-500 text-sm mt-3 tracking-widest uppercase">Select a difficulty before entering battle</p>
      </motion.div>

      {/* Cards row */}
      <div className="flex gap-5 z-10 flex-wrap justify-center">
        {DIFFICULTIES.map((diff, i) => {
          const cfg = DIFFICULTY_CONFIGS[diff];
          const th = DIFF_THEME[diff];
          const isSelected = selected === diff;
          return (
            <motion.div
              key={diff}
              onClick={() => setSelected(diff)}
              className="cursor-pointer w-52 rounded-2xl border-2 p-6 flex flex-col gap-4 select-none"
              style={{
                borderColor: isSelected ? th.accent : "rgba(63,63,70,0.7)",
                background: isSelected ? th.bg : "rgba(12,8,28,0.75)",
                boxShadow: isSelected ? `0 0 36px ${th.glow}, inset 0 0 20px ${th.glow}` : "none",
                transition: "border-color 0.2s, box-shadow 0.2s, background 0.2s",
              }}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1, duration: 0.4 }}
              whileHover={{ scale: 1.04, y: -4 }}
              whileTap={{ scale: 0.97 }}
            >
              {/* Icon */}
              <div className="text-5xl text-center">{th.icon}</div>

              {/* Name */}
              <h2 className="font-game text-2xl tracking-widest text-center" style={{ color: th.accent }}>
                {cfg.label.toUpperCase()}
              </h2>

              {/* Stats */}
              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-zinc-500">Enemy HP</span>
                  <span className="text-white font-bold text-sm">{cfg.enemyHP} ❤️</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-zinc-500">Enemy Hand</span>
                  <span className="text-white font-bold">{cfg.enemyHandSize} cards</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-zinc-500">Deck Power</span>
                  <span className="font-bold" style={{ color: th.accent }}>{cfg.deckLabel}</span>
                </div>
                <div className="h-px bg-zinc-800" />
                <div className="flex justify-between items-center">
                  <span className="text-zinc-500">XP Reward</span>
                  <span className="font-bold text-sm" style={{ color: th.accent }}>{cfg.xpMultiplier}×</span>
                </div>
              </div>

              {/* Description */}
              <p className="text-zinc-600 text-[10px] text-center leading-relaxed">{cfg.description}</p>

              {/* Selection indicator */}
              {isSelected && (
                <motion.div
                  className="flex items-center justify-center gap-1.5"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                >
                  <motion.div
                    className="w-2 h-2 rounded-full"
                    style={{ background: th.accent }}
                    animate={{ scale: [1, 1.6, 1], opacity: [1, 0.6, 1] }}
                    transition={{ repeat: Infinity, duration: 0.9 }}
                  />
                  <span className="text-[10px] font-bold tracking-widest uppercase" style={{ color: th.accent }}>Selected</span>
                  <motion.div
                    className="w-2 h-2 rounded-full"
                    style={{ background: th.accent }}
                    animate={{ scale: [1, 1.6, 1], opacity: [1, 0.6, 1] }}
                    transition={{ repeat: Infinity, duration: 0.9, delay: 0.45 }}
                  />
                </motion.div>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Enter Battle button */}
      <AnimatePresence>
        {selected && (
          <motion.button
            key="enter"
            initial={{ opacity: 0, y: 12, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.95 }}
            onClick={() => onSelect(selected)}
            className="font-game text-xl tracking-widest px-16 py-4 rounded-xl z-10 relative overflow-hidden"
            style={{
              background: `linear-gradient(135deg, ${DIFF_THEME[selected].accent}cc, ${DIFF_THEME[selected].accent}88)`,
              boxShadow: `0 0 30px ${DIFF_THEME[selected].glow}`,
              color: "#fff",
            }}
            whileHover={{ scale: 1.06, boxShadow: `0 0 50px ${DIFF_THEME[selected].glow}` }}
            whileTap={{ scale: 0.95 }}
          >
            ⚔️ ENTER BATTLE
          </motion.button>
        )}
      </AnimatePresence>

      <Link href="/" className="z-10">
        <button className="text-zinc-600 hover:text-zinc-400 text-xs tracking-widest uppercase transition-colors mt-2">
          ← Back to Home
        </button>
      </Link>
    </div>
  );
}

// ─── Main DeckBattle ──────────────────────────────────────────────────────────
export default function DeckBattle() {
  const [difficulty, setDifficulty] = useState<Difficulty | null>(null);
  const [game, setGame] = useState<GameState>(() => createGame()); // placeholder until difficulty chosen
  const [shake, setShake] = useState<"player" | "enemy" | null>(null);
  const [attackAnim, setAttackAnim] = useState<{
    attackerId: string;
    targetId: string;
    phase: "charging" | "impact";
    targetIsHero: boolean;
    fromEnemy: boolean;
  } | null>(null);
  const [logOpen, setLogOpen] = useState(false);
  const [flyingCard, setFlyingCard] = useState<import("@/data/cards").CardData | null>(null);
  const [turnTimeLeft, setTurnTimeLeft] = useState(TURN_SECONDS);
  const [timeBonusTotal, setTimeBonusTotal] = useState(0);
  const timeBonusRef = useRef(0);
  const [muted, setMutedState] = useState(false);
  const audioInitRef = useRef(false);
  const [turnAnnounce, setTurnAnnounce] = useState<{ turn: number; isPlayer: boolean } | null>(null);
  const [cardDetail, setCardDetail] = useState<CardData | null>(null);

  const enemyCancelRef = useRef(false);

  // ── Audio bootstrap ───────────────────────────────────────────────────────
  // Start background music on first user interaction
  useEffect(() => {
    function onFirstClick() {
      if (audioInitRef.current) return;
      audioInitRef.current = true;
      resumeContext();
      if (!isMuted()) startBackgroundMusic();
      window.removeEventListener("pointerdown", onFirstClick);
    }
    window.addEventListener("pointerdown", onFirstClick);
    return () => window.removeEventListener("pointerdown", onFirstClick);
  }, []);

  // Stop background music on unmount
  useEffect(() => {
    return () => stopBackgroundMusic();
  }, []);

  // Play turn-start sound when it becomes player's turn
  useEffect(() => {
    if (game.isPlayerTurn && !game.isEnemyThinking && game.phase === "playing" && game.turn > 1) {
      playTurnStart();
    }
  }, [game.isPlayerTurn, game.turn]);

  // Urgent timer tick at ≤4s
  useEffect(() => {
    if (game.isPlayerTurn && !game.isEnemyThinking && turnTimeLeft <= 4 && turnTimeLeft > 0) {
      playTimerUrgent();
    }
  }, [turnTimeLeft, game.isPlayerTurn, game.isEnemyThinking]);

  // Victory / Defeat sounds
  useEffect(() => {
    if (game.phase === "game-over") {
      if (game.winner === "player") playVictory();
      else playDefeat();
    }
  }, [game.phase]);

  // Turn announcement banner — fires on every turn change
  useEffect(() => {
    if (game.phase !== "playing") return;
    setTurnAnnounce({ turn: game.turn, isPlayer: game.isPlayerTurn });
    const hideTimer = setTimeout(() => setTurnAnnounce(null), 2000);
    return () => clearTimeout(hideTimer);
  }, [game.turn, game.isPlayerTurn]);

  // ── Turn countdown timer ──────────────────────────────────────────────────
  // Reset timer whenever it becomes the player's turn
  useEffect(() => {
    if (game.isPlayerTurn && !game.isEnemyThinking && game.phase === "playing") {
      setTurnTimeLeft(TURN_SECONDS);
    }
  }, [game.isPlayerTurn, game.isEnemyThinking, game.turn, game.phase]);

  // Tick down every second
  useEffect(() => {
    if (!game.isPlayerTurn || game.isEnemyThinking || game.phase !== "playing") return;
    const id = setInterval(() => {
      setTurnTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(id);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [game.isPlayerTurn, game.isEnemyThinking, game.phase, game.turn]);

  // Trigger shake
  const doShake = useCallback((side: "player" | "enemy") => {
    setShake(side);
    setTimeout(() => setShake(null), 500);
  }, []);

  const sleep = (ms: number) => new Promise<void>((res) => setTimeout(res, ms));

  // Step-by-step enemy turn animation
  const runEnemyTurnAnimated = useCallback(async (steps: EnemyTurnStep[]) => {
    enemyCancelRef.current = false;
    for (const { state: nextState, action, attackerId, targetId, targetIsHero, playedCard } of steps) {
      if (enemyCancelRef.current) break;

      if (action === "attack-minion" || action === "attack-hero") {
        // Phase 1 — charging: enemy minion glows, no damage yet
        playAttack();
        setAttackAnim({ attackerId: attackerId!, targetId: targetId ?? "hero", phase: "charging", targetIsHero: !!targetIsHero, fromEnemy: true });
        await sleep(550);
        if (enemyCancelRef.current) break;

        // Phase 2 — impact: target flashes red
        setAttackAnim((p) => p ? { ...p, phase: "impact" } : null);
        if (targetIsHero) { doShake("player"); playHeroHit(); }
        await sleep(420);
        if (enemyCancelRef.current) break;

        // Apply damage state + clear anim
        setAttackAnim(null);
        const prevBoard = game.enemy.board.length + game.player.board.length;
        setGame(nextState);
        const nextBoard = nextState.enemy.board.length + nextState.player.board.length;
        if (nextBoard < prevBoard) setTimeout(() => playMinionDeath(), 100);
        await sleep(650);

      } else if (action === "play") {
        // Show flying card animation before revealing the minion on board
        if (playedCard) {
          playCardPlay();
          setFlyingCard(playedCard);
          await sleep(650);
          if (enemyCancelRef.current) break;
          setFlyingCard(null);
        }
        setGame(nextState);
        await sleep(600);

      } else if (action === "turn-start") {
        playEnemyTurnStart();
        setGame(nextState);
        await sleep(700);

      } else {
        // turn-end: restore player turn immediately
        setGame(nextState);
      }
    }
    enemyCancelRef.current = false;
  }, [doShake]);

  const handleEndTurn = useCallback(() => {
    if (!game.isPlayerTurn || game.isEnemyThinking || attackAnim) return;
    // Accumulate time bonus: each second left = 1 bonus XP (capped to be meaningful)
    const bonus = Math.floor(turnTimeLeft * 0.8);
    timeBonusRef.current += bonus;
    setTimeBonusTotal((t) => t + bonus);
    const thinkingState = endPlayerTurn(game);
    const steps = buildEnemyTurnSteps(thinkingState);
    setGame(thinkingState);
    runEnemyTurnAnimated(steps);
  }, [game, attackAnim, runEnemyTurnAnimated, turnTimeLeft]);

  // Auto-end turn when timer hits 0 (placed after runEnemyTurnAnimated to avoid TDZ)
  useEffect(() => {
    if (turnTimeLeft !== 0 || !game.isPlayerTurn || game.isEnemyThinking || attackAnim || game.phase !== "playing") return;
    const tid = setTimeout(() => {
      setGame((g) => {
        if (!g.isPlayerTurn || g.isEnemyThinking || g.phase !== "playing") return g;
        const thinkingState = endPlayerTurn(g);
        const steps = buildEnemyTurnSteps(thinkingState);
        setTimeout(() => runEnemyTurnAnimated(steps), 0);
        return thinkingState;
      });
    }, 300);
    return () => clearTimeout(tid);
  }, [turnTimeLeft, game.isPlayerTurn, game.isEnemyThinking, attackAnim, game.phase, runEnemyTurnAnimated]);

  const handleCardClick = useCallback((idx: number) => {
    if (!game.isPlayerTurn || game.isEnemyThinking) return;
    const card = game.player.hand[idx];
    if (!card) return;
    const cost = MANA_COST[card.tier];
    if (game.selectedCardIdx === idx) {
      setGame((g) => ({ ...g, selectedCardIdx: null, selectMode: "none" }));
    } else if (cost <= game.player.mana && game.player.board.length < MAX_BOARD_SIZE) {
      setGame((g) => ({ ...g, selectedCardIdx: idx, selectedMinionId: null, selectMode: "card-selected" }));
    }
  }, [game]);

  const handlePlayCard = useCallback(() => {
    if (game.selectedCardIdx === null) return;
    playCardPlay();
    setGame((g) => playCard(g, g.selectedCardIdx!));
  }, [game.selectedCardIdx]);

  const handlePlayerMinionClick = useCallback((id: string) => {
    if (!game.isPlayerTurn || game.isEnemyThinking || !!attackAnim) return;
    setGame((g) => selectMinion(g, id));
  }, [game.isPlayerTurn, game.isEnemyThinking, attackAnim]);

  const handleEnemyMinionClick = useCallback((id: string) => {
    if (!game.selectedMinionId || attackAnim) return;
    const attackerId = game.selectedMinionId;
    playAttack();
    // Clear selection immediately so re-clicks during animation are blocked
    setGame((g) => ({ ...g, selectedMinionId: null, selectMode: "none" }));
    setAttackAnim({ attackerId, targetId: id, phase: "charging", targetIsHero: false, fromEnemy: false });
    setTimeout(() => {
      setAttackAnim((p) => p ? { ...p, phase: "impact" } : null);
      setTimeout(() => {
        doShake("enemy");
        setGame((g) => {
          // Use the captured attackerId, not whatever selectedMinionId is now
          const before = g.enemy.board.length;
          const next = attackEnemyMinion({ ...g, selectedMinionId: attackerId }, id);
          if (next.enemy.board.length < before) playMinionDeath();
          return next;
        });
        setAttackAnim(null);
      }, 420);
    }, 380);
  }, [game.selectedMinionId, attackAnim, doShake]);

  const handleAttackHero = useCallback(() => {
    if (!game.isPlayerTurn || !game.selectedMinionId || attackAnim) return;
    const hasTaunt = game.enemy.board.some((m) => m.hasTaunt);
    if (hasTaunt) return;
    const attackerId = game.selectedMinionId;
    playAttack();
    // Clear selection immediately so re-clicks during animation are blocked
    setGame((g) => ({ ...g, selectedMinionId: null, selectMode: "none" }));
    setAttackAnim({ attackerId, targetId: "hero", phase: "charging", targetIsHero: true, fromEnemy: false });
    setTimeout(() => {
      setAttackAnim((p) => p ? { ...p, phase: "impact" } : null);
      setTimeout(() => {
        doShake("enemy");
        playHeroHit();
        // Use the captured attackerId to ensure correct attacker despite any mid-animation re-selects
        setGame((g) => attackEnemyHero({ ...g, selectedMinionId: attackerId }));
        setAttackAnim(null);
      }, 420);
    }, 380);
  }, [game, attackAnim, doShake]);

  const cancelSelection = useCallback(() => {
    setGame((g) => ({ ...g, selectedCardIdx: null, selectedMinionId: null, selectMode: "none" }));
  }, []);

  const startGame = useCallback((diff: Difficulty) => {
    setDifficulty(diff);
    timeBonusRef.current = 0;
    setTimeBonusTotal(0);
    try {
      const stored = sessionStorage.getItem("parrot-card-deck");
      if (stored) {
        const ids: string[] = JSON.parse(stored);
        setGame(createGame(ids, diff));
        return;
      }
    } catch { /* ignore */ }
    setGame(createGame(undefined, diff));
  }, []);

  const resetGame = useCallback(() => {
    setDifficulty(null);
    timeBonusRef.current = 0;
    setTimeBonusTotal(0);
  }, []);

  // Show difficulty selector lobby before the game starts
  if (!difficulty) {
    return <DifficultyScreen onSelect={startGame} />;
  }

  if (game.phase === "game-over") {
    return <GameOverScreen game={game} onReset={resetGame} timeBonus={timeBonusRef.current} difficulty={difficulty} />;
  }

  const { player, enemy } = game;
  const selectedCard = game.selectedCardIdx !== null ? player.hand[game.selectedCardIdx] : null;
  const selectedMinion = game.selectedMinionId ? player.board.find((m) => m.instanceId === game.selectedMinionId) : null;
  const hasTauntOnEnemy = enemy.board.some((m) => m.hasTaunt);
  // Any minion can attack hero when enemy board is empty; Direct Strike legendaries can bypass even if board has minions
  const canAttackHero = !!game.selectedMinionId && !hasTauntOnEnemy &&
    (enemy.board.length === 0 || !!selectedMinion?.canAttackHero);
  const canEndTurn = game.isPlayerTurn && !game.isEnemyThinking;

  // ── Timer visuals (computed once, used in JSX) ────────────────────────────
  const showTimer = game.isPlayerTurn && !game.isEnemyThinking && game.phase === "playing";
  const timerPct = turnTimeLeft / TURN_SECONDS;
  const timerCritical = turnTimeLeft <= 3;
  const timerUrgent = turnTimeLeft <= 6;
  const timerBarColor = timerCritical
    ? "rgba(239,68,68,1)" : timerUrgent ? "rgba(251,146,60,1)" : "rgba(52,211,153,1)";
  const timerGlowColor = timerCritical
    ? "rgba(239,68,68,0.9)" : timerUrgent ? "rgba(251,146,60,0.6)" : "rgba(52,211,153,0.4)";

  return (
    <div
      className="h-screen flex flex-col overflow-hidden select-none relative"
      style={{ background: "hsl(260 25% 6%)" }}
    >
      {/* Board background image — 10K Squad art, desaturated + dark overlay */}
      <div
        className="absolute inset-0 pointer-events-none z-0"
        style={{
          backgroundImage: "url('/board-bg.png')",
          backgroundSize: "cover",
          backgroundPosition: "center",
          filter: "saturate(0.2) brightness(0.11) blur(3px)",
          transform: "scale(1.04)",
        }}
      />
      {/* Vignette */}
      <div className="absolute inset-0 pointer-events-none z-0"
        style={{ background: "radial-gradient(ellipse at 50% 50%, transparent 30%, rgba(0,0,0,0.7) 100%)" }}
      />
      {/* ══ TURN ANNOUNCEMENT OVERLAY ══════════════════════════════════════════ */}
      <AnimatePresence>
        {turnAnnounce && (
          <motion.div
            key={`turn-${turnAnnounce.turn}-${turnAnnounce.isPlayer}`}
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.05 }}
            transition={{ duration: 0.25, ease: "backOut" }}
            className="fixed inset-0 flex items-center justify-center pointer-events-none z-50"
          >
            <div className={[
              "flex flex-col items-center gap-1 px-12 py-5 rounded-2xl border backdrop-blur-sm",
              turnAnnounce.isPlayer
                ? "bg-violet-950/80 border-violet-400/60 shadow-[0_0_40px_rgba(139,92,246,0.5)]"
                : "bg-rose-950/80 border-rose-500/60 shadow-[0_0_40px_rgba(239,68,68,0.4)]",
            ].join(" ")}>
              <span className={[
                "font-game tracking-[0.3em] text-xs uppercase",
                turnAnnounce.isPlayer ? "text-violet-300" : "text-rose-400",
              ].join(" ")}>
                {turnAnnounce.isPlayer ? "Your Turn" : "Enemy Turn"}
              </span>
              <span className={[
                "font-game text-4xl font-bold tracking-widest",
                turnAnnounce.isPlayer ? "text-white" : "text-rose-200",
              ].join(" ")}>
                TURN {turnAnnounce.turn}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ══ TIMER ROW (top, in-flow) ════════════════════════════════════════════ */}
      <div
        className="flex-shrink-0 flex items-center justify-center gap-3 z-20 relative"
        style={{
          height: 40,
          background: showTimer
            ? "linear-gradient(90deg, transparent, rgba(10,5,30,0.85) 20%, rgba(10,5,30,0.85) 80%, transparent)"
            : "transparent",
          borderBottom: showTimer ? `1px solid ${timerBarColor}44` : "none",
        }}
      >
        {showTimer && (
          <>
            <motion.div
              animate={timerCritical ? { scale: [1, 1.35, 1] } : {}}
              transition={{ repeat: Infinity, duration: 0.45 }}
            >
              <Timer size={15} style={{ color: timerBarColor }} />
            </motion.div>
            <div
              className="relative h-3 rounded-full overflow-hidden"
              style={{ width: 180, background: "rgba(30,20,50,0.9)", border: "1px solid rgba(255,255,255,0.1)" }}
            >
              <motion.div
                className="absolute left-0 top-0 h-full rounded-full"
                style={{ background: timerBarColor, boxShadow: `0 0 10px ${timerGlowColor}` }}
                animate={{ width: `${timerPct * 100}%` }}
                transition={{ duration: 0.95, ease: "linear" }}
              />
            </div>
            <span
              className="font-game tabular-nums text-base font-bold w-6 text-right leading-none"
              style={{ color: timerBarColor, textShadow: `0 0 10px ${timerGlowColor}` }}
            >
              {turnTimeLeft}
            </span>
          </>
        )}
      </div>

      {/* ══ FLYING CARD OVERLAY ════════════════════════════════════════════════ */}
      <AnimatePresence>
        {flyingCard && <FlyingEnemyCard key="flying" card={flyingCard} />}
      </AnimatePresence>

      {/* ══ ENEMY ZONE ══════════════════════════════════════════════════════════ */}
      <div className="flex-1 flex flex-col min-h-0 relative z-10">
        {/* Enemy top strip */}
        <div className="flex items-center justify-between px-4 pt-2 pb-1 gap-2">
          {/* Hero portrait */}
          <HeroPortrait
            image={enemy.heroImage}
            hp={enemy.hp}
            maxHP={enemy.maxHP}
            armor={enemy.armor}
            isEnemy={true}
            isTargetable={canAttackHero}
            isHit={!!(attackAnim && !attackAnim.fromEnemy && attackAnim.phase === "impact" && attackAnim.targetIsHero)}
            onClick={canAttackHero ? handleAttackHero : undefined}
            burnTurns={enemy.burnTurns}
            burnDmg={enemy.burnDmg}
          />

          {/* Enemy hand */}
          <div className="flex flex-col items-center gap-1 flex-1">
            <EnemyHand count={enemy.hand.length} />
            {enemy.hand.length > 0 && (
              <span className="text-[10px] text-zinc-600">{enemy.hand.length} cards</span>
            )}
          </div>

          {/* Enemy mana + deck */}
          <div className="flex items-center gap-3">
            <ManaCrystals mana={enemy.mana} maxMana={enemy.maxMana} />
            <DeckPile count={enemy.deck.length} isEnemy={true} />
          </div>
        </div>

        {/* Turn badge */}
        <div className="flex justify-center">
          {!game.isPlayerTurn && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-rose-900/80 border border-rose-600 text-rose-300 text-[10px] font-game tracking-widest px-3 py-0.5 rounded-full"
            >
              ENEMY TURN
            </motion.div>
          )}
        </div>

        {/* Enemy board — field zone */}
        <motion.div
          className="flex-1 flex items-center justify-center relative"
          animate={shake === "player" ? { x: [-6, 6, -5, 5, -3, 0] } : {}}
          transition={{ duration: 0.4 }}
          style={{
            background: "linear-gradient(180deg, rgba(239,68,68,0.04) 0%, rgba(239,68,68,0.02) 100%)",
          }}
        >
          <BoardRow
            minions={enemy.board}
            isEnemy={true}
            selectedMinionId={game.selectedMinionId}
            attackingId={attackAnim?.fromEnemy && attackAnim.phase === "charging" ? attackAnim.attackerId : null}
            hitId={attackAnim && !attackAnim.fromEnemy && attackAnim.phase === "impact" && !attackAnim.targetIsHero ? attackAnim.targetId : null}
            onEnemyMinionClick={game.selectMode === "minion-selected" && !attackAnim && !game.isEnemyThinking ? handleEnemyMinionClick : undefined}
            onDetail={setCardDetail}
          />
        </motion.div>
      </div>

      {/* ══ FIELD DIVIDER: Battle Log + End Turn ═════════════════════════════════ */}
      <div className="relative flex items-stretch flex-shrink-0 z-10">
        {/* Glowing center line (Hearthstone/YuGiOh divider) */}
        <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-px pointer-events-none"
          style={{ background: "linear-gradient(90deg, transparent 0%, rgba(168,85,247,0.6) 20%, rgba(236,72,153,0.9) 50%, rgba(168,85,247,0.6) 80%, transparent 100%)", boxShadow: "0 0 12px rgba(236,72,153,0.5), 0 0 30px rgba(168,85,247,0.3)" }}
        />
        {/* Field zone label left */}
        <div className="absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none">
          <span className="text-[8px] text-pink-500/40 font-game tracking-widest rotate-90 inline-block">FIELD</span>
        </div>
        {/* Field zone label right */}
        <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none">
          <span className="text-[8px] text-pink-500/40 font-game tracking-widest -rotate-90 inline-block">FIELD</span>
        </div>

        <div
          className="flex items-center justify-center gap-3 sm:gap-6 px-4 sm:px-8 py-1.5 sm:py-2 border-y w-full"
          style={{
            borderColor: "rgba(168,85,247,0.3)",
            background: "linear-gradient(90deg, rgba(50,10,80,0.8) 0%, rgba(15,10,30,0.92) 40%, rgba(15,10,30,0.92) 60%, rgba(50,10,80,0.8) 100%)",
          }}
        >
          {/* Clash icon — appears during attack animation */}
          <AnimatePresence>
            {attackAnim && (
              <motion.div
                key="clash"
                initial={{ scale: 0, rotate: -20, opacity: 0 }}
                animate={{ scale: [0, 1.4, 1.1], rotate: [-20, 20, 0], opacity: 1 }}
                exit={{ scale: 0, opacity: 0 }}
                transition={{ duration: 0.35, ease: "backOut" }}
                className="flex-shrink-0"
              >
                <Swords size={22} className={attackAnim.phase === "impact" ? "text-rose-400 drop-shadow-[0_0_8px_rgba(239,68,68,0.9)]" : "text-yellow-300 drop-shadow-[0_0_8px_rgba(250,204,21,0.9)]"} />
              </motion.div>
            )}
          </AnimatePresence>

          {/* END TURN button */}
          <motion.button
            onClick={handleEndTurn}
            disabled={!canEndTurn || !!attackAnim}
            whileHover={canEndTurn && !attackAnim ? { scale: 1.05 } : {}}
            whileTap={canEndTurn && !attackAnim ? { scale: 0.95 } : {}}
            className={[
              "flex items-center gap-1.5 font-game tracking-widest text-sm py-2 px-5 rounded-xl border transition-all duration-200",
              canEndTurn && !attackAnim
                ? "bg-emerald-700 hover:bg-emerald-600 border-emerald-400 text-white shadow-[0_0_16px_rgba(52,211,153,0.5)]"
                : "bg-zinc-800/60 border-zinc-600 text-zinc-500 cursor-not-allowed",
            ].join(" ")}
          >
            {game.isEnemyThinking ? (
              <>
                <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 0.8, ease: "linear" }}>
                  <Swords size={13} />
                </motion.div>
                THINKING
              </>
            ) : (
              <>END TURN <ChevronRight size={13} /></>
            )}
          </motion.button>

          {/* Log toggle button */}
          <button
            onClick={() => setLogOpen((o) => !o)}
            className="flex-shrink-0 flex items-center gap-1 text-[10px] font-game tracking-wider text-zinc-500 hover:text-pink-400 transition-colors"
          >
            <ScrollText size={13} />
            LOG
          </button>

          {/* Mute toggle */}
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => {
              const next = !muted;
              setMutedState(next);
              setMuted(next);
            }}
            className="flex-shrink-0 flex items-center justify-center w-6 h-6 rounded-full bg-zinc-800/60 border border-zinc-700 hover:border-pink-500 transition-colors"
            title={muted ? "Unmute" : "Mute"}
          >
            {muted
              ? <VolumeX size={11} className="text-zinc-500" />
              : <Volume2 size={11} className="text-pink-400" />
            }
          </motion.button>
        </div>
      </div>

      {/* ══ PLAYER ZONE ═════════════════════════════════════════════════════════ */}
      <div className="flex-1 flex flex-col min-h-0 relative z-10">
        {/* Player board — field zone */}
        <motion.div
          className="flex-1 flex items-center justify-center relative"
          animate={shake === "enemy" ? { x: [-6, 6, -5, 5, -3, 0] } : {}}
          transition={{ duration: 0.4 }}
          style={{
            background: "linear-gradient(0deg, rgba(168,85,247,0.04) 0%, rgba(168,85,247,0.02) 100%)",
          }}
        >
          <BoardRow
            minions={player.board}
            isEnemy={false}
            selectedMinionId={game.selectedMinionId}
            attackingId={attackAnim && !attackAnim.fromEnemy ? attackAnim.attackerId : null}
            hitId={attackAnim?.fromEnemy && attackAnim.phase === "impact" && !attackAnim.targetIsHero ? attackAnim.targetId : null}
            onPlayerMinionClick={
              game.selectMode !== "minion-selected" && game.isPlayerTurn && !attackAnim && !game.isEnemyThinking
                ? handlePlayerMinionClick
                : undefined
            }
            onDetail={setCardDetail}
          />
        </motion.div>

        {/* Player bottom strip */}
        <div className="flex items-center justify-between px-4 pb-1 pt-1 gap-2">
          {/* Hero portrait */}
          <HeroPortrait
            image={player.heroImage}
            hp={player.hp}
            maxHP={player.maxHP}
            armor={player.armor}
            isEnemy={false}
            isHit={!!(attackAnim?.fromEnemy && attackAnim.phase === "impact" && attackAnim.targetIsHero)}
            burnTurns={player.burnTurns}
            burnDmg={player.burnDmg}
          />

          {/* Status message */}
          <div className="flex-1 flex flex-col items-center justify-center gap-1 px-2 min-h-[48px]">
            <AnimatePresence mode="wait">
              {selectedCard && (
                <motion.div key="play-card" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="flex items-center gap-2">
                  <button
                    onClick={handlePlayCard}
                    className="bg-pink-600 hover:bg-pink-500 text-white font-game text-sm px-5 py-1.5 rounded-xl tracking-wider border border-pink-400 shadow-[0_0_14px_rgba(236,72,153,0.5)] transition-colors"
                  >
                    PLAY {selectedCard.name.toUpperCase()}
                  </button>
                  <button onClick={cancelSelection} className="text-zinc-600 hover:text-zinc-400 text-xs">✕</button>
                </motion.div>
              )}
              {selectedMinion && !selectedCard && (
                <motion.div key="attack" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="flex items-center gap-2">
                  <span className="text-cyan-400 text-xs font-bold font-game tracking-wider">
                    ⚔ {selectedMinion.card.name} — pick a target
                  </span>
                  <button onClick={cancelSelection} className="text-zinc-600 hover:text-zinc-400 text-xs">✕</button>
                </motion.div>
              )}
              {!selectedCard && !selectedMinion && (
                <motion.span key="hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-zinc-600 text-[10px] font-game tracking-wider text-center">
                  {!game.isPlayerTurn
                    ? "Enemy is thinking..."
                    : player.hand.some((c) => MANA_COST[c.tier] <= player.mana)
                    ? "Click a card to play, or a minion to attack"
                    : "Not enough mana — attack or End Turn"}
                </motion.span>
              )}
            </AnimatePresence>
          </div>

          {/* Player mana + deck */}
          <div className="flex items-center gap-3">
            <ManaCrystals mana={player.mana} maxMana={player.maxMana} />
            <DeckPile count={player.deck.length} isEnemy={false} />
          </div>
        </div>
      </div>

      {/* ══ PLAYER HAND ══════════════════════════════════════════════════════════ */}
      <div
        className="flex-shrink-0 flex items-end justify-center gap-0.5 px-4 pb-3 pt-2 relative min-h-[155px] sm:min-h-[140px] z-10"
        style={{ background: "linear-gradient(0deg, rgba(0,0,0,0.6) 0%, transparent 100%)" }}
      >
        {/* Exit button */}
        <Link href="/">
          <motion.button
            whileHover={{ scale: 1.05 }}
            className="absolute left-3 bottom-3 flex items-center gap-1 text-zinc-600 hover:text-zinc-400 text-xs bg-zinc-900/80 border border-zinc-700 rounded-lg px-2 py-1"
          >
            <ArrowLeft size={11} /> Exit
          </motion.button>
        </Link>

        <AnimatePresence>
          {player.hand.length === 0 && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-zinc-700 text-xs font-game tracking-[0.3em] pb-4"
            >
              — EMPTY HAND —
            </motion.p>
          )}
          {player.hand.map((card, i) => {
            const cost = MANA_COST[card.tier];
            const canPlay = game.isPlayerTurn && cost <= player.mana && player.board.length < MAX_BOARD_SIZE && !attackAnim;
            return (
              <HandCard
                key={`${card.id}-${i}`}
                card={card}
                index={i}
                total={player.hand.length}
                isSelected={game.selectedCardIdx === i}
                canPlay={canPlay}
                onClick={() => handleCardClick(i)}
                onDetail={setCardDetail}
              />
            );
          })}
        </AnimatePresence>
      </div>

      {/* ══ CARD DETAIL MODAL ════════════════════════════════════════════════════ */}
      <AnimatePresence>
        {cardDetail && (
          <CardDetailModal
            key="card-detail"
            card={cardDetail}
            onClose={() => setCardDetail(null)}
          />
        )}
      </AnimatePresence>

      {/* ══ COLLAPSIBLE BATTLE LOG PANEL (bottom-right) ══════════════════════════ */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-0">
        {/* Expanded log panel */}
        <AnimatePresence>
          {logOpen && (
            <motion.div
              key="log-panel"
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.95 }}
              transition={{ type: "spring", stiffness: 320, damping: 28 }}
              className="mb-2 w-72 max-h-60 flex flex-col rounded-2xl border overflow-hidden shadow-2xl"
              style={{
                borderColor: "rgba(168,85,247,0.4)",
                background: "linear-gradient(135deg, rgba(30,10,60,0.97) 0%, rgba(10,10,25,0.97) 100%)",
                backdropFilter: "blur(12px)",
              }}
            >
              {/* Header */}
              <div className="flex items-center justify-between px-3 py-2 border-b" style={{ borderColor: "rgba(168,85,247,0.25)" }}>
                <div className="flex items-center gap-1.5">
                  <Zap size={11} className="text-pink-500" />
                  <span className="text-[10px] font-game tracking-widest text-zinc-400 uppercase">Battle Log</span>
                </div>
                <button onClick={() => setLogOpen(false)} className="text-zinc-600 hover:text-zinc-300 transition-colors">
                  <X size={12} />
                </button>
              </div>
              {/* Scrollable log */}
              <div className="flex-1 overflow-y-auto px-3 py-2">
                <BattleLog logs={game.logs} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Tab button */}
        <motion.button
          onClick={() => setLogOpen((o) => !o)}
          whileHover={{ scale: 1.06 }}
          whileTap={{ scale: 0.94 }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[10px] font-game tracking-widest transition-all duration-200 shadow-lg"
          style={{
            borderColor: logOpen ? "rgba(168,85,247,0.6)" : "rgba(168,85,247,0.3)",
            background: logOpen
              ? "linear-gradient(135deg, rgba(88,28,135,0.9), rgba(30,10,60,0.95))"
              : "rgba(15,10,30,0.85)",
            color: logOpen ? "#e879f9" : "#71717a",
          }}
        >
          <ScrollText size={11} />
          LOG
          <motion.div animate={{ rotate: logOpen ? 180 : 0 }} transition={{ duration: 0.2 }}>
            <ChevronUp size={10} />
          </motion.div>
          {/* Unread dot — pulses when log grows */}
          {!logOpen && (
            <motion.div
              key={game.logs.length}
              initial={{ scale: 1.6, opacity: 1 }}
              animate={{ scale: 1, opacity: 1 }}
              className="w-1.5 h-1.5 rounded-full bg-pink-500"
            />
          )}
        </motion.button>
      </div>
    </div>
  );
}
