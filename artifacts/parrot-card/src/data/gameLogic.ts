import { CardData } from "./cards";

export type BattlePhase =
  | "select"
  | "player-turn"
  | "enemy-turn"
  | "result"
  | "animation";

export type StatusEffect = {
  type: "burn" | "poison" | "frozen" | "stunned";
  damage?: number;
  turnsLeft: number;
};

export interface BattleFighter {
  card: CardData;
  currentHP: number;
  maxHP: number;
  statusEffects: StatusEffect[];
  dodgeChance: number;
  damageReduction: number;
}

export interface BattleLog {
  id: number;
  message: string;
  type: "player" | "enemy" | "system" | "heal" | "status";
}

export interface BattleState {
  phase: BattlePhase;
  player: BattleFighter | null;
  enemy: BattleFighter | null;
  turn: number;
  logs: BattleLog[];
  winner: "player" | "enemy" | null;
  lastPlayerDamage: number;
  lastEnemyDamage: number;
}

let logIdCounter = 0;

function createLog(
  message: string,
  type: BattleLog["type"] = "system"
): BattleLog {
  return { id: ++logIdCounter, message, type };
}

export function createFighter(card: CardData): BattleFighter {
  return {
    card,
    currentHP: card.stats.hp,
    maxHP: card.stats.hp,
    statusEffects: [],
    dodgeChance: 0,
    damageReduction: 0,
  };
}

function calcDamage(atk: number, def: number, multiplier: number): number {
  const raw = atk * multiplier;
  const reduced = raw * (1 - def / (def + 50));
  return Math.max(1, Math.round(reduced));
}

export interface AbilityResult {
  playerFighter: BattleFighter;
  enemyFighter: BattleFighter;
  logs: BattleLog[];
  damageDealt: number;
}

export function usePlayerAbility(
  player: BattleFighter,
  enemy: BattleFighter
): AbilityResult {
  const logs: BattleLog[] = [];
  let p = { ...player, statusEffects: [...player.statusEffects] };
  let e = { ...enemy, statusEffects: [...enemy.statusEffects] };
  let totalDamage = 0;

  const card = p.card;
  const tier = card.tier;
  const abilityName = card.ability;

  // Ability logic by character + tier
  const atk = card.stats.atk;
  const enemyDef = e.damageReduction > 0 ? card.stats.atk * (1 - e.damageReduction) : card.stats.atk;

  if (card.characterId === 1) {
    // Chill King
    const mults = { common: 1, uncommon: 1.2, rare: 1.5, legendary: 2 };
    const dmg = calcDamage(atk, e.card.stats.def, mults[tier]);
    e.currentHP = Math.max(0, e.currentHP - dmg);
    totalDamage = dmg;
    logs.push(createLog(`You use ${abilityName}! Deal ${dmg} damage.`, "player"));
    if (tier === "rare") {
      e.statusEffects.push({ type: "stunned", turnsLeft: 1 });
      logs.push(createLog("Enemy SPD reduced!", "status"));
    }
    if (tier === "legendary") {
      e.statusEffects.push({ type: "frozen", turnsLeft: 1 });
      logs.push(createLog("Enemy is FROZEN for 1 turn!", "status"));
    }
  } else if (card.characterId === 2) {
    // Sup Guy - speed multi-attacks
    const attacks: Record<string, number[]> = {
      common: [1],
      uncommon: [1.3],
      rare: [1, 1],
      legendary: [0.9, 0.9, 0.9],
    };
    const hits = attacks[tier];
    hits.forEach((mult, i) => {
      const dmg = calcDamage(atk, e.card.stats.def, mult);
      e.currentHP = Math.max(0, e.currentHP - dmg);
      totalDamage += dmg;
      logs.push(createLog(`Hit ${i + 1}: ${dmg} damage!`, "player"));
    });
    logs.push(createLog(`${abilityName} deals total ${totalDamage} damage!`, "player"));
  } else if (card.characterId === 3) {
    // Hoodie Bro - defense
    const reductions: Record<string, number> = { common: 0.1, uncommon: 0.2, rare: 0.35, legendary: 0.5 };
    p.damageReduction = reductions[tier];
    const counterMults: Record<string, number> = { common: 0, uncommon: 0, rare: 0.5, legendary: 1.5 };
    const counter = counterMults[tier];
    if (counter > 0) {
      const dmg = calcDamage(atk, e.card.stats.def, counter);
      e.currentHP = Math.max(0, e.currentHP - dmg);
      totalDamage = dmg;
      logs.push(createLog(`${abilityName}! Block activated + counter ${dmg} damage!`, "player"));
    } else {
      logs.push(createLog(`${abilityName}! Damage reduction ${Math.round(reductions[tier] * 100)}% active!`, "player"));
    }
    if (tier === "legendary") {
      logs.push(createLog("First incoming hit negated!", "status"));
    }
  } else if (card.characterId === 4) {
    // Royal King - attack + heal
    const healAmounts: Record<string, number> = { common: 5, uncommon: 10, rare: 20, legendary: 40 };
    const mults: Record<string, number> = { common: 1, uncommon: 1.2, rare: 1.5, legendary: 2 };
    const dmg = calcDamage(atk, e.card.stats.def, mults[tier]);
    const heal = healAmounts[tier];
    e.currentHP = Math.max(0, e.currentHP - dmg);
    p.currentHP = Math.min(p.maxHP, p.currentHP + heal);
    totalDamage = dmg;
    logs.push(createLog(`${abilityName}! Deal ${dmg} damage and heal ${heal} HP!`, "heal"));
  } else if (card.characterId === 5) {
    // The Don - heavy attack
    const mults: Record<string, number> = { common: 1.2, uncommon: 1.5, rare: 2, legendary: 3 };
    const dmg = calcDamage(atk, e.card.stats.def, mults[tier]);
    e.currentHP = Math.max(0, e.currentHP - dmg);
    totalDamage = dmg;
    logs.push(createLog(`${abilityName}! MASSIVE hit for ${dmg} damage!`, "player"));
    if (tier === "legendary") {
      logs.push(createLog("Enemy cannot heal next turn!", "status"));
    }
  } else if (card.characterId === 6) {
    // Fish Head - stealth
    const mults: Record<string, number> = { common: 1, uncommon: 1.2, rare: 1.5, legendary: 2.5 };
    const dodges: Record<string, number> = { common: 0.2, uncommon: 0.3, rare: 0.4, legendary: 0 };
    const dmg = calcDamage(atk, e.card.stats.def, mults[tier]);
    e.currentHP = Math.max(0, e.currentHP - dmg);
    totalDamage = dmg;
    p.dodgeChance = dodges[tier];
    if (tier === "legendary") {
      const defIgnore = dmg + Math.round(e.card.stats.def * 0.5);
      totalDamage = defIgnore;
      logs.push(createLog(`${abilityName}! Ignore 50% DEF! Deal ${defIgnore} damage!`, "player"));
    } else {
      logs.push(createLog(`${abilityName}! ${dmg} damage. Dodge chance: ${Math.round(dodges[tier] * 100)}%`, "player"));
    }
    if (tier === "common") {
      if (Math.random() < 0.2) {
        e.statusEffects.push({ type: "stunned", turnsLeft: 1 });
        logs.push(createLog("Enemy is STUNNED!", "status"));
      }
    }
  } else if (card.characterId === 7) {
    // Skull Lord - dark
    const mults: Record<string, number> = { common: 1, uncommon: 1.3, rare: 1.8, legendary: 2.5 };
    const dmg = calcDamage(atk, e.card.stats.def, mults[tier]);
    e.currentHP = Math.max(0, e.currentHP - dmg);
    totalDamage = dmg;
    logs.push(createLog(`${abilityName}! Deal ${dmg} damage!`, "player"));
    if (tier === "uncommon") {
      const steal = 5;
      p.currentHP = Math.min(p.maxHP, p.currentHP + steal);
      logs.push(createLog(`Soul drain: steal ${steal} HP!`, "heal"));
    }
    if (tier === "rare") {
      e.statusEffects.push({ type: "poison", damage: 5, turnsLeft: 3 });
      logs.push(createLog("Enemy is POISONED (5 dmg/turn)!", "status"));
    }
    if (tier === "legendary") {
      if (e.currentHP / e.maxHP < 0.3) {
        e.currentHP = 0;
        logs.push(createLog("DEATH SENTENCE! Enemy instantly defeated!", "status"));
      }
    }
  } else if (card.characterId === 8) {
    // Flame Baller
    const mults: Record<string, number> = { common: 1, uncommon: 1.3, rare: 1.6, legendary: 2.2 };
    const burnDmg: Record<string, number> = { common: 0, uncommon: 3, rare: 8, legendary: 10 };
    const dmg = calcDamage(atk, e.card.stats.def, mults[tier]);
    e.currentHP = Math.max(0, e.currentHP - dmg);
    totalDamage = dmg;
    logs.push(createLog(`${abilityName}! ${dmg} fire damage!`, "player"));
    if (burnDmg[tier] > 0) {
      e.statusEffects.push({ type: "burn", damage: burnDmg[tier], turnsLeft: 3 });
      logs.push(createLog(`Enemy is BURNING (${burnDmg[tier]} dmg/turn)!`, "status"));
    }
  }

  return { playerFighter: p, enemyFighter: e, logs, damageDealt: totalDamage };
}

export function applyStatusEffects(
  fighter: BattleFighter,
  targetName: string
): { fighter: BattleFighter; logs: BattleLog[]; totalDamage: number } {
  const logs: BattleLog[] = [];
  let f = { ...fighter, statusEffects: [...fighter.statusEffects] };
  let totalDamage = 0;

  f.statusEffects = f.statusEffects
    .map((effect) => {
      if (effect.type === "burn" || effect.type === "poison") {
        const dmg = effect.damage ?? 0;
        f.currentHP = Math.max(0, f.currentHP - dmg);
        totalDamage += dmg;
        logs.push(
          createLog(
            `${targetName} takes ${dmg} ${effect.type} damage!`,
            "status"
          )
        );
        return { ...effect, turnsLeft: effect.turnsLeft - 1 };
      }
      return { ...effect, turnsLeft: effect.turnsLeft - 1 };
    })
    .filter((e) => e.turnsLeft > 0);

  return { fighter: f, logs, totalDamage };
}

export function enemyAttack(
  enemy: BattleFighter,
  player: BattleFighter
): { playerFighter: BattleFighter; logs: BattleLog[]; damageDealt: number } {
  const logs: BattleLog[] = [];

  // Check if enemy is frozen/stunned
  const isFrozen = enemy.statusEffects.some(
    (e) => e.type === "frozen" || e.type === "stunned"
  );
  if (isFrozen) {
    logs.push(createLog("Enemy is frozen/stunned and cannot attack!", "system"));
    return { playerFighter: player, logs, damageDealt: 0 };
  }

  // Check player dodge
  if (player.dodgeChance > 0 && Math.random() < player.dodgeChance) {
    player = { ...player, dodgeChance: 0 };
    logs.push(createLog("You DODGED the enemy attack!", "player"));
    return { playerFighter: player, logs, damageDealt: 0 };
  }

  const atk = enemy.card.stats.atk;
  const tierMultipliers: Record<string, number> = {
    common: 1,
    uncommon: 1.15,
    rare: 1.3,
    legendary: 1.5,
  };
  const mult = tierMultipliers[enemy.card.tier];
  let dmg = calcDamage(atk, player.card.stats.def, mult);

  // Apply player damage reduction
  if (player.damageReduction > 0) {
    dmg = Math.round(dmg * (1 - player.damageReduction));
    player = { ...player, damageReduction: 0 };
  }

  const p = { ...player, currentHP: Math.max(0, player.currentHP - dmg) };
  logs.push(createLog(`Enemy attacks for ${dmg} damage!`, "enemy"));
  return { playerFighter: p, logs, damageDealt: dmg };
}

export function getEnemyCard(playerCard: CardData, allCards: CardData[]): CardData {
  // Enemy is random card of same or adjacent tier
  const tierOrder: Record<string, number> = {
    common: 0,
    uncommon: 1,
    rare: 2,
    legendary: 3,
  };
  const playerTierIndex = tierOrder[playerCard.tier];
  const maxTier = Math.min(3, playerTierIndex + 1);
  const minTier = Math.max(0, playerTierIndex - 1);
  const tierNames = ["common", "uncommon", "rare", "legendary"];

  const eligible = allCards.filter((c) => {
    const idx = tierOrder[c.tier];
    return idx >= minTier && idx <= maxTier && c.characterId !== playerCard.characterId;
  });

  const pool = eligible.length > 0 ? eligible : allCards;
  return pool[Math.floor(Math.random() * pool.length)];
}
