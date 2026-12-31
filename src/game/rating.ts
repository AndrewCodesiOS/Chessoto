import type { BadgeInfo, DifficultyBand, DifficultyBandId, ItemDefinition, ItemId } from './types';

export const GAME_TITLE = 'Chessoto';

export const DIFFICULTY_BANDS: DifficultyBand[] = [
  {
    id: 1,
    label: 'Band 1 · Beginner',
    rangeLabel: '100–300',
    startingRating: 100,
    championScale: 1.0,
    championshipPeak: 550,
    description: 'Welcoming pace for newcomers learning piece moves and basic tactics.',
  },
  {
    id: 2,
    label: 'Band 2 · Casual',
    rangeLabel: '300–600',
    startingRating: 300,
    championScale: 1.35,
    championshipPeak: 850,
    description: 'Gentle club play for players who know the rules and spot simple captures.',
  },
  {
    id: 3,
    label: 'Band 3 · Developing',
    rangeLabel: '600–900',
    startingRating: 600,
    championScale: 1.7,
    championshipPeak: 1150,
    description: 'Opponents develop pieces cleanly and punish undefended hangers.',
  },
  {
    id: 4,
    label: 'Band 4 · Club Player',
    rangeLabel: '900–1,200',
    startingRating: 900,
    championScale: 2.05,
    championshipPeak: 1450,
    description: 'Solid positional and tactical matches across the eight clubs.',
  },
  {
    id: 5,
    label: 'Band 5 · Competitor',
    rangeLabel: '1,200–1,500',
    startingRating: 1200,
    championScale: 2.4,
    championshipPeak: 1750,
    description: 'Sharp club champions with disciplined openings and endgames.',
  },
  {
    id: 6,
    label: 'Band 6 · Expert',
    rangeLabel: '1,500–2,100',
    startingRating: 1500,
    championScale: 2.8,
    championshipPeak: 2150,
    description: 'Demanding tactical play where every tempo matters.',
  },
  {
    id: 7,
    label: 'Band 7 · Master',
    rangeLabel: '2,100+',
    startingRating: 2100,
    championScale: 3.3,
    championshipPeak: 2500,
    description: 'Maximum engine search depth for seasoned tournament players.',
  },
];

export const REGIONAL_BADGES: BadgeInfo[] = [
  { id: 1, name: 'Harvest Pawn Badge', townName: 'Pawn Valley', championName: 'Marigold', baselineRating: 200, inVerticalSlice: true },
  { id: 2, name: 'Timber Rook Badge', townName: 'Rook Ridge', championName: 'Rowan', baselineRating: 250, inVerticalSlice: false },
  { id: 3, name: 'Spoke Knight Badge', townName: 'Knight Harbor', championName: 'Evelyn', baselineRating: 350, inVerticalSlice: false },
  { id: 4, name: 'Crown Queen Badge', townName: 'Queen City', championName: 'Victoria', baselineRating: 400, inVerticalSlice: false },
  { id: 5, name: 'Diagonal Badge', townName: 'Bishop Bay', championName: 'Marina', baselineRating: 500, inVerticalSlice: false },
  { id: 6, name: 'Midnight Gambit Badge', townName: 'Dusk Hollow', championName: 'Nocturne', baselineRating: 600, inVerticalSlice: false },
  { id: 7, name: 'Fortress Badge', townName: 'Castle Grove', championName: 'Gideon', baselineRating: 800, inVerticalSlice: false },
  { id: 8, name: 'Grandmaster Seal', townName: 'Check Island', championName: 'Aurelia', baselineRating: 1000, inVerticalSlice: false },
];

export const ITEMS: Record<ItemId, ItemDefinition> = {
  blunder_juice: {
    id: 'blunder_juice',
    name: 'Blunder Juice',
    category: 'consumable',
    buyPrice: 45,
    sellPrice: 22,
    shortDesc: 'Auto-rejects 1 major blunder per match.',
    longDesc:
      'Officially sanctioned across every chess club and championship! Sip before a match to automatically bounce back one major blunder—once per match.',
    preMatchUsable: true,
  },
  white_bracelet: {
    id: 'white_bracelet',
    name: 'White Bracelet',
    category: 'consumable',
    buyPrice: 30,
    sellPrice: 15,
    shortDesc: 'Guarantees White pieces in your next match.',
    longDesc:
      'A sleek ivory-woven tournament band. Consumed before a match to guarantee you play the White pieces and move first.',
    preMatchUsable: true,
  },
  black_bracelet: {
    id: 'black_bracelet',
    name: 'Black Bracelet',
    category: 'consumable',
    buyPrice: 30,
    sellPrice: 15,
    shortDesc: 'Guarantees Black pieces in your next match.',
    longDesc:
      'A matte obsidian-woven tournament band. Consumed before a match to guarantee you play the Black pieces and counterattack.',
    preMatchUsable: true,
  },
  opening_page: {
    id: 'opening_page',
    name: 'Opening Page',
    category: 'key',
    buyPrice: 0,
    sellPrice: 0,
    shortDesc: 'A loose illustrated page for your Opening Library.',
    longDesc:
      'A crisp diagrammed page of opening theory found in the world. Automatically filed into START → OPENINGS.',
  },
  tactics_book: {
    id: 'tactics_book',
    name: 'Tactics Handbook',
    category: 'collectible',
    buyPrice: 45,
    sellPrice: 22,
    shortDesc: 'Portable Tactics puzzles + grants +1 RTG study bonus on wins.',
    longDesc:
      'A crimson pocket handbook packed with forks, pins, skewers, and checkmates. Open it from your Bag anytime to drill Tactics Puzzles anywhere, plus earn +1 bonus Rating on match wins.',
  },
  puzzle_book: {
    id: 'puzzle_book',
    name: 'Pocket Puzzle Book',
    category: 'collectible',
    buyPrice: 55,
    sellPrice: 28,
    shortDesc: 'Full Chessoto puzzle workbook + grants +1 RTG study bonus on wins.',
    longDesc:
      'A royal-blue puzzle compendium covering both tactics and endgames. Open it from your Bag to solve puzzles anywhere in Chessoto, plus earn +1 bonus Rating on match wins.',
  },
  endgame_book: {
    id: 'endgame_book',
    name: 'Endgame Manual',
    category: 'collectible',
    buyPrice: 50,
    sellPrice: 25,
    shortDesc: 'Portable Endgame puzzles + grants +1 RTG study bonus on wins.',
    longDesc:
      'An emerald manual covering ladder mates, pawn promotions, and stalemate traps. Open it from your Bag to train Endgames anywhere, plus earn +1 bonus Rating on match wins.',
  },
  chess_book: {
    id: 'chess_book',
    name: 'Pocket Strategy Book',
    category: 'collectible',
    buyPrice: 50,
    sellPrice: 25,
    shortDesc: 'Portable puzzle workbook + grants +1 RTG study bonus on wins.',
    longDesc:
      'A well-thumbed chess strategy handbook. Open it from your Bag anytime to solve puzzles on the go, plus earn +1 bonus Rating on match wins.',
  },
  lucky_ring: {
    id: 'lucky_ring',
    name: 'Lucky Ring',
    category: 'collectible',
    buyPrice: 0,
    sellPrice: 250,
    shortDesc: 'Rare find: 1% chance an opponent slips on a turn.',
    longDesc:
      'A gleaming brass signet shaped like a tiny knight. Rumored to give a 1% chance an opponent overlooks a tactic—or sell it at a shop for a tidy sum.',
  },
  pocket_chess_set: {
    id: 'pocket_chess_set',
    name: "Dad's Travel Chess Set",
    category: 'key',
    buyPrice: 0,
    sellPrice: 0,
    shortDesc: 'Your 10th birthday gift from home.',
    longDesc:
      'A hand-carved magnetic walnut travel set gifted on your 10th birthday in Board Town. It feels lucky in your backpack.',
  },
};

export function getDifficultyBand(id: DifficultyBandId): DifficultyBand {
  return DIFFICULTY_BANDS.find((b) => b.id === id) ?? DIFFICULTY_BANDS[0];
}

/**
 * Scales a baseline NPC Rating (tuned for Band 1) smoothly to the player's selected
 * difficulty band so every player gets an accessible yet rewarding progression.
 * Jon always starts at 100 Rating on his very first encounter per GDD §7.1!
 */
export function scaleNpcRating(
  baseRating: number,
  difficulty: DifficultyBandId,
  options?: { isFirstJonEncounter?: boolean; isTutorial?: boolean }
): number {
  if (options?.isFirstJonEncounter) return 100;
  if (options?.isTutorial) return Math.max(100, getDifficultyBand(difficulty).startingRating - 20);

  const band = getDifficultyBand(difficulty);
  // Shift base around the player's starting rating while keeping relative hierarchy intact
  const offsetFromStart = baseRating - 100;
  const scaled = Math.round((band.startingRating + offsetFromStart * band.championScale) / 5) * 5;
  return Math.max(100, Math.min(2500, scaled));
}

/**
 * Elo-style Rating update (player-facing term is always "Rating").
 * Includes minimum floor of 100 and optional +1 Chess Book bonus on wins.
 */
export function calculateRatingChange(
  playerRating: number,
  opponentRating: number,
  result: 'win' | 'loss' | 'draw',
  hasChessBook: boolean
): number {
  const expected = 1 / (1 + Math.pow(10, (opponentRating - playerRating) / 400));
  const actual = result === 'win' ? 1 : result === 'draw' ? 0.5 : 0;
  const kFactor = playerRating < 600 ? 36 : playerRating < 1400 ? 28 : 20;
  let delta = Math.round(kFactor * (actual - expected));

  // Ensure meaningful feedback on wins and gentle losses for casual friendliness
  if (result === 'win' && delta < 4) delta = 4;
  if (result === 'loss' && delta > -3) delta = -3;
  if (result === 'win' && hasChessBook) delta += 1;

  // Never drop player below 100 Rating
  if (playerRating + delta < 100) {
    delta = 100 - playerRating;
  }
  return delta;
}

/**
 * GDD §6.6 NPC Refusal Rule:
 * Ordinary NPCs may refuse a challenge if player's Rating is >= 300 higher.
 * Town champions and tutorials ALWAYS remain challengeable!
 */
export function shouldNpcRefuseChallenge(
  playerRating: number,
  npcRating: number,
  isChampion?: boolean,
  isTutorial?: boolean
): boolean {
  if (isChampion || isTutorial) return false;
  return playerRating - npcRating >= 300;
}

/**
 * Controlled zero-drift background NPC rating fluctuation (no heavy chess sims).
 * Keeps regional leaderboard feeling alive while anchoring each NPC near their tier.
 */
export function simulateNpcRatingsTick(
  npcRatings: Record<string, number>,
  npcAnchors: Record<string, number>,
  npcRecords: Record<string, { wins: number; losses: number }>
): {
  nextRatings: Record<string, number>;
  nextRecords: Record<string, { wins: number; losses: number }>;
} {
  const nextRatings = { ...npcRatings };
  const nextRecords = { ...npcRecords };

  const ids = Object.keys(nextRatings);
  // Pick 2-3 NPCs to have a simulated club result
  const count = Math.min(3, ids.length);
  for (let i = 0; i < count; i++) {
    const id = ids[Math.floor(Math.random() * ids.length)];
    const current = nextRatings[id];
    const anchor = npcAnchors[id] ?? current;
    // Mean-reverting drift so leaderboard never inflates or deflates out of control
    const pull = anchor - current;
    const winProb = Math.max(0.25, Math.min(0.75, 0.5 + pull / 160));
    const won = Math.random() < winProb;
    const step = 3 + Math.floor(Math.random() * 8);
    const updated = Math.max(100, current + (won ? step : -step));
    nextRatings[id] = updated;
    const rec = nextRecords[id] ?? { wins: 5, losses: 5 };
    nextRecords[id] = {
      wins: rec.wins + (won ? 1 : 0),
      losses: rec.losses + (won ? 0 : 1),
    };
  }

  return { nextRatings, nextRecords };
}
