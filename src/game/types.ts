export type Direction = 'up' | 'down' | 'left' | 'right';

export type Gender = 'boy' | 'girl';

export type DifficultyBandId = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface DifficultyBand {
  id: DifficultyBandId;
  label: string;
  rangeLabel: string;
  startingRating: number;
  championScale: number; // Multiplier/offset target for Badge 1-8 progression
  championshipPeak: number;
  description: string;
}

export type MapId =
  | 'home_bedroom'
  | 'home_interior'
  | 'jons_house'
  | 'board_town_lab'
  | 'board_town'
  | 'route_1'
  | 'pawn_valley'
  | 'pawn_valley_club'
  | 'pawn_valley_shop'
  | 'pawn_valley_school';

export type WeatherType = 'sunny' | 'overcast' | 'light_rain' | 'thunderstorm' | 'snow';

export type TimeOfDay = 'morning' | 'day' | 'dusk' | 'night';

export type ItemId =
  | 'blunder_juice'
  | 'white_bracelet'
  | 'black_bracelet'
  | 'opening_page'
  | 'tactics_book'
  | 'puzzle_book'
  | 'endgame_book'
  | 'chess_book'
  | 'lucky_ring'
  | 'pocket_chess_set';

export interface ItemDefinition {
  id: ItemId;
  name: string;
  category: 'consumable' | 'collectible' | 'key';
  buyPrice: number; // 0 if not purchasable
  sellPrice: number; // 50% of buyPrice or collectible value
  shortDesc: string;
  longDesc: string;
  preMatchUsable?: boolean;
}

export interface InventoryEntry {
  itemId: ItemId;
  quantity: number;
}

export type SpriteVariant =
  | 'boy'
  | 'girl'
  | 'dad'
  | 'mom'
  | 'jon'
  | 'elena'
  | 'prof_rook'
  | 'lab_aide'
  | 'instructor_nora'
  | 'milo'
  | 'champion_marigold'
  | 'coach_arthur'
  | 'shopkeeper'
  | 'villager_m'
  | 'villager_f'
  | 'farmer'
  | 'kid';

export interface NpcData {
  id: string;
  name: string;
  title: string;
  mapId: MapId;
  x: number;
  y: number;
  facing: Direction;
  wanderRadius?: number;
  sprite: SpriteVariant;
  isChessPlayer: boolean;
  isChampion?: boolean;
  badgeId?: number;
  isTutorial?: boolean;
  isRival?: boolean;
  isCoach?: boolean;
  isShopkeeper?: boolean;
  baseRating: number; // Relative to baseline difficulty 1
  openingStyle?: 'caro_kann' | 'classical' | 'aggressive' | 'solid';
  dialogue: {
    greeting: string[];
    nightGreeting?: string[];
    afterWin?: string[];
    afterLoss?: string[];
    refuseHighRating?: string[];
  };
  rewardMoney?: number;
  lossPenalty?: number;
}

export interface WorldCollectible {
  id: string;
  mapId: MapId;
  x: number;
  y: number;
  itemId: ItemId;
  quantity: number;
  label: string;
  openingPageId?: string;
}

export interface CompletedGameRecord {
  id: string;
  opponentId: string;
  opponentName: string;
  opponentRating: number;
  playerColor: 'w' | 'b';
  result: 'win' | 'loss' | 'draw';
  pgn: string;
  movesSan: string[];
  fens: string[]; // FEN before each move, plus final FEN
  playedAt: string;
  ratingDelta: number;
  reviewed: boolean;
}

export type MoveClassification = 'best' | 'good' | 'inaccuracy' | 'mistake' | 'blunder';

export interface AnalyzedMove {
  ply: number;
  moveNumber: number;
  color: 'w' | 'b';
  san: string;
  fenBefore: string;
  fenAfter: string;
  evalBeforeCp: number; // From mover's perspective
  evalAfterCp: number; // From mover's perspective
  cpLoss: number;
  bestMoveSan: string;
  bestMoveFrom: string;
  bestMoveTo: string;
  classification: MoveClassification;
  coachNote: string;
  isCritical: boolean;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  title: string;
  town: string;
  rating: number;
  previousRating: number;
  wins: number;
  losses: number;
  isPlayer?: boolean;
  isChampion?: boolean;
  isRival?: boolean;
}

export interface BadgeInfo {
  id: number;
  name: string;
  townName: string;
  championName: string;
  baselineRating: number;
  inVerticalSlice: boolean;
}

export interface SaveState {
  version: number;
  workingTitle: string;
  playerName: string;
  gender: Gender;
  difficulty: DifficultyBandId;
  startDate: string;
  playTimeSeconds: number;
  rating: number;
  money: number;
  wins: number;
  losses: number;
  draws: number;
  badges: number[];
  discoveredMaps: MapId[];
  currentMap: MapId;
  playerX: number;
  playerY: number;
  playerFacing: Direction;
  inventory: InventoryEntry[];
  collectedWorldItems: string[];
  unlockedOpeningPages: string[];
  masteredOpeningPages: string[];
  solvedPuzzles: string[];
  tutorialCompleted: boolean;
  birthdayGiftClaimed: boolean;
  jonMetOnRoute: boolean;
  clubMemberships: string[];
  coachedDatesByTown: Record<string, string>; // townId -> YYYY-MM-DD
  npcRatings: Record<string, number>;
  npcRecords: Record<string, { wins: number; losses: number }>;
  defeatedNpcs: string[];
  recentGames: CompletedGameRecord[];
  lastSimTick: number;
}
