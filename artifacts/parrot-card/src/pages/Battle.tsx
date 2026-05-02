import { useState, useRef, useEffect } from "react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Swords, RotateCcw, Trophy, Skull, Zap, ChevronRight } from "lucide-react";
import { ALL_CARDS } from "@/data/cards";
import {
  BattleFighter,
  BattleLog,
  createFighter,
  usePlayerAbility,
  enemyAttack,
  applyStatusEffects,
  getEnemyCard,
} from "@/data/gameLogic";
import GameCard from "@/components/GameCard";

type Phase = "select" | "battle" | "result";

export default function Battle() {
  const [phase, setPhase] = useState<Phase>("select");
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [player, setPlayer] = useState<BattleFighter | null>(null);
  const [enemy, setEnemy] = useState<BattleFighter | null>(null);
  const [logs, setLogs] = useState<BattleLog[]>([]);
  const [isPlayerTurn, setIsPlayerTurn] = useState(true);
  const [winner, setWinner] = useState<"player" | "enemy" | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const [filterTier, setFilterTier] = useState<string>("all");
  const logEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs]);

  const filteredCards =
    filterTier === "all" ? ALL_CARDS : ALL_CARDS.filter((c) => c.tier === filterTier);

  function startBattle() {
    if (!selectedCardId) return;
    const playerCard = ALL_CARDS.find((c) => c.id === selectedCardId)!;
    const enemyCard = getEnemyCard(playerCard, ALL_CARDS);
    const pFighter = createFighter(playerCard);
    const eFighter = createFighter(enemyCard);
    const playerGoesFirst = playerCard.stats.spd >= enemyCard.stats.spd;

    setPlayer(pFighter);
    setEnemy(eFighter);
    setLogs([
      {
        id: 1,
        message: `Battle start! ${playerCard.name} (SPD ${playerCard.stats.spd}) vs ${enemyCard.name} (SPD ${enemyCard.stats.spd})`,
        type: "system",
      },
      {
        id: 2,
        message: playerGoesFirst
          ? `${playerCard.name} moves first!`
          : `${enemyCard.name} moves first!`,
        type: "system",
      },
    ]);
    setIsPlayerTurn(playerGoesFirst);
    setWinner(null);
    setPhase("battle");

    if (!playerGoesFirst) {
      setTimeout(() => runEnemyTurn(pFighter, eFighter, []), 1200);
    }
  }

  function runEnemyTurn(
    currentPlayer: BattleFighter,
    currentEnemy: BattleFighter,
    prevLogs: BattleLog[]
  ) {
    setIsAnimating(true);
    setTimeout(() => {
      // Apply status to enemy first
      const { fighter: eAfterStatus, logs: eStatusLogs } = applyStatusEffects(
        currentEnemy,
        currentEnemy.card.name
      );

      if (eAfterStatus.currentHP <= 0) {
        const finalLogs = [...prevLogs, ...eStatusLogs, { id: Date.now(), message: "Enemy defeated by status effect!", type: "system" as const }];
        setLogs((prev) => [...prev, ...eStatusLogs]);
        setWinner("player");
        setPhase("result");
        setIsAnimating(false);
        return;
      }

      // Enemy attacks player
      const { playerFighter: pAfterAttack, logs: attackLogs, damageDealt } = enemyAttack(
        eAfterStatus,
        currentPlayer
      );

      const allLogs = [...eStatusLogs, ...attackLogs];
      setLogs((prev) => [...prev, ...allLogs]);
      setEnemy(eAfterStatus);

      setTimeout(() => {
        setPlayer(pAfterAttack);

        if (pAfterAttack.currentHP <= 0) {
          setWinner("enemy");
          setPhase("result");
          setIsAnimating(false);
          return;
        }

        setIsPlayerTurn(true);
        setIsAnimating(false);
      }, 600);
    }, 800);
  }

  function handlePlayerAttack() {
    if (!player || !enemy || !isPlayerTurn || isAnimating) return;
    setIsAnimating(true);

    // Apply status effects to player
    const { fighter: pAfterStatus, logs: pStatusLogs } = applyStatusEffects(
      player,
      player.card.name
    );

    if (pAfterStatus.currentHP <= 0) {
      setLogs((prev) => [...prev, ...pStatusLogs, { id: Date.now(), message: "You were defeated by status effects!", type: "system" as const }]);
      setWinner("enemy");
      setPhase("result");
      setIsAnimating(false);
      return;
    }

    // Player uses ability
    const { playerFighter: pAfterAbility, enemyFighter: eAfterAbility, logs: abilityLogs } =
      usePlayerAbility(pAfterStatus, enemy);

    const allLogs = [...pStatusLogs, ...abilityLogs];
    setLogs((prev) => [...prev, ...allLogs]);
    setPlayer(pAfterAbility);

    setTimeout(() => {
      setEnemy(eAfterAbility);

      if (eAfterAbility.currentHP <= 0) {
        setWinner("player");
        setPhase("result");
        setIsAnimating(false);
        return;
      }

      setIsPlayerTurn(false);
      // Enemy counter-attack
      setTimeout(() => runEnemyTurn(pAfterAbility, eAfterAbility, allLogs), 400);
    }, 600);
  }

  function resetBattle() {
    setPhase("select");
    setSelectedCardId(null);
    setPlayer(null);
    setEnemy(null);
    setLogs([]);
    setWinner(null);
    setIsAnimating(false);
    setIsPlayerTurn(true);
  }

  const logColors: Record<string, string> = {
    player: "text-cyan-300",
    enemy: "text-red-400",
    system: "text-zinc-400",
    heal: "text-emerald-400",
    status: "text-yellow-400",
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-background/80 backdrop-blur-md border-b border-border px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            {phase === "select" ? (
              <Link href="/">
                <button data-testid="button-back-home" className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors">
                  <ArrowLeft size={18} />
                  <span className="text-sm">Back</span>
                </button>
              </Link>
            ) : (
              <button
                data-testid="button-back-select"
                onClick={resetBattle}
                className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors"
              >
                <ArrowLeft size={18} />
                <span className="text-sm">Back</span>
              </button>
            )}
            <h1 className="font-game text-2xl text-white tracking-widest">
              {phase === "select" ? "SELECT YOUR CARD" : phase === "battle" ? "BATTLE ARENA" : "BATTLE RESULT"}
            </h1>
          </div>
          {phase === "battle" && (
            <div className={`px-3 py-1 rounded-full text-sm font-bold font-game tracking-wider ${isPlayerTurn && !isAnimating ? "bg-cyan-900 text-cyan-300 border border-cyan-600" : "bg-zinc-800 text-zinc-400 border border-zinc-700"}`}>
              {isPlayerTurn && !isAnimating ? "YOUR TURN" : "ENEMY TURN"}
            </div>
          )}
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-8">
        <AnimatePresence mode="wait">

          {/* SELECT PHASE */}
          {phase === "select" && (
            <motion.div
              key="select"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <div className="flex gap-3 mb-6 flex-wrap">
                {["all", "legendary", "rare", "uncommon", "common"].map((tier) => (
                  <button
                    key={tier}
                    data-testid={`filter-battle-${tier}`}
                    onClick={() => setFilterTier(tier)}
                    className={`border rounded-full px-3 py-1 text-xs font-bold font-game tracking-wider transition-all ${filterTier === tier ? "bg-pink-600 border-pink-500 text-white" : "bg-transparent border-zinc-700 text-zinc-400 hover:border-zinc-500"}`}
                  >
                    {tier.toUpperCase()}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 mb-8">
                {filteredCards.map((card) => (
                  <GameCard
                    key={card.id}
                    card={card}
                    compact
                    selected={selectedCardId === card.id}
                    onClick={() => setSelectedCardId(card.id)}
                  />
                ))}
              </div>

              {selectedCardId && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="fixed bottom-8 left-1/2 -translate-x-1/2 z-30"
                >
                  <button
                    data-testid="button-start-battle"
                    onClick={startBattle}
                    className="flex items-center gap-3 bg-pink-600 hover:bg-pink-500 text-white font-game tracking-widest text-lg py-3.5 px-10 rounded-xl transition-all duration-200 shadow-[0_0_24px_rgba(236,72,153,0.5)]"
                  >
                    <Swords size={20} />
                    START BATTLE
                    <ChevronRight size={20} />
                  </button>
                </motion.div>
              )}
            </motion.div>
          )}

          {/* BATTLE PHASE */}
          {phase === "battle" && player && enemy && (
            <motion.div
              key="battle"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col gap-6"
            >
              {/* Fighter cards */}
              <div className="flex items-center justify-center gap-8 md:gap-16">
                {/* Player side */}
                <div className="flex flex-col items-center gap-3">
                  <span className="text-xs font-bold font-game tracking-widest text-cyan-400">YOU</span>
                  <motion.div
                    animate={isAnimating && !isPlayerTurn ? { x: [-6, 6, -6, 0], transition: { duration: 0.4 } } : {}}
                  >
                    <GameCard
                      card={player.card}
                      showHP
                      currentHP={player.currentHP}
                    />
                  </motion.div>
                  {player.statusEffects.length > 0 && (
                    <div className="flex gap-1 flex-wrap justify-center">
                      {player.statusEffects.map((s, i) => (
                        <span key={i} className="text-[10px] bg-yellow-900/60 text-yellow-400 border border-yellow-700 rounded px-1.5 py-0.5 font-bold">
                          {s.type.toUpperCase()} ({s.turnsLeft})
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* VS */}
                <div className="flex flex-col items-center gap-2">
                  <motion.div
                    animate={{ scale: [1, 1.15, 1] }}
                    transition={{ repeat: Infinity, duration: 2 }}
                  >
                    <Swords className="text-pink-500" size={32} />
                  </motion.div>
                  <span className="font-game text-zinc-500 text-sm tracking-widest">VS</span>
                </div>

                {/* Enemy side */}
                <div className="flex flex-col items-center gap-3">
                  <span className="text-xs font-bold font-game tracking-widest text-red-400">ENEMY</span>
                  <motion.div
                    animate={isAnimating && isPlayerTurn ? { x: [6, -6, 6, 0], transition: { duration: 0.4 } } : {}}
                  >
                    <GameCard
                      card={enemy.card}
                      showHP
                      currentHP={enemy.currentHP}
                    />
                  </motion.div>
                  {enemy.statusEffects.length > 0 && (
                    <div className="flex gap-1 flex-wrap justify-center">
                      {enemy.statusEffects.map((s, i) => (
                        <span key={i} className="text-[10px] bg-red-900/60 text-red-400 border border-red-700 rounded px-1.5 py-0.5 font-bold">
                          {s.type.toUpperCase()} ({s.turnsLeft})
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Attack button */}
              <div className="flex justify-center">
                <motion.button
                  data-testid="button-use-ability"
                  onClick={handlePlayerAttack}
                  disabled={!isPlayerTurn || isAnimating}
                  whileHover={isPlayerTurn && !isAnimating ? { scale: 1.04 } : {}}
                  whileTap={isPlayerTurn && !isAnimating ? { scale: 0.96 } : {}}
                  className={[
                    "flex items-center gap-3 font-game tracking-widest text-lg py-3.5 px-10 rounded-xl transition-all duration-200",
                    isPlayerTurn && !isAnimating
                      ? "bg-cyan-600 hover:bg-cyan-500 text-white shadow-[0_0_20px_rgba(6,182,212,0.4)]"
                      : "bg-zinc-800 text-zinc-600 cursor-not-allowed border border-zinc-700",
                  ].join(" ")}
                >
                  <Zap size={20} />
                  {isAnimating ? "..." : isPlayerTurn ? `USE: ${player.card.ability}` : "ENEMY ATTACKING..."}
                </motion.button>
              </div>

              {/* Battle log */}
              <div className="bg-zinc-900/60 border border-zinc-700 rounded-xl p-4 max-h-48 overflow-y-auto">
                <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-2">Battle Log</p>
                <div className="flex flex-col gap-0.5">
                  {logs.map((log) => (
                    <motion.p
                      key={log.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      className={`text-xs ${logColors[log.type]}`}
                    >
                      {log.message}
                    </motion.p>
                  ))}
                  <div ref={logEndRef} />
                </div>
              </div>
            </motion.div>
          )}

          {/* RESULT PHASE */}
          {phase === "result" && player && enemy && (
            <motion.div
              key="result"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center gap-8 py-12"
            >
              {winner === "player" ? (
                <>
                  <motion.div
                    initial={{ y: -30, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 200 }}
                    className="text-center"
                  >
                    <Trophy className="text-yellow-400 mx-auto mb-3" size={64} />
                    <h2 className="font-game text-6xl text-yellow-400 tracking-widest"
                      style={{ textShadow: "0 0 30px rgba(250,204,21,0.6), 4px 4px 0 #713f12" }}>
                      VICTORY!
                    </h2>
                    <p className="text-zinc-400 mt-2 text-sm">
                      {player.card.name} defeated {enemy.card.name}
                    </p>
                  </motion.div>
                  <div className="flex gap-8">
                    <GameCard card={player.card} showHP currentHP={player.currentHP} />
                    <div className="flex items-center">
                      <Swords className="text-yellow-400" size={32} />
                    </div>
                    <GameCard card={enemy.card} showHP currentHP={0} />
                  </div>
                </>
              ) : (
                <>
                  <motion.div
                    initial={{ y: -30, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    className="text-center"
                  >
                    <Skull className="text-red-500 mx-auto mb-3" size={64} />
                    <h2 className="font-game text-6xl text-red-500 tracking-widest"
                      style={{ textShadow: "0 0 30px rgba(239,68,68,0.6), 4px 4px 0 #7f1d1d" }}>
                      DEFEATED
                    </h2>
                    <p className="text-zinc-400 mt-2 text-sm">
                      {enemy.card.name} was too powerful
                    </p>
                  </motion.div>
                  <div className="flex gap-8">
                    <GameCard card={player.card} showHP currentHP={0} />
                    <div className="flex items-center">
                      <Swords className="text-red-400" size={32} />
                    </div>
                    <GameCard card={enemy.card} showHP currentHP={enemy.currentHP} />
                  </div>
                </>
              )}

              {/* Battle log summary */}
              <div className="bg-zinc-900/60 border border-zinc-700 rounded-xl p-4 max-h-40 overflow-y-auto w-full max-w-xl">
                <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-2">Battle Summary</p>
                <div className="flex flex-col gap-0.5">
                  {logs.map((log) => (
                    <p key={log.id} className={`text-xs ${logColors[log.type]}`}>
                      {log.message}
                    </p>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-4">
                <motion.button
                  data-testid="button-play-again"
                  onClick={resetBattle}
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  className="flex items-center gap-2 bg-pink-600 hover:bg-pink-500 text-white font-game tracking-widest text-lg py-3 px-8 rounded-xl transition-colors"
                >
                  <RotateCcw size={18} />
                  PLAY AGAIN
                </motion.button>
                <Link href="/">
                  <motion.button
                    data-testid="button-home"
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.96 }}
                    className="flex items-center gap-2 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-white font-game tracking-widest text-lg py-3 px-8 rounded-xl transition-colors"
                  >
                    HOME
                  </motion.button>
                </Link>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </div>
    </div>
  );
}
