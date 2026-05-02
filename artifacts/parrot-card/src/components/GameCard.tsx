import { motion } from "framer-motion";
import { Zap, Shield, Wind, Heart } from "lucide-react";
import { CardData, Tier } from "@/data/cards";

const TIER_STYLES: Record<Tier, { border: string; glow: string; badge: string; bg: string; label: string }> = {
  common: {
    border: "border-zinc-500",
    glow: "",
    badge: "bg-zinc-700 text-zinc-300",
    bg: "bg-gradient-to-b from-zinc-800 to-zinc-900",
    label: "COMMON",
  },
  uncommon: {
    border: "border-emerald-500",
    glow: "shadow-[0_0_14px_rgba(16,185,129,0.45)]",
    badge: "bg-emerald-900 text-emerald-300",
    bg: "bg-gradient-to-b from-emerald-950 to-zinc-900",
    label: "UNCOMMON",
  },
  rare: {
    border: "border-blue-400",
    glow: "shadow-[0_0_18px_rgba(96,165,250,0.55)]",
    badge: "bg-blue-900 text-blue-300",
    bg: "bg-gradient-to-b from-blue-950 to-zinc-900",
    label: "RARE",
  },
  legendary: {
    border: "border-yellow-400",
    glow: "shadow-[0_0_28px_rgba(250,204,21,0.7),0_0_60px_rgba(250,204,21,0.2)]",
    badge: "bg-yellow-900 text-yellow-300",
    bg: "bg-gradient-to-b from-yellow-950 to-zinc-900",
    label: "LEGENDARY",
  },
};

interface GameCardProps {
  card: CardData;
  onClick?: () => void;
  selected?: boolean;
  compact?: boolean;
  showHP?: boolean;
  currentHP?: number;
}

export default function GameCard({ card, onClick, selected, compact, showHP, currentHP }: GameCardProps) {
  const style = TIER_STYLES[card.tier];
  const basePath = import.meta.env.BASE_URL;
  const imgSrc = `${basePath}characters/${card.image.replace("/characters/", "")}`;
  const hpPercent = showHP && currentHP !== undefined ? Math.max(0, (currentHP / card.stats.hp) * 100) : 100;

  return (
    <motion.div
      data-testid={`card-${card.id}`}
      onClick={onClick}
      whileHover={onClick ? { scale: 1.04, y: -4 } : {}}
      whileTap={onClick ? { scale: 0.97 } : {}}
      className={[
        "relative rounded-xl border-2 cursor-pointer select-none transition-all duration-200",
        style.border,
        style.glow,
        style.bg,
        selected ? "ring-4 ring-pink-500 ring-offset-2 ring-offset-zinc-900 scale-105" : "",
        compact ? "w-40" : "w-52",
      ].join(" ")}
    >
      {/* Tier badge */}
      <div className="absolute top-2 left-2 z-10">
        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded font-game tracking-wider ${style.badge}`}>
          {style.label}
        </span>
      </div>

      {/* NFT badge */}
      {card.isNFT && (
        <div className="absolute top-2 right-2 z-10">
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-pink-600 text-white font-game tracking-wider">
            NFT
          </span>
        </div>
      )}

      {/* Character image */}
      <div className={`relative flex items-center justify-center overflow-hidden rounded-t-xl ${compact ? "h-32" : "h-44"}`}>
        <img
          src={imgSrc}
          alt={card.name}
          className="h-full object-contain drop-shadow-xl"
          loading="lazy"
        />
        {card.tier === "legendary" && (
          <div className="absolute inset-0 bg-gradient-to-t from-yellow-900/40 to-transparent pointer-events-none" />
        )}
      </div>

      {/* HP bar if in battle */}
      {showHP && currentHP !== undefined && (
        <div className="px-2 pt-1">
          <div className="h-2 bg-zinc-700 rounded-full overflow-hidden">
            <motion.div
              className={`h-full rounded-full ${hpPercent > 50 ? "hp-bar-player" : hpPercent > 25 ? "bg-yellow-400" : "bg-red-500"}`}
              initial={false}
              animate={{ width: `${hpPercent}%` }}
              transition={{ duration: 0.5, ease: "easeOut" }}
            />
          </div>
          <p className="text-[10px] text-center text-zinc-400 mt-0.5">
            {currentHP} / {card.stats.hp} HP
          </p>
        </div>
      )}

      {/* Card info */}
      <div className="p-2">
        <h3 className={`font-game text-white tracking-wide truncate ${compact ? "text-sm" : "text-base"}`}>
          {card.name}
        </h3>
        <p className="text-[10px] text-zinc-400 truncate mb-1">{card.characterClass}</p>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-1">
          <div className="flex items-center gap-1 bg-black/30 rounded px-1 py-0.5">
            <Zap size={10} className="text-red-400 shrink-0" />
            <span className="text-[10px] text-zinc-300 font-bold">{card.stats.atk}</span>
          </div>
          <div className="flex items-center gap-1 bg-black/30 rounded px-1 py-0.5">
            <Shield size={10} className="text-blue-400 shrink-0" />
            <span className="text-[10px] text-zinc-300 font-bold">{card.stats.def}</span>
          </div>
          <div className="flex items-center gap-1 bg-black/30 rounded px-1 py-0.5">
            <Wind size={10} className="text-emerald-400 shrink-0" />
            <span className="text-[10px] text-zinc-300 font-bold">{card.stats.spd}</span>
          </div>
          <div className="flex items-center gap-1 bg-black/30 rounded px-1 py-0.5">
            <Heart size={10} className="text-pink-400 shrink-0" />
            <span className="text-[10px] text-zinc-300 font-bold">{card.stats.hp}</span>
          </div>
        </div>

        {/* Ability */}
        {!compact && (
          <div className="mt-1.5 bg-black/40 rounded px-1.5 py-1">
            <p className="text-[10px] text-pink-300 font-bold truncate">{card.ability}</p>
            <p className="text-[9px] text-zinc-400 leading-tight line-clamp-2 mt-0.5">{card.abilityDescription}</p>
          </div>
        )}
      </div>
    </motion.div>
  );
}
