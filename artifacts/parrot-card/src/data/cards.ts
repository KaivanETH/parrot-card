export type Tier = "common" | "uncommon" | "rare" | "legendary";

export type CharacterClass =
  | "Balanced"
  | "Speed"
  | "Defense"
  | "Royalty"
  | "Attack"
  | "Stealth"
  | "Dark"
  | "Agility";

export interface CardStats {
  atk: number;
  def: number;
  spd: number;
  hp: number;
}

export interface CardData {
  id: string;
  characterId: number;
  name: string;
  tier: Tier;
  characterClass: CharacterClass;
  image: string;
  stats: CardStats;
  isNFT: boolean;
  description: string;
  ability: string;
  abilityDescription: string;
}

const tierMultiplier: Record<Tier, number> = {
  common: 1,
  uncommon: 1.5,
  rare: 2.2,
  legendary: 3.5,
};

const tierBaseHP: Record<Tier, number> = {
  common: 80,
  uncommon: 110,
  rare: 150,
  legendary: 220,
};

interface CharacterBase {
  id: number;
  name: string;
  characterClass: CharacterClass;
  image: string;
  baseAtk: number;
  baseDef: number;
  baseSpd: number;
  description: string;
  abilities: Record<Tier, { name: string; desc: string }>;
}

const characters: CharacterBase[] = [
  {
    id: 1,
    name: "Chill King",
    characterClass: "Balanced",
    image: "/characters/chill-king.png",
    baseAtk: 18,
    baseDef: 18,
    baseSpd: 16,
    description: "A laid-back ruler who dominates through calm precision.",
    abilities: {
      common: { name: "Chill Strike", desc: "Deal 1x ATK damage." },
      uncommon: { name: "Cool Combo", desc: "Deal 1.2x ATK damage twice." },
      rare: { name: "Ice Throne", desc: "Deal 1.5x ATK and reduce enemy SPD by 20%." },
      legendary: { name: "Absolute Zero", desc: "Deal 2x ATK and freeze enemy for 1 turn." },
    },
  },
  {
    id: 2,
    name: "Sup Guy",
    characterClass: "Speed",
    image: "/characters/sup-guy.png",
    baseAtk: 14,
    baseDef: 12,
    baseSpd: 28,
    description: "The fastest in the squad — blink and you'll miss the attack.",
    abilities: {
      common: { name: "Quick Peck", desc: "Deal 1x ATK. Go first always." },
      uncommon: { name: "Speed Rush", desc: "Deal 1.3x ATK. Always attacks first." },
      rare: { name: "Lightning Dash", desc: "Attack twice with 1x ATK each." },
      legendary: { name: "Sonic Burst", desc: "Attack three times with 0.9x ATK each." },
    },
  },
  {
    id: 3,
    name: "Hoodie Bro",
    characterClass: "Defense",
    image: "/characters/hoodie-bro.png",
    baseAtk: 12,
    baseDef: 28,
    baseSpd: 12,
    description: "Built like a fortress. Takes hits so the squad doesn't have to.",
    abilities: {
      common: { name: "Block", desc: "Reduce incoming damage by 10%." },
      uncommon: { name: "Iron Shell", desc: "Reduce incoming damage by 20%." },
      rare: { name: "Fortress Mode", desc: "Reduce incoming damage by 35% and counter for 0.5x ATK." },
      legendary: { name: "Unbreakable", desc: "Negate first hit. Counter for 1.5x ATK." },
    },
  },
  {
    id: 4,
    name: "Royal King",
    characterClass: "Royalty",
    image: "/characters/royal-king.png",
    baseAtk: 16,
    baseDef: 20,
    baseSpd: 14,
    description: "Born to lead. Commands the battlefield with regal authority.",
    abilities: {
      common: { name: "Royal Command", desc: "Deal 1x ATK and heal 5 HP." },
      uncommon: { name: "Kingly Strike", desc: "Deal 1.2x ATK and heal 10 HP." },
      rare: { name: "Crown Judgment", desc: "Deal 1.5x ATK and heal 20 HP." },
      legendary: { name: "Divine Authority", desc: "Deal 2x ATK and restore 40 HP." },
    },
  },
  {
    id: 5,
    name: "The Don",
    characterClass: "Attack",
    image: "/characters/the-don.png",
    baseAtk: 30,
    baseDef: 10,
    baseSpd: 14,
    description: "Make an offer they can't refuse — usually a fist to the beak.",
    abilities: {
      common: { name: "Don's Punch", desc: "Deal 1.2x ATK damage." },
      uncommon: { name: "Family Business", desc: "Deal 1.5x ATK damage." },
      rare: { name: "Mob Assault", desc: "Deal 2x ATK damage." },
      legendary: { name: "Godfather's Wrath", desc: "Deal 3x ATK. Opponent can't heal next turn." },
    },
  },
  {
    id: 6,
    name: "Fish Head",
    characterClass: "Stealth",
    image: "/characters/fish-head.png",
    baseAtk: 20,
    baseDef: 15,
    baseSpd: 22,
    description: "Unpredictable. Smells like the sea. Hits like a wave.",
    abilities: {
      common: { name: "Surprise Bite", desc: "Deal 1x ATK. 20% chance to stun." },
      uncommon: { name: "Shadow Swim", desc: "Deal 1.2x ATK. 30% dodge next attack." },
      rare: { name: "Deep Sea Ambush", desc: "Deal 1.5x ATK. 40% dodge next attack." },
      legendary: { name: "Leviathan Strike", desc: "Deal 2.5x ATK and ignore 50% of enemy DEF." },
    },
  },
  {
    id: 7,
    name: "Skull Lord",
    characterClass: "Dark",
    image: "/characters/skull-lord.png",
    baseAtk: 26,
    baseDef: 8,
    baseSpd: 18,
    description: "Death given feathers. Pure chaos, pure destruction.",
    abilities: {
      common: { name: "Bone Claw", desc: "Deal 1x ATK. Ignore 10% DEF." },
      uncommon: { name: "Soul Drain", desc: "Deal 1.3x ATK. Steal 5 HP." },
      rare: { name: "Cursed Strike", desc: "Deal 1.8x ATK. Poison enemy (5 dmg/turn)." },
      legendary: { name: "Death Sentence", desc: "Deal 2.5x ATK. If enemy HP < 30%, instant KO." },
    },
  },
  {
    id: 8,
    name: "Flame Baller",
    characterClass: "Agility",
    image: "/characters/flame-baller.png",
    baseAtk: 22,
    baseDef: 14,
    baseSpd: 24,
    description: "On fire — literally. Fast, fierce, and never backs down.",
    abilities: {
      common: { name: "Fireball", desc: "Deal 1x ATK as fire damage." },
      uncommon: { name: "Slam Dunk", desc: "Deal 1.3x ATK. Burn enemy (3 dmg/turn)." },
      rare: { name: "Inferno Drive", desc: "Deal 1.6x ATK. Burn enemy (8 dmg/turn)." },
      legendary: { name: "Solar Flare", desc: "Deal 2.2x ATK to all enemies. Burn (10 dmg/turn)." },
    },
  },
];

const tiers: Tier[] = ["common", "uncommon", "rare", "legendary"];

export const ALL_CARDS: CardData[] = characters.flatMap((char) =>
  tiers.map((tier): CardData => {
    const mult = tierMultiplier[tier];
    return {
      id: `${char.id}-${tier}`,
      characterId: char.id,
      name: char.name,
      tier,
      characterClass: char.characterClass,
      image: char.image,
      isNFT: tier === "rare" || tier === "legendary",
      description: char.description,
      ability: char.abilities[tier].name,
      abilityDescription: char.abilities[tier].desc,
      stats: {
        atk: Math.round(char.baseAtk * mult),
        def: Math.round(char.baseDef * mult),
        spd: Math.round(char.baseSpd * mult),
        hp: tierBaseHP[tier],
      },
    };
  })
);

export const STARTER_DECK_IDS = [
  "1-common",
  "2-common",
  "3-common",
  "5-common",
  "6-common",
  "8-common",
];

export const getCardById = (id: string): CardData | undefined =>
  ALL_CARDS.find((c) => c.id === id);

export const getCardsByTier = (tier: Tier): CardData[] =>
  ALL_CARDS.filter((c) => c.tier === tier);

export const TIER_COLORS: Record<Tier, { border: string; bg: string; glow: string; label: string }> = {
  common: {
    border: "border-zinc-500",
    bg: "bg-zinc-800",
    glow: "",
    label: "text-zinc-400",
  },
  uncommon: {
    border: "border-emerald-500",
    bg: "bg-emerald-950",
    glow: "shadow-[0_0_12px_rgba(16,185,129,0.4)]",
    label: "text-emerald-400",
  },
  rare: {
    border: "border-blue-400",
    bg: "bg-blue-950",
    glow: "shadow-[0_0_16px_rgba(96,165,250,0.5)]",
    label: "text-blue-400",
  },
  legendary: {
    border: "border-yellow-400",
    bg: "bg-yellow-950",
    glow: "shadow-[0_0_24px_rgba(250,204,21,0.6)]",
    label: "text-yellow-400",
  },
};
