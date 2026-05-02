# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## Artifacts

### Parrot Card (`artifacts/parrot-card`) — Preview at `/`
Turn-based card battle game based on The 10K Squad NFT collection on Monad Network.

**Features:**
- 32 cards: 8 characters × 4 tiers (Common, Uncommon, Rare, Legendary)
- Tier system with different ATK/DEF/SPD/HP stats
- NFT badge on Rare and Legendary cards
- Turn-based battle system with abilities, status effects (burn, poison, freeze, stun)
- Card collection browser with tier filtering
- Dark purple/pink arcade aesthetic with animated card effects

**Pages:**
- `/` — Main menu with featured cards fan display
- `/collection` — Browse all 32 cards, filter by tier
- `/battle` — Select a card and duel a randomly matched enemy

**Key files:**
- `src/data/cards.ts` — 32 card definitions with stats and abilities
- `src/data/gameLogic.ts` — Turn-based battle mechanics
- `src/components/GameCard.tsx` — Reusable card component with tier styling
- `public/characters/` — 8 character PNG images

**Future features planned:**
- Wallet connection (Monad Network)
- NFT verification for holder benefits
- Multiplayer duel
- Token rewards for wins

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
