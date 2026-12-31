import type { DifficultyBandId, Gender, MapId, SaveState } from './types';
import { getDifficultyBand, scaleNpcRating } from './rating';
import { GAME_MAPS, REGIONAL_LEADERBOARD_ROSTER, SOLID_TILES, WORLD_NPCS } from './worldData';
import { STARTER_OPENING_PAGES } from './openingsData';

const SAVE_KEY = 'chess_rpg_vertical_slice_save_v1';
export const SAVE_VERSION = 2;

interface StoredSaveEnvelope {
  version: number;
  checksum: number;
  savedAt: string;
  data: SaveState;
}

function computeChecksum(payload: string): number {
  let hash = 5381;
  for (let i = 0; i < payload.length; i++) {
    hash = ((hash << 5) + hash + payload.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function createInitialNpcRatings(difficulty: DifficultyBandId): {
  ratings: Record<string, number>;
  records: Record<string, { wins: number; losses: number }>;
} {
  const ratings: Record<string, number> = {};
  const records: Record<string, { wins: number; losses: number }> = {};

  for (const npc of WORLD_NPCS) {
    if (!npc.isChessPlayer) continue;
    ratings[npc.id] = scaleNpcRating(npc.baseRating, difficulty, {
      isFirstJonEncounter: npc.id === 'jon_rival',
      isTutorial: npc.isTutorial,
    });
    records[npc.id] = {
      wins: npc.id === 'jon_rival' ? 0 : 4 + (npc.baseRating % 7),
      losses: npc.id === 'jon_rival' ? 0 : 3 + (npc.baseRating % 5),
    };
  }

  for (const reg of REGIONAL_LEADERBOARD_ROSTER) {
    ratings[reg.id] = reg.fixedRating ? reg.baseRating : scaleNpcRating(reg.baseRating, difficulty);
    records[reg.id] = {
      wins: reg.fixedRating ? 900 : 12 + (reg.baseRating % 15),
      losses: reg.fixedRating ? 1 : 4 + (reg.baseRating % 8),
    };
  }

  return { ratings, records };
}

const SAFE_MAP_SPAWNS: Record<MapId, { x: number; y: number }> = {
  home_bedroom: { x: 3, y: 5 },
  home_interior: { x: 7, y: 8 },
  jons_house: { x: 6, y: 7 },
  board_town_lab: { x: 7, y: 9 },
  board_town: { x: 5, y: 6 },
  route_1: { x: 9, y: 17 },
  pawn_valley: { x: 11, y: 15 },
  pawn_valley_club: { x: 7, y: 9 },
  pawn_valley_shop: { x: 6, y: 7 },
  pawn_valley_school: { x: 6, y: 7 },
};

function sanitizeLoadedSave(raw: SaveState): SaveState {
  const validMapId: MapId = raw.currentMap in GAME_MAPS ? raw.currentMap : 'home_bedroom';
  const map = GAME_MAPS[validMapId];
  let px = raw.playerX;
  let py = raw.playerY;

  const outOfBounds =
    py < 0 || py >= map.rows.length || px < 0 || px >= map.rows[0].length;
  const onSolid = !outOfBounds && SOLID_TILES.has(map.rows[py][px]);
  if (outOfBounds || onSolid) {
    px = SAFE_MAP_SPAWNS[validMapId].x;
    py = SAFE_MAP_SPAWNS[validMapId].y;
  }

  // Backfill any newly playable NPC ratings & records cleanly
  const { ratings: initialRatings, records: initialRecords } = createInitialNpcRatings(
    raw.difficulty ?? 1
  );
  const mergedRatings = { ...initialRatings, ...(raw.npcRatings ?? {}) };
  const mergedRecords = { ...initialRecords, ...(raw.npcRecords ?? {}) };
  delete mergedRatings['reg_over9000'];
  delete mergedRecords['reg_over9000'];

  const discovered = Array.from(
    new Set<MapId>([...(raw.discoveredMaps ?? []), 'home_bedroom', 'home_interior', 'board_town'])
  );

  const unlockedOpeningPages = Array.from(
    new Set<string>([...STARTER_OPENING_PAGES, ...(raw.unlockedOpeningPages ?? [])])
  );
  const masteredOpeningPages = Array.from(new Set<string>(raw.masteredOpeningPages ?? []));
  const solvedPuzzles = Array.from(new Set<string>(raw.solvedPuzzles ?? []));

  return {
    ...raw,
    workingTitle: 'Chessoto',
    currentMap: validMapId,
    playerX: px,
    playerY: py,
    discoveredMaps: discovered,
    unlockedOpeningPages,
    masteredOpeningPages,
    solvedPuzzles,
    npcRatings: mergedRatings,
    npcRecords: mergedRecords,
  };
}

export function createNewSaveState(params: {
  playerName: string;
  gender: Gender;
  difficulty: DifficultyBandId;
  workingTitle: string;
}): SaveState {
  const band = getDifficultyBand(params.difficulty);
  const { ratings, records } = createInitialNpcRatings(params.difficulty);
  const today = new Date().toISOString().slice(0, 10);

  return {
    version: SAVE_VERSION,
    workingTitle: params.workingTitle,
    playerName: params.playerName.trim() || 'Alex',
    gender: params.gender,
    difficulty: params.difficulty,
    startDate: today,
    playTimeSeconds: 0,
    rating: band.startingRating,
    money: 120,
    wins: 0,
    losses: 0,
    draws: 0,
    badges: [],
    discoveredMaps: ['home_bedroom', 'home_interior', 'board_town'],
    currentMap: 'home_bedroom',
    playerX: 3,
    playerY: 5,
    playerFacing: 'right',
    inventory: [{ itemId: 'blunder_juice', quantity: 1 }],
    collectedWorldItems: [],
    unlockedOpeningPages: [...STARTER_OPENING_PAGES],
    masteredOpeningPages: [],
    solvedPuzzles: [],
    tutorialCompleted: false,
    birthdayGiftClaimed: false,
    jonMetOnRoute: false,
    clubMemberships: ['board_town'],
    coachedDatesByTown: {},
    npcRatings: ratings,
    npcRecords: records,
    defeatedNpcs: [],
    recentGames: [],
    lastSimTick: Date.now(),
  };
}

export function saveGameToLocal(state: SaveState): boolean {
  try {
    const serialized = JSON.stringify(state);
    const envelope: StoredSaveEnvelope = {
      version: SAVE_VERSION,
      checksum: computeChecksum(serialized),
      savedAt: new Date().toISOString(),
      data: state,
    };
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(envelope));
    return true;
  } catch {
    return false;
  }
}

export function loadGameFromLocal(): { state: SaveState | null; corrupted: boolean } {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return { state: null, corrupted: false };
    const parsed = JSON.parse(raw) as StoredSaveEnvelope;
    if (!parsed || typeof parsed !== 'object' || !parsed.data) {
      return { state: null, corrupted: true };
    }
    const serialized = JSON.stringify(parsed.data);
    if (computeChecksum(serialized) !== parsed.checksum) {
      return { state: null, corrupted: true };
    }
    return { state: sanitizeLoadedSave(parsed.data), corrupted: false };
  } catch {
    return { state: null, corrupted: true };
  }
}

export function clearLocalSave(): void {
  try {
    window.localStorage.removeItem(SAVE_KEY);
  } catch {
    // ignore storage errors
  }
}
