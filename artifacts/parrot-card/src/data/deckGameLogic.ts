import { CardData, ALL_CARDS, Tier } from "./cards";

export const MANA_COST: Record<Tier, number> = {
  common: 1,
  uncommon: 2,
  rare: 3,
  legendary: 5,
};

export function getBoardStats(card: CardData) {
  return {
    atk: Math.max(1, Math.round(card.stats.atk / 7)),
    hp: Math.max(1, Math.round(card.stats.def / 7)),
    manaCost: MANA_COST[card.tier],
  };
}

export interface BoardMinion {
  instanceId: string;
  card: CardData;
  atk: number;
  currentHP: number;
  maxHP: number;
  manaCost: number;
  canAttack: boolean;
  hasAttacked: boolean;
  hasTaunt: boolean;
  hasRush: boolean;
  hasLifesteal: boolean;
  isDivineShield: boolean;
  canAttackHero: boolean;
  hasBurn: boolean;
  hasPoison: boolean;
  poisoned: boolean;
  poisonTurns: number;
}

export interface HeroState {
  hp: number;
  maxHP: number;
  armor: number;
  mana: number;
  maxMana: number;
  deck: CardData[];
  hand: CardData[];
  board: BoardMinion[];
  heroImage: string;
  heroName: string;
  burnDmg: number;   // damage per burn tick (0 = not burning)
  burnTurns: number; // ticks remaining
}

export type Difficulty = "easy" | "normal" | "hard";

export interface DifficultyConfig {
  label: string;
  description: string;
  deckLabel: string;
  enemyHP: number;
  enemyHandSize: number;
  xpMultiplier: number;
  deckComposition: { legendary: number; rare: number; uncommon: number; common: number };
}

export const DIFFICULTY_CONFIGS: Record<Difficulty, DifficultyConfig> = {
  easy: {
    label: "Easy",
    description: "Weaker opponent — good for learning the ropes.",
    deckLabel: "Commons Only",
    enemyHP: 20,
    enemyHandSize: 3,
    xpMultiplier: 0.5,
    deckComposition: { legendary: 0, rare: 2, uncommon: 4, common: 8 },
  },
  normal: {
    label: "Normal",
    description: "Balanced challenge with a standard deck.",
    deckLabel: "Balanced",
    enemyHP: 30,
    enemyHandSize: 4,
    xpMultiplier: 1,
    deckComposition: { legendary: 2, rare: 3, uncommon: 3, common: 6 },
  },
  hard: {
    label: "Hard",
    description: "Elite opponent — legendary-heavy and ruthless.",
    deckLabel: "Legendary Heavy",
    enemyHP: 40,
    enemyHandSize: 5,
    xpMultiplier: 2,
    deckComposition: { legendary: 5, rare: 5, uncommon: 2, common: 2 },
  },
};

export type GamePhase = "playing" | "game-over";
export type SelectMode = "none" | "card-selected" | "minion-selected";

export interface GameState {
  phase: GamePhase;
  turn: number;
  isPlayerTurn: boolean;
  player: HeroState;
  enemy: HeroState;
  selectedCardIdx: number | null;
  selectedMinionId: string | null;
  selectMode: SelectMode;
  logs: BattleEntry[];
  winner: "player" | "enemy" | "draw" | null;
  isEnemyThinking: boolean;
}

// characterIds that are allowed to attack the enemy hero directly
export const HERO_ATTACKER_IDS = new Set([5, 6, 7]); // The Don, Fish Head, Skull Lord

// A player is "fully exhausted" when they have no deck, no hand, and no board minions.
function isFullyEmpty(hero: HeroState): boolean {
  return hero.deck.length === 0 && hero.hand.length === 0 && hero.board.length === 0;
}

// Determine the outcome when at least one side is fully empty.
// Returns null if neither side is empty yet.
function checkOutcome(player: HeroState, enemy: HeroState): "player" | "enemy" | "draw" | null {
  const pEmpty = isFullyEmpty(player);
  const eEmpty = isFullyEmpty(enemy);
  if (pEmpty && eEmpty) return "draw";
  if (pEmpty) return "enemy"; // player exhausted first → enemy wins
  if (eEmpty) return "player"; // enemy exhausted first → player wins
  return null;
}

export interface BattleEntry {
  id: number;
  text: string;
  type: "player" | "enemy" | "system" | "death" | "draw";
}

let _entryId = 0;
function entry(text: string, type: BattleEntry["type"] = "system"): BattleEntry {
  return { id: ++_entryId, text, type };
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildDeck(): CardData[] {
  const legendary = shuffle(ALL_CARDS.filter((c) => c.tier === "legendary")).slice(0, 2);
  const rare = shuffle(ALL_CARDS.filter((c) => c.tier === "rare")).slice(0, 3);
  const uncommon = shuffle(ALL_CARDS.filter((c) => c.tier === "uncommon")).slice(0, 3);
  const common = shuffle(ALL_CARDS.filter((c) => c.tier === "common")).slice(0, 6);
  return shuffle([...legendary, ...rare, ...uncommon, ...common]); // 14 cards
}

function buildEnemyDeck(difficulty: Difficulty): CardData[] {
  const { deckComposition: dc } = DIFFICULTY_CONFIGS[difficulty];
  const legendary = shuffle(ALL_CARDS.filter((c) => c.tier === "legendary")).slice(0, dc.legendary);
  const rare = shuffle(ALL_CARDS.filter((c) => c.tier === "rare")).slice(0, dc.rare);
  const uncommon = shuffle(ALL_CARDS.filter((c) => c.tier === "uncommon")).slice(0, dc.uncommon);
  const common = shuffle(ALL_CARDS.filter((c) => c.tier === "common")).slice(0, dc.common);
  return shuffle([...legendary, ...rare, ...uncommon, ...common]);
}

function drawCards(hero: HeroState, count: number, isPlayer: boolean): { hero: HeroState; entries: BattleEntry[] } {
  const entries: BattleEntry[] = [];
  let h = { ...hero, deck: [...hero.deck], hand: [...hero.hand] };
  for (let i = 0; i < count; i++) {
    if (h.deck.length === 0) {
      const dmg = 2;
      h = { ...h, hp: h.hp - dmg };
      entries.push(entry(`${isPlayer ? "You take" : "Enemy takes"} ${dmg} fatigue damage!`, isPlayer ? "player" : "enemy"));
      continue;
    }
    const [card, ...rest] = h.deck;
    if (h.hand.length >= 10) {
      entries.push(entry(`${card.name} burned (hand full)!`, "system"));
      h = { ...h, deck: rest };
    } else {
      h = { ...h, deck: rest, hand: [...h.hand, card] };
      if (isPlayer) entries.push(entry(`You drew ${card.name}.`, "draw"));
    }
  }
  return { hero: h, entries };
}

function createMinion(card: CardData): BoardMinion {
  const stats = getBoardStats(card);
  return {
    instanceId: `${card.id}-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    card,
    atk: stats.atk,
    currentHP: stats.hp,
    maxHP: stats.hp,
    manaCost: stats.manaCost,
    canAttack: false,
    hasAttacked: false,
    hasTaunt: card.tier === "rare",
    hasRush: card.tier === "uncommon",
    hasLifesteal: card.tier === "legendary",
    isDivineShield: card.tier === "legendary" && card.characterId === 4,
    canAttackHero: card.tier === "legendary" && HERO_ATTACKER_IDS.has(card.characterId),
    hasBurn: card.characterId === 8 && (card.tier === "rare" || card.tier === "legendary"), // Flame Baller rare/legendary
    hasPoison: card.characterId === 7 && (card.tier === "rare" || card.tier === "legendary"), // Skull Lord rare/legendary
    poisoned: false,
    poisonTurns: 0,
  };
}

export const MAX_BOARD_SIZE = 5;

export function createGame(playerDeckIds?: string[], difficulty: Difficulty = "normal"): GameState {
  const config = DIFFICULTY_CONFIGS[difficulty];
  const heroImages = [
    "/characters/royal-king.png",
    "/characters/skull-lord.png",
    "/characters/the-don.png",
    "/characters/flame-baller.png",
    "/characters/chill-king.png",
  ];

  // Build player deck from provided IDs or random
  let chosenPlayerDeck: CardData[];
  if (playerDeckIds && playerDeckIds.length > 0) {
    const mapped = playerDeckIds.map((id) => ALL_CARDS.find((c) => c.id === id)).filter(Boolean) as CardData[];
    chosenPlayerDeck = mapped.length > 0 ? mapped : buildDeck();
  } else {
    chosenPlayerDeck = buildDeck();
  }

  let player: HeroState = {
    hp: 30, maxHP: 30, armor: 0,
    mana: 1, maxMana: 1,
    deck: chosenPlayerDeck,
    hand: [],
    board: [],
    heroImage: heroImages[0],
    heroName: "Royal King",
    burnDmg: 0, burnTurns: 0,
  };
  let enemy: HeroState = {
    hp: config.enemyHP, maxHP: config.enemyHP, armor: 0,
    mana: 0, maxMana: 0,
    deck: buildEnemyDeck(difficulty),
    hand: [],
    board: [],
    heroImage: heroImages[1 + Math.floor(Math.random() * (heroImages.length - 1))],
    heroName: "The Don",
    burnDmg: 0, burnTurns: 0,
  };

  // Starting hands based on difficulty
  const p = drawCards(player, 3, true);
  player = p.hero;
  const e = drawCards(enemy, config.enemyHandSize, false);
  enemy = e.hero;

  // Draw 1 card for player's first turn
  const p2 = drawCards(player, 1, true);
  player = { ...p2.hero, mana: 1, maxMana: 1 };

  return {
    phase: "playing",
    turn: 1,
    isPlayerTurn: true,
    player,
    enemy,
    selectedCardIdx: null,
    selectedMinionId: null,
    selectMode: "none",
    logs: [entry("⚔️  Battle begins! You go first.", "system"), ...p2.entries],
    winner: null,
    isEnemyThinking: false,
  };
}

// ─── Player actions ──────────────────────────────────────────────────────────

export function startPlayerTurn(state: GameState): GameState {
  const newMaxMana = Math.min(10, state.player.maxMana + 1);
  const { hero: playerWithCard, entries } = drawCards(state.player, 1, true);
  const player: HeroState = {
    ...playerWithCard,
    mana: newMaxMana,
    maxMana: newMaxMana,
    board: playerWithCard.board.map((m) => {
      const afterPoison = m.poisoned
        ? { ...m, currentHP: m.currentHP - 1, poisonTurns: m.poisonTurns - 1 }
        : m;
      return {
        ...afterPoison,
        poisoned: afterPoison.poisonTurns > 0,
        canAttack: true,
        hasAttacked: false,
      };
    }),
  };

  const nextState: GameState = {
    ...state,
    isPlayerTurn: true,
    player,
    selectedCardIdx: null,
    selectedMinionId: null,
    selectMode: "none" as SelectMode,
    logs: [...state.logs, entry(`Turn ${state.turn}: Your turn.`, "system"), ...entries],
  };

  const outcome = checkOutcome(player, state.enemy);
  if (outcome !== null) {
    const msg = outcome === "draw"
      ? "Both sides are completely exhausted — it's a DRAW!"
      : outcome === "enemy"
        ? "You ran out of all resources — Enemy wins!"
        : "Enemy ran out of all resources — You win!";
    return { ...nextState, phase: "game-over", winner: outcome, logs: [...nextState.logs, entry(msg, "system")] };
  }

  return nextState;
}

export function playCard(state: GameState, cardIdx: number): GameState {
  const card = state.player.hand[cardIdx];
  if (!card) return state;
  const cost = MANA_COST[card.tier];
  if (state.player.mana < cost) return state;
  if (state.player.board.length >= MAX_BOARD_SIZE) return state;

  const newHand = state.player.hand.filter((_, i) => i !== cardIdx);
  const minion = createMinion(card);
  const readyMinion = minion.hasRush ? { ...minion, canAttack: true } : minion;
  const player: HeroState = {
    ...state.player,
    hand: newHand,
    mana: state.player.mana - cost,
    board: [...state.player.board, readyMinion],
  };

  const tierLabel = card.tier.toUpperCase();
  const kwTag = readyMinion.hasRush ? " ⚡Rush" : readyMinion.hasLifesteal ? " ♥Lifesteal" : readyMinion.hasTaunt ? " 🛡Taunt" : "";
  return {
    ...state,
    player,
    selectedCardIdx: null,
    selectedMinionId: null,
    selectMode: "none",
    logs: [...state.logs, entry(`You played [${tierLabel}] ${readyMinion.card.name}${kwTag} (${readyMinion.atk}/${readyMinion.currentHP})!`, "player")],
  };
}

export function selectMinion(state: GameState, instanceId: string): GameState {
  const minion = state.player.board.find((m) => m.instanceId === instanceId);
  if (!minion || !minion.canAttack || minion.hasAttacked) return state;
  return {
    ...state,
    selectedMinionId: instanceId,
    selectedCardIdx: null,
    selectMode: "minion-selected",
  };
}

export function attackEnemyMinion(state: GameState, targetInstanceId: string): GameState {
  if (!state.selectedMinionId) return state;
  const attacker = state.player.board.find((m) => m.instanceId === state.selectedMinionId);
  const defender = state.enemy.board.find((m) => m.instanceId === targetInstanceId);
  if (!attacker || !defender) return state;

  // Check taunt
  const hasTauntMinion = state.enemy.board.some((m) => m.hasTaunt);
  if (hasTauntMinion && !defender.hasTaunt) return state;

  const newLogs: BattleEntry[] = [];
  let updatedAttacker = { ...attacker, hasAttacked: true, canAttack: false };
  let updatedDefender = { ...defender };

  // Divine shield check
  if (updatedDefender.isDivineShield) {
    updatedDefender = { ...updatedDefender, isDivineShield: false };
    newLogs.push(entry(`Enemy ${defender.card.name} divine shield blocked the attack!`, "system"));
  } else {
    updatedDefender = { ...updatedDefender, currentHP: updatedDefender.currentHP - attacker.atk };
    newLogs.push(entry(`Your ${attacker.card.name} attacked ${defender.card.name} for ${attacker.atk} dmg.`, "player"));
  }

  // Counter-attack
  updatedAttacker = { ...updatedAttacker, currentHP: updatedAttacker.currentHP - defender.atk };
  if (defender.atk > 0) {
    newLogs.push(entry(`${defender.card.name} counter-attacked for ${defender.atk} dmg.`, "enemy"));
  }

  // Apply poison if attacker is a Skull Lord rare/legendary
  if (attacker.hasPoison && !defender.isDivineShield && updatedDefender.currentHP > 0) {
    const newPoisonTurns = updatedDefender.poisonTurns + 2;
    updatedDefender = { ...updatedDefender, poisoned: true, poisonTurns: newPoisonTurns };
    newLogs.push(entry(`☠️ ${attacker.card.name} poisons ${defender.card.name}! (1 dmg × ${newPoisonTurns} turns)`, "player"));
  }

  // Lifesteal: heal player for actual damage dealt (skip if divine shield blocked)
  const didHitDefender = !defender.isDivineShield;
  const lifestealHeal = attacker.hasLifesteal && didHitDefender ? attacker.atk : 0;
  if (lifestealHeal > 0) {
    newLogs.push(entry(`♥ ${attacker.card.name} Lifesteal restores ${lifestealHeal} HP!`, "player"));
  }

  // Remove dead minions
  const playerBoard = state.player.board.map((m) =>
    m.instanceId === attacker.instanceId ? updatedAttacker : m
  ).filter((m) => m.currentHP > 0);

  const enemyBoard = state.enemy.board.map((m) =>
    m.instanceId === defender.instanceId ? updatedDefender : m
  ).filter((m) => m.currentHP > 0);

  if (updatedAttacker.currentHP <= 0)
    newLogs.push(entry(`Your ${attacker.card.name} was destroyed!`, "death"));
  if (updatedDefender.currentHP <= 0)
    newLogs.push(entry(`Enemy ${defender.card.name} was destroyed!`, "death"));

  return {
    ...state,
    player: { ...state.player, hp: Math.min(state.player.maxHP, state.player.hp + lifestealHeal), board: playerBoard },
    enemy: { ...state.enemy, board: enemyBoard },
    selectedMinionId: null,
    selectMode: "none",
    logs: [...state.logs, ...newLogs],
  };
}

export function attackEnemyHero(state: GameState): GameState {
  if (!state.selectedMinionId) return state;
  const attacker = state.player.board.find((m) => m.instanceId === state.selectedMinionId);
  if (!attacker) return state;

  // If enemy has minions: only designated Direct Strike legendaries can bypass and attack hero
  // If enemy board is empty: any minion can attack the hero
  if (state.enemy.board.length > 0 && !attacker.canAttackHero) return state;

  // Must kill taunts first (always)
  if (state.enemy.board.some((m) => m.hasTaunt)) return state;

  const dmg = Math.max(0, attacker.atk - state.enemy.armor);
  const newArmor = Math.max(0, state.enemy.armor - attacker.atk);
  const newHP = state.enemy.hp - dmg;
  const lifestealHeal = attacker.hasLifesteal ? dmg : 0;
  const updatedAttacker = { ...attacker, hasAttacked: true, canAttack: false };
  const playerBoard = state.player.board.map((m) =>
    m.instanceId === attacker.instanceId ? updatedAttacker : m
  );
  const heroLog = `Your ${attacker.card.name} attacks enemy hero for ${attacker.atk} dmg!${lifestealHeal > 0 ? ` ♥ Lifesteal +${lifestealHeal} HP` : ""}`;
  const newLogs: BattleEntry[] = [...state.logs, entry(heroLog, "player")];

  // Apply burn if attacker is a Flame Baller
  let newEnemy = { ...state.enemy, hp: newHP, armor: newArmor };
  if (attacker.hasBurn) {
    const stackedTurns = newEnemy.burnTurns + 3;
    newEnemy = { ...newEnemy, burnDmg: 2, burnTurns: stackedTurns };
    newLogs.push(entry(`🔥 ${attacker.card.name} ignites the enemy hero! (2 dmg/turn × 3 turns)`, "player"));
  }

  const newState: GameState = {
    ...state,
    player: { ...state.player, hp: Math.min(state.player.maxHP, state.player.hp + lifestealHeal), board: playerBoard },
    enemy: newEnemy,
    selectedMinionId: null,
    selectMode: "none",
    logs: newLogs,
  };

  if (newHP <= 0) {
    return { ...newState, phase: "game-over", winner: "player" };
  }
  return newState;
}

// ─── Enemy AI turn ────────────────────────────────────────────────────────────

export function runEnemyTurn(state: GameState): GameState {
  // Start enemy turn
  const newMaxMana = Math.min(10, state.enemy.maxMana + 1);
  const { hero: enemyWithCard, entries: drawEntries } = drawCards(state.enemy, 1, false);
  let enemy: HeroState = {
    ...enemyWithCard,
    mana: newMaxMana,
    maxMana: newMaxMana,
    board: enemyWithCard.board.map((m) => {
      const afterPoison = m.poisoned
        ? { ...m, currentHP: m.currentHP - 1, poisonTurns: m.poisonTurns - 1 }
        : m;
      return {
        ...afterPoison,
        poisoned: afterPoison.poisonTurns > 0,
        canAttack: true,
        hasAttacked: false,
      };
    }),
  };
  let player = { ...state.player };
  const logs: BattleEntry[] = [...state.logs, entry("Enemy turn...", "system"), ...drawEntries];

  // Play affordable cards (greedy, by cost desc)
  const sortedByManaCost = [...enemy.hand]
    .map((c, i) => ({ card: c, idx: i }))
    .filter((x) => MANA_COST[x.card.tier] <= enemy.mana && enemy.board.length < 7)
    .sort((a, b) => MANA_COST[b.card.tier] - MANA_COST[a.card.tier]);

  for (const { card } of sortedByManaCost) {
    const cost = MANA_COST[card.tier];
    if (enemy.mana < cost || enemy.board.length >= MAX_BOARD_SIZE) break;
    const minion = createMinion(card);
    const readyMinion = minion.hasRush ? { ...minion, canAttack: true } : minion;
    enemy = {
      ...enemy,
      mana: enemy.mana - cost,
      hand: enemy.hand.filter((c) => c !== card),
      board: [...enemy.board, readyMinion],
    };
    const kwTag = readyMinion.hasRush ? " ⚡Rush" : readyMinion.hasLifesteal ? " ♥Lifesteal" : readyMinion.hasTaunt ? " 🛡Taunt" : "";
    logs.push(entry(`Enemy played ${readyMinion.card.name}${kwTag} (${readyMinion.atk}/${readyMinion.currentHP})!`, "enemy"));
  }

  // Attack with all minions
  for (const minion of enemy.board.filter((m) => m.canAttack && !m.hasAttacked)) {
    if (player.board.length > 0) {
      // Attack a random player minion (prefer taunts)
      const taunts = player.board.filter((m) => m.hasTaunt);
      const targets = taunts.length > 0 ? taunts : player.board;
      const target = targets[Math.floor(Math.random() * targets.length)];
      let updatedTarget = { ...target, currentHP: target.currentHP - minion.atk };
      let updatedMinion = { ...minion, currentHP: minion.currentHP - target.atk, hasAttacked: true };

      if (target.isDivineShield) {
        updatedTarget = { ...target, isDivineShield: false, currentHP: target.currentHP };
        logs.push(entry(`Your ${target.card.name} divine shield blocked!`, "system"));
      } else {
        logs.push(entry(`Enemy ${minion.card.name} attacks your ${target.card.name} for ${minion.atk} dmg.`, "enemy"));
        if (minion.hasLifesteal) {
          enemy = { ...enemy, hp: Math.min(enemy.maxHP, enemy.hp + minion.atk) };
          logs.push(entry(`♥ Enemy ${minion.card.name} Lifesteal restores ${minion.atk} HP!`, "enemy"));
        }
      }
      if (target.atk > 0)
        logs.push(entry(`Your ${target.card.name} counter-attacks for ${target.atk} dmg.`, "player"));

      player = {
        ...player,
        board: player.board.map((m) => m.instanceId === target.instanceId ? updatedTarget : m).filter((m) => m.currentHP > 0),
      };
      enemy = {
        ...enemy,
        board: enemy.board.map((m) => m.instanceId === minion.instanceId ? updatedMinion : m).filter((m) => m.currentHP > 0),
      };
      if (updatedTarget.currentHP <= 0) logs.push(entry(`Your ${target.card.name} was destroyed!`, "death"));
      if (updatedMinion.currentHP <= 0) logs.push(entry(`Enemy ${minion.card.name} was destroyed!`, "death"));
    } else {
      // Attack hero
      const dmg = Math.max(0, minion.atk - player.armor);
      player = { ...player, hp: player.hp - dmg, armor: Math.max(0, player.armor - minion.atk) };
      const updatedMinion = { ...minion, hasAttacked: true };
      enemy = { ...enemy, board: enemy.board.map((m) => m.instanceId === minion.instanceId ? updatedMinion : m) };
      logs.push(entry(`Enemy ${minion.card.name} attacks your hero for ${minion.atk} damage!`, "enemy"));
      if (minion.hasLifesteal) {
        enemy = { ...enemy, hp: Math.min(enemy.maxHP, enemy.hp + dmg) };
        logs.push(entry(`♥ Enemy ${minion.card.name} Lifesteal restores ${dmg} HP!`, "enemy"));
      }

      if (player.hp <= 0) {
        return { ...state, player, enemy, logs, phase: "game-over", winner: "enemy", isEnemyThinking: false, isPlayerTurn: false };
      }
    }
  }

  // Enemy turn done — start player's next turn
  const nextTurn = state.turn + 1;
  const nextPlayerMaxMana = Math.min(10, player.maxMana + 1);
  const { hero: playerAfterDraw, entries: playerDrawEntries } = drawCards(player, 1, true);
  const updatedPlayer: HeroState = {
    ...playerAfterDraw,
    mana: nextPlayerMaxMana,
    maxMana: nextPlayerMaxMana,
    board: playerAfterDraw.board.map((m) => {
      const afterPoison = m.poisoned
        ? { ...m, currentHP: m.currentHP - 1, poisonTurns: m.poisonTurns - 1 }
        : m;
      return { ...afterPoison, poisoned: afterPoison.poisonTurns > 0, canAttack: true, hasAttacked: false };
    }),
  };

  return {
    ...state,
    turn: nextTurn,
    isPlayerTurn: true,
    player: updatedPlayer,
    enemy,
    selectedCardIdx: null,
    selectedMinionId: null,
    selectMode: "none",
    isEnemyThinking: false,
    logs: [...logs, ...playerDrawEntries, entry(`Turn ${nextTurn}: Your turn!`, "system")],
  };
}

export function endPlayerTurn(state: GameState): GameState {
  return { ...state, isPlayerTurn: false, isEnemyThinking: true, selectedCardIdx: null, selectedMinionId: null, selectMode: "none" };
}

// ─── Step-by-step enemy turn (for animated playback) ─────────────────────────

export type EnemyActionType = "turn-start" | "play" | "attack-minion" | "attack-hero" | "turn-end";

export interface EnemyTurnStep {
  state: GameState;
  action: EnemyActionType;
  attackerId?: string;
  targetId?: string;
  targetIsHero?: boolean;
  playedCard?: CardData;
}

export function buildEnemyTurnSteps(state: GameState): EnemyTurnStep[] {
  const steps: EnemyTurnStep[] = [];

  // 1. Start enemy turn: mana ramp + draw
  const newMaxMana = Math.min(10, state.enemy.maxMana + 1);
  const { hero: enemyWithCard, entries: drawEntries } = drawCards(state.enemy, 1, false);
  // Tick enemy burn at start of their turn
  const eBurnLogs: BattleEntry[] = [];
  let eBurnedHP = enemyWithCard.hp;
  let eBurnTurns = enemyWithCard.burnTurns;
  let eBurnDmg = enemyWithCard.burnDmg;
  if (eBurnTurns > 0) {
    eBurnedHP -= eBurnDmg;
    eBurnTurns -= 1;
    const leftStr = eBurnTurns > 0 ? ` (${eBurnTurns} turns left)` : " (burn fades)";
    eBurnLogs.push(entry(`🔥 Enemy hero takes ${eBurnDmg} burn damage!${leftStr}`, "player"));
    if (eBurnTurns === 0) eBurnDmg = 0;
  }

  // Tick enemy board poison at start of their turn
  const ePoisonLogs: BattleEntry[] = [];
  const enemyBoardTicked = enemyWithCard.board.map((m) => {
    if (!m.poisoned) return { ...m, canAttack: true, hasAttacked: false };
    const newTurns = m.poisonTurns - 1;
    const newHP = m.currentHP - 1;
    ePoisonLogs.push(entry(`☠️ Enemy ${m.card.name} takes 1 poison damage!${newTurns > 0 ? ` (${newTurns} turns left)` : " (poison fades)"}`, "player"));
    if (newHP <= 0) ePoisonLogs.push(entry(`Enemy ${m.card.name} died from poison!`, "death"));
    return { ...m, currentHP: newHP, poisonTurns: newTurns, poisoned: newTurns > 0, canAttack: true, hasAttacked: false };
  }).filter((m) => m.currentHP > 0);

  let enemy: HeroState = {
    ...enemyWithCard,
    hp: eBurnedHP,
    burnTurns: eBurnTurns,
    burnDmg: eBurnDmg,
    mana: newMaxMana,
    maxMana: newMaxMana,
    board: enemyBoardTicked,
  };
  let player = { ...state.player };
  let logs: BattleEntry[] = [...state.logs, entry("⚔️  Enemy turn...", "system"), ...drawEntries, ...eBurnLogs, ...ePoisonLogs];

  const base = (extra?: Partial<GameState>): GameState => ({
    ...state, enemy, player, logs,
    isEnemyThinking: true, isPlayerTurn: false,
    selectedCardIdx: null, selectedMinionId: null, selectMode: "none",
    ...extra,
  });

  steps.push({ state: base(), action: "turn-start" });

  // Check if enemy died from burn before they could act
  if (enemy.hp <= 0) {
    logs = [...logs, entry("Enemy hero burned to ashes — You win!", "player")];
    steps.push({ state: base({ phase: "game-over", winner: "player", isEnemyThinking: false }), action: "turn-end" });
    return steps;
  }

  // Check if enemy is fully exhausted right after drawing
  const startOutcome = checkOutcome(player, enemy);
  if (startOutcome !== null) {
    const msg = startOutcome === "draw"
      ? "Both sides are completely exhausted — it's a DRAW!"
      : startOutcome === "player"
        ? "Enemy ran out of all resources — You win!"
        : "You ran out of all resources — Enemy wins!";
    logs = [...logs, entry(msg, "system")];
    steps.push({ state: base({ phase: "game-over", winner: startOutcome, isEnemyThinking: false }), action: "turn-end" });
    return steps;
  }

  // 2. Play cards one by one
  const sortedCards = [...enemy.hand]
    .filter((c) => MANA_COST[c.tier] <= enemy.mana && enemy.board.length < MAX_BOARD_SIZE)
    .sort((a, b) => MANA_COST[b.tier] - MANA_COST[a.tier]);

  for (const card of sortedCards) {
    const cost = MANA_COST[card.tier];
    if (enemy.mana < cost || enemy.board.length >= MAX_BOARD_SIZE) break;
    const minion = createMinion(card);
    const readyMinion = minion.hasRush ? { ...minion, canAttack: true } : minion;
    enemy = { ...enemy, mana: enemy.mana - cost, hand: enemy.hand.filter((c) => c !== card), board: [...enemy.board, readyMinion] };
    const kwTag = readyMinion.hasRush ? " ⚡Rush" : readyMinion.hasLifesteal ? " ♥Lifesteal" : readyMinion.hasTaunt ? " 🛡Taunt" : "";
    logs = [...logs, entry(`Enemy played ${readyMinion.card.name}${kwTag} (${readyMinion.atk}/${readyMinion.currentHP})!`, "enemy")];
    steps.push({ state: base(), action: "play", playedCard: readyMinion.card });
  }

  // 3. Attack with each enemy minion, one at a time
  for (const snap of [...enemy.board]) {
    const currentMinion = enemy.board.find((m) => m.instanceId === snap.instanceId);
    if (!currentMinion || !currentMinion.canAttack || currentMinion.hasAttacked) continue;

    if (player.board.length > 0) {
      // Attack a player minion (prefer taunts)
      const taunts = player.board.filter((m) => m.hasTaunt);
      const targets = taunts.length > 0 ? taunts : player.board;
      const target = targets[Math.floor(Math.random() * targets.length)];

      let updatedTarget = { ...target };
      let updatedMinion = { ...currentMinion, hasAttacked: true };
      const newLogs: BattleEntry[] = [];

      if (target.isDivineShield) {
        updatedTarget = { ...target, isDivineShield: false };
        newLogs.push(entry(`Your ${target.card.name} divine shield blocked!`, "system"));
      } else {
        updatedTarget = { ...target, currentHP: target.currentHP - currentMinion.atk };
        newLogs.push(entry(`Enemy ${currentMinion.card.name} attacks your ${target.card.name} for ${currentMinion.atk} dmg.`, "enemy"));
        if (currentMinion.hasLifesteal) {
          enemy = { ...enemy, hp: Math.min(enemy.maxHP, enemy.hp + currentMinion.atk) };
          newLogs.push(entry(`♥ Enemy Lifesteal restores ${currentMinion.atk} HP!`, "enemy"));
        }
        // Apply poison if enemy Skull Lord minion attacks player minion
        if (currentMinion.hasPoison && updatedTarget.currentHP > 0) {
          const newPoisonTurns = updatedTarget.poisonTurns + 2;
          updatedTarget = { ...updatedTarget, poisoned: true, poisonTurns: newPoisonTurns };
          newLogs.push(entry(`☠️ Enemy ${currentMinion.card.name} poisons your ${target.card.name}! (1 dmg × ${newPoisonTurns} turns)`, "enemy"));
        }
      }
      updatedMinion = { ...updatedMinion, currentHP: updatedMinion.currentHP - target.atk };
      if (target.atk > 0) newLogs.push(entry(`Your ${target.card.name} counter-attacks for ${target.atk} dmg.`, "player"));
      if (updatedTarget.currentHP <= 0) newLogs.push(entry(`Your ${target.card.name} was destroyed!`, "death"));
      if (updatedMinion.currentHP <= 0) newLogs.push(entry(`Enemy ${currentMinion.card.name} was destroyed!`, "death"));

      player = { ...player, board: player.board.map((m) => m.instanceId === target.instanceId ? updatedTarget : m).filter((m) => m.currentHP > 0) };
      enemy = { ...enemy, board: enemy.board.map((m) => m.instanceId === currentMinion.instanceId ? updatedMinion : m).filter((m) => m.currentHP > 0) };
      logs = [...logs, ...newLogs];

      if (player.hp <= 0) {
        steps.push({ state: base({ phase: "game-over", winner: "enemy", isEnemyThinking: false }), action: "attack-minion", attackerId: currentMinion.instanceId, targetId: target.instanceId });
        return steps;
      }
      steps.push({ state: base(), action: "attack-minion", attackerId: currentMinion.instanceId, targetId: target.instanceId });

    } else {
      // Attack player hero:
      // - When player board is empty: all minions can attack hero
      // - When player board has minions: only Direct Strike legendaries can bypass
      if (player.board.length > 0 && !currentMinion.canAttackHero) continue;
      const dmg = Math.max(0, currentMinion.atk - player.armor);
      player = { ...player, hp: player.hp - dmg, armor: Math.max(0, player.armor - currentMinion.atk) };
      const updatedMinion = { ...currentMinion, hasAttacked: true };
      enemy = { ...enemy, board: enemy.board.map((m) => m.instanceId === currentMinion.instanceId ? updatedMinion : m) };
      const newLogs: BattleEntry[] = [entry(`Enemy ${currentMinion.card.name} attacks your hero for ${currentMinion.atk} damage!`, "enemy")];
      if (currentMinion.hasLifesteal) {
        enemy = { ...enemy, hp: Math.min(enemy.maxHP, enemy.hp + dmg) };
        newLogs.push(entry(`♥ Enemy Lifesteal restores ${dmg} HP!`, "enemy"));
      }
      if (currentMinion.hasBurn) {
        const newBurnTurns = player.burnTurns + 3;
        player = { ...player, burnDmg: 2, burnTurns: newBurnTurns };
        newLogs.push(entry(`🔥 Enemy ${currentMinion.card.name} ignites your hero! (2 dmg/turn × 3 turns)`, "enemy"));
      }
      logs = [...logs, ...newLogs];

      if (player.hp <= 0) {
        steps.push({ state: base({ phase: "game-over", winner: "enemy", isEnemyThinking: false }), action: "attack-hero", attackerId: currentMinion.instanceId, targetIsHero: true });
        return steps;
      }
      steps.push({ state: base(), action: "attack-hero", attackerId: currentMinion.instanceId, targetIsHero: true });
    }
  }

  // 4. End enemy turn: player draws, gets mana
  const nextTurn = state.turn + 1;
  const nextPlayerMaxMana = Math.min(10, player.maxMana + 1);
  const { hero: playerAfterDraw, entries: playerDrawEntries } = drawCards(player, 1, true);
  // Tick player board poison at start of their turn
  const pPoisonLogs: BattleEntry[] = [];
  const playerBoardTicked = playerAfterDraw.board.map((m) => {
    if (!m.poisoned) return { ...m, canAttack: true, hasAttacked: false };
    const newTurns = m.poisonTurns - 1;
    const newHP = m.currentHP - 1;
    pPoisonLogs.push(entry(`☠️ Your ${m.card.name} takes 1 poison damage!${newTurns > 0 ? ` (${newTurns} turns left)` : " (poison fades)"}`, "enemy"));
    if (newHP <= 0) pPoisonLogs.push(entry(`Your ${m.card.name} died from poison!`, "death"));
    return { ...m, currentHP: newHP, poisonTurns: newTurns, poisoned: newTurns > 0, canAttack: true, hasAttacked: false };
  }).filter((m) => m.currentHP > 0);

  let updatedPlayer: HeroState = {
    ...playerAfterDraw, mana: nextPlayerMaxMana, maxMana: nextPlayerMaxMana,
    board: playerBoardTicked,
  };
  logs = [...logs, ...playerDrawEntries, entry(`Turn ${nextTurn}: Your turn!`, "system"), ...pPoisonLogs];

  // Tick player burn at start of their turn
  if (updatedPlayer.burnTurns > 0) {
    const pBurnDmg = updatedPlayer.burnDmg;
    const pBurnTurns = updatedPlayer.burnTurns - 1;
    const leftStr = pBurnTurns > 0 ? ` (${pBurnTurns} turns left)` : " (burn fades)";
    updatedPlayer = { ...updatedPlayer, hp: updatedPlayer.hp - pBurnDmg, burnTurns: pBurnTurns, burnDmg: pBurnTurns === 0 ? 0 : pBurnDmg };
    logs = [...logs, entry(`🔥 Your hero takes ${pBurnDmg} burn damage!${leftStr}`, "enemy")];
    if (updatedPlayer.hp <= 0) {
      logs = [...logs, entry("You burned to ashes — Enemy wins!", "enemy")];
      steps.push({ state: { ...state, turn: nextTurn, isPlayerTurn: true, player: updatedPlayer, enemy, selectedCardIdx: null, selectedMinionId: null, selectMode: "none", isEnemyThinking: false, logs, phase: "game-over", winner: "enemy" }, action: "turn-end" });
      return steps;
    }
  }

  // Exhaustion check: who ran out of all resources?
  const endOutcome = checkOutcome(updatedPlayer, enemy);
  if (endOutcome !== null) {
    const msg = endOutcome === "draw"
      ? "Both sides are completely exhausted — it's a DRAW!"
      : endOutcome === "enemy"
        ? "You ran out of all resources — Enemy wins!"
        : "Enemy ran out of all resources — You win!";
    logs = [...logs, entry(msg, "system")];
    steps.push({ state: { ...state, turn: nextTurn, isPlayerTurn: true, player: updatedPlayer, enemy, selectedCardIdx: null, selectedMinionId: null, selectMode: "none", isEnemyThinking: false, logs, phase: "game-over", winner: endOutcome }, action: "turn-end" });
    return steps;
  }
  steps.push({
    state: { ...state, turn: nextTurn, isPlayerTurn: true, player: updatedPlayer, enemy, selectedCardIdx: null, selectedMinionId: null, selectMode: "none", isEnemyThinking: false, logs },
    action: "turn-end",
  });
  return steps;
}
