import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  CompletedGameRecord,
  Direction,
  DifficultyBandId,
  Gender,
  ItemId,
  NpcData,
  SaveState,
  TimeOfDay,
  WeatherType,
} from './game/types';
import {
  GAME_MAPS,
  REGIONAL_LEADERBOARD_ROSTER,
  SOLID_TILES,
  WORLD_COLLECTIBLES,
  WORLD_NPCS,
} from './game/worldData';
import {
  GAME_TITLE,
  ITEMS,
  scaleNpcRating,
  simulateNpcRatingsTick,
} from './game/rating';
import {
  computeRealTimeWeather,
  formatClock,
  getTimeOfDayFromHour,
  TIME_LABELS,
  WEATHER_LABELS,
} from './game/weather';
import { createNewSaveState, loadGameFromLocal, saveGameToLocal } from './game/saveSystem';
import { sound } from './game/audio';
import { OverworldCanvas } from './components/OverworldCanvas';
import { TitleScreen } from './components/TitleScreen';
import { ChessMatchModal } from './components/ChessMatchModal';
import { PracticeChessModal } from './components/PracticeChessModal';
import { PostGameReviewModal } from './components/PostGameReviewModal';
import { PlayerPhoneModal, type PhoneTab } from './components/PlayerPhoneModal';
import { OpeningLibraryModal } from './components/OpeningLibraryModal';
import { TacticsPuzzleModal, type PuzzleDeskTab } from './components/TacticsPuzzleModal';
import { ShopModal } from './components/ShopModal';
import { BlunderJuiceAdArt, ChessotoItemArt, type BlunderAdVariant } from './components/ChessotoArt';
import {
  findOpeningPageById,
  NPC_FIRST_WIN_OPENING_PAGE,
  pickNextLockedPage,
  TOTAL_OPENING_PAGES,
} from './game/openingsData';
import type { ChessPuzzle } from './game/puzzlesData';
import type { WorldCollectible } from './game/types';

interface DialogueState {
  speaker: string;
  subtitle?: string;
  lines: string[];
  lineIndex: number;
  npc?: NpcData;
  openPracticeBoard?: boolean;
  openPuzzleStation?: PuzzleDeskTab;
  openOpeningBook?: { bookId: string; pageId?: string };
  adVariant?: BlunderAdVariant;
  itemIconId?: ItemId;
}

interface NpcLivePos {
  x: number;
  y: number;
  facing: Direction;
}

function createInitialNpcPositions(): Record<string, NpcLivePos> {
  const map: Record<string, NpcLivePos> = {};
  for (const npc of WORLD_NPCS) {
    map[npc.id] = { x: npc.x, y: npc.y, facing: npc.facing };
  }
  return map;
}

function oppositeDirection(dir: Direction): Direction {
  if (dir === 'up') return 'down';
  if (dir === 'down') return 'up';
  if (dir === 'left') return 'right';
  return 'left';
}

type StartMenuActionId = PhoneTab | 'openings' | 'save' | 'exit';

const START_MENU_ITEMS: Array<{ id: StartMenuActionId; label: string; badge?: string }> = [
  { id: 'profile', label: 'PLAYER CARD' },
  { id: 'openings', label: 'OPENINGS' },
  { id: 'leaderboard', label: 'LEADERBOARD' },
  { id: 'map', label: 'TOWN MAP' },
  { id: 'bag', label: 'BAG' },
  { id: 'save', label: 'SAVE' },
  { id: 'system', label: 'OPTIONS' },
  { id: 'exit', label: 'EXIT' },
];

const COACHING_COST = 60;
const COACHING_RATING_GAIN = 5;
const REVIEW_COST = 35;

export default function App() {
  const [screen, setScreen] = useState<'title' | 'playing'>('title');
  const [save, setSave] = useState<SaveState | null>(() => loadGameFromLocal().state);
  const [npcPositions, setNpcPositions] = useState<Record<string, NpcLivePos>>(createInitialNpcPositions);
  const [previousNpcRatings, setPreviousNpcRatings] = useState<Record<string, number>>({});
  const [dialogue, setDialogue] = useState<DialogueState | null>(null);
  const [activeMatchNpc, setActiveMatchNpc] = useState<NpcData | null>(null);
  const [matchStartInPieceTutorial, setMatchStartInPieceTutorial] = useState(false);
  const [showStartMenu, setShowStartMenu] = useState(false);
  const [startMenuIndex, setStartMenuIndex] = useState(0);
  const [showPhone, setShowPhone] = useState(false);
  const [phoneTab, setPhoneTab] = useState<PhoneTab>('profile');
  const [showOpeningLibrary, setShowOpeningLibrary] = useState(false);
  const [openingLibraryFocus, setOpeningLibraryFocus] = useState<{
    bookId: string | null;
    pageId: string | null;
  }>({ bookId: null, pageId: null });
  const [showShop, setShowShop] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const [showPracticeBoard, setShowPracticeBoard] = useState(false);
  const [activePuzzleStation, setActivePuzzleStation] = useState<PuzzleDeskTab | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [isMoving, setIsMoving] = useState(false);
  const [muted, setMuted] = useState(false);

  // Tactile visual feedback states for Game Boy controls
  const [activeDpadVisual, setActiveDpadVisual] = useState<Direction | null>(null);
  const [activeBVisual, setActiveBVisual] = useState(false);
  const [activeAVisual, setActiveAVisual] = useState(false);

  const [now, setNow] = useState<Date>(() => new Date());
  const [timeOverride, setTimeOverride] = useState<TimeOfDay | 'live'>('live');
  const [weatherOverride, setWeatherOverride] = useState<WeatherType | 'live'>('live');

  const pressedKeysRef = useRef<Set<string>>(new Set());
  const heldDpadDirRef = useRef<Direction | null>(null);
  const canvasHoldDirRef = useRef<Direction | null>(null);
  const heldBRef = useRef<boolean>(false);
  const lastMoveTimeRef = useRef<number>(0);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((cur) => (cur === msg ? null : cur));
    }, 2400);
  }, []);

  // Live 1-second clock & playtime counter
  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(new Date());
      if (screen === 'playing') {
        setSave((prev) => (prev ? { ...prev, playTimeSeconds: prev.playTimeSeconds + 1 } : prev));
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [screen]);

  // Controlled periodic NPC Rating simulation (offline, zero background engine overhead)
  useEffect(() => {
    if (screen !== 'playing') return;
    const id = window.setInterval(() => {
      setSave((prev) => {
        if (!prev) return prev;
        const anchors: Record<string, number> = {};
        for (const npc of WORLD_NPCS) {
          if (npc.isChessPlayer) {
            anchors[npc.id] = scaleNpcRating(npc.baseRating, prev.difficulty, {
              isFirstJonEncounter: npc.id === 'jon_rival' && !prev.jonMetOnRoute,
              isTutorial: npc.isTutorial,
            });
          }
        }
        for (const reg of REGIONAL_LEADERBOARD_ROSTER) {
          anchors[reg.id] = reg.fixedRating
            ? reg.baseRating
            : scaleNpcRating(reg.baseRating, prev.difficulty);
        }
        setPreviousNpcRatings({ ...prev.npcRatings });
        const { nextRatings, nextRecords } = simulateNpcRatingsTick(
          prev.npcRatings,
          anchors,
          prev.npcRecords
        );
        return {
          ...prev,
          npcRatings: nextRatings,
          npcRecords: nextRecords,
          lastSimTick: Date.now(),
        };
      });
    }, 45000);
    return () => window.clearInterval(id);
  }, [screen]);

  // Manual save only: game progress is only persisted when the player selects SAVE!

  const timeOfDay: TimeOfDay =
    timeOverride === 'live' ? getTimeOfDayFromHour(now.getHours()) : timeOverride;
  const weather: WeatherType =
    weatherOverride === 'live' ? computeRealTimeWeather(now) : weatherOverride;

  const isBlockingModalOpen = Boolean(
    activeMatchNpc ||
      showPhone ||
      showOpeningLibrary ||
      showShop ||
      showReview ||
      showPracticeBoard ||
      activePuzzleStation
  );
  const isOverlayOpen = Boolean(dialogue || showStartMenu || isBlockingModalOpen);
  const currentMap = save ? GAME_MAPS[save.currentMap] : GAME_MAPS.home_bedroom;

  // Release any held movement inputs whenever an overlay opens or window loses focus
  useEffect(() => {
    if (isOverlayOpen) {
      heldDpadDirRef.current = null;
      canvasHoldDirRef.current = null;
      setActiveDpadVisual(null);
      setIsMoving(false);
    }
  }, [isOverlayOpen]);

  useEffect(() => {
    const clearAllHolds = () => {
      heldDpadDirRef.current = null;
      canvasHoldDirRef.current = null;
      heldBRef.current = false;
      pressedKeysRef.current.clear();
      setActiveDpadVisual(null);
      setActiveBVisual(false);
      setActiveAVisual(false);
      setIsMoving(false);
    };
    const handleGlobalPointerUp = () => {
      heldDpadDirRef.current = null;
      canvasHoldDirRef.current = null;
      heldBRef.current = false;
      setActiveDpadVisual(null);
      setActiveBVisual(false);
      setActiveAVisual(false);
    };
    window.addEventListener('blur', clearAllHolds);
    window.addEventListener('pointerup', handleGlobalPointerUp);
    return () => {
      window.removeEventListener('blur', clearAllHolds);
      window.removeEventListener('pointerup', handleGlobalPointerUp);
    };
  }, []);

  // Snapshot player tile & collected items in a ref so the 1.4s NPC wander interval isn't reset by the 1s playtime tick
  const playerSnapshotRef = useRef<{ x: number; y: number; collected: string[] }>({
    x: 0,
    y: 0,
    collected: [],
  });
  if (save) {
    playerSnapshotRef.current = {
      x: save.playerX,
      y: save.playerY,
      collected: save.collectedWorldItems,
    };
  }

  const currentMapId = save?.currentMap ?? null;

  // Natural Pokémon-style NPC wandering on the current map (pauses during menus, dialogue, or matches)
  useEffect(() => {
    if (screen !== 'playing' || isOverlayOpen || !currentMapId) return;

    const map = GAME_MAPS[currentMapId];
    const mapBaseNpcs = WORLD_NPCS.filter((n) => n.mapId === currentMapId);
    if (mapBaseNpcs.length === 0) return;

    const timer = window.setInterval(() => {
      const { x: playerX, y: playerY, collected } = playerSnapshotRef.current;

      setNpcPositions((prev) => {
        let changed = false;
        const next = { ...prev };
        const dirs: Direction[] = ['up', 'down', 'left', 'right'];

        for (const npc of mapBaseNpcs) {
          const radius = npc.wanderRadius ?? 0;
          if (radius <= 0) continue;
          // Natural staggered idle rhythm (~42% chance per tick)
          if (Math.random() > 0.42) continue;

          const cur = next[npc.id] ?? { x: npc.x, y: npc.y, facing: npc.facing };

          // 30% chance to just pause & look around in a new direction
          if (Math.random() < 0.3) {
            const lookDir = dirs[Math.floor(Math.random() * dirs.length)];
            if (lookDir !== cur.facing) {
              next[npc.id] = { ...cur, facing: lookDir };
              changed = true;
            }
            continue;
          }

          // Otherwise try stepping 1 tile in a random cardinal direction within wanderRadius
          const stepDir = dirs[Math.floor(Math.random() * dirs.length)];
          const dx = stepDir === 'left' ? -1 : stepDir === 'right' ? 1 : 0;
          const dy = stepDir === 'up' ? -1 : stepDir === 'down' ? 1 : 0;
          const nx = cur.x + dx;
          const ny = cur.y + dy;

          // Keep tethered near spawn home
          if (Math.abs(nx - npc.x) > radius || Math.abs(ny - npc.y) > radius) continue;
          // Stay inside map bounds
          if (ny < 0 || ny >= map.rows.length || nx < 0 || nx >= map.rows[0].length) continue;
          // Respect solid tiles & warps
          if (SOLID_TILES.has(map.rows[ny][nx])) continue;
          if (map.warps.some((w) => w.x === nx && w.y === ny)) continue;
          // Never step onto the player
          if (nx === playerX && ny === playerY) continue;
          // Never step onto an uncollected item
          if (
            WORLD_COLLECTIBLES.some(
              (c) =>
                c.mapId === currentMapId &&
                c.x === nx &&
                c.y === ny &&
                !collected.includes(c.id)
            )
          ) {
            continue;
          }
          // Never collide with another NPC's live tile
          const occupiedByOther = mapBaseNpcs.some((other) => {
            if (other.id === npc.id) return false;
            const opos = next[other.id] ?? { x: other.x, y: other.y, facing: other.facing };
            return opos.x === nx && opos.y === ny;
          });
          if (occupiedByOther) continue;

          next[npc.id] = { x: nx, y: ny, facing: stepDir };
          changed = true;
        }

        return changed ? next : prev;
      });
    }, 1400);

    return () => window.clearInterval(timer);
  }, [screen, isOverlayOpen, currentMapId]);

  const mapNpcs = useMemo(() => {
    if (!currentMapId) return [];
    return WORLD_NPCS.filter((n) => n.mapId === currentMapId).map((npc) => {
      const live = npcPositions[npc.id];
      return live ? { ...npc, x: live.x, y: live.y, facing: live.facing } : npc;
    });
  }, [currentMapId, npcPositions]);

  const mapCollectibles = useMemo(
    () =>
      save
        ? WORLD_COLLECTIBLES.filter(
            (c) => c.mapId === save.currentMap && !save.collectedWorldItems.includes(c.id)
          )
        : [],
    [save]
  );

  const addItemToInventory = useCallback((itemId: ItemId, qty = 1) => {
    setSave((prev) => {
      if (!prev) return prev;
      const existing = prev.inventory.find((i) => i.itemId === itemId);
      const nextInv = existing
        ? prev.inventory.map((i) =>
            i.itemId === itemId ? { ...i, quantity: i.quantity + qty } : i
          )
        : [...prev.inventory, { itemId, quantity: qty }];
      return { ...prev, inventory: nextInv };
    });
  }, []);

  const consumeItemFromInventory = useCallback((itemId: ItemId, qty = 1) => {
    setSave((prev) => {
      if (!prev) return prev;
      const nextInv = prev.inventory
        .map((i) => (i.itemId === itemId ? { ...i, quantity: Math.max(0, i.quantity - qty) } : i))
        .filter((i) => i.quantity > 0);
      return { ...prev, inventory: nextInv };
    });
  }, []);

  const triggerCollectiblePickup = useCallback(
    (pickup: WorldCollectible, moveTo?: { x: number; y: number; dir: Direction }) => {
      if (!save) return;
      sound.playPickup();

      // Loose Opening Pages found in the world are filed straight into your Opening Library!
      if (pickup.itemId === 'opening_page') {
        const directMatch =
          pickup.openingPageId && !save.unlockedOpeningPages.includes(pickup.openingPageId)
            ? findOpeningPageById(pickup.openingPageId)
            : null;
        const target = directMatch ?? pickNextLockedPage(save.unlockedOpeningPages);

        setSave((prev) => {
          if (!prev) return prev;
          const nextCollected = prev.collectedWorldItems.includes(pickup.id)
            ? prev.collectedWorldItems
            : [...prev.collectedWorldItems, pickup.id];
          const basePos = moveTo
            ? { playerX: moveTo.x, playerY: moveTo.y, playerFacing: moveTo.dir }
            : {};

          if (target) {
            const nextPages = prev.unlockedOpeningPages.includes(target.page.id)
              ? prev.unlockedOpeningPages
              : [...prev.unlockedOpeningPages, target.page.id];
            return {
              ...prev,
              ...basePos,
              collectedWorldItems: nextCollected,
              unlockedOpeningPages: nextPages,
            };
          }

          return {
            ...prev,
            ...basePos,
            collectedWorldItems: nextCollected,
          };
        });

        if (target) {
          setDialogue({
            speaker: 'FOUND OPENING PAGE!',
            subtitle: `${target.book.name} · Page ${target.page.pageNumber}`,
            lines: [
              `You found a scattered Opening Page! Page ${target.page.pageNumber} ("${target.page.title}") has been filed into ${target.book.name}!`,
              'Open START → OPENINGS anytime to study the line and drill it on the board.',
            ],
            lineIndex: 0,
            itemIconId: 'opening_page',
            openOpeningBook: { bookId: target.book.id, pageId: target.page.id },
          });
        } else {
          setDialogue({
            speaker: 'FOUND OPENING PAGE',
            subtitle: 'Opening Library Complete!',
            lines: [
              `You picked up ${pickup.label}! You have already discovered all ${TOTAL_OPENING_PAGES} pages in your Opening Library!`,
            ],
            lineIndex: 0,
            itemIconId: 'opening_page',
          });
        }
        return;
      }

      setSave((prev) => {
        if (!prev) return prev;
        const nextCollected = prev.collectedWorldItems.includes(pickup.id)
          ? prev.collectedWorldItems
          : [...prev.collectedWorldItems, pickup.id];
        const existing = prev.inventory.find((i) => i.itemId === pickup.itemId);
        const nextInv = existing
          ? prev.inventory.map((i) =>
              i.itemId === pickup.itemId ? { ...i, quantity: i.quantity + pickup.quantity } : i
            )
          : [...prev.inventory, { itemId: pickup.itemId, quantity: pickup.quantity }];
        const basePos = moveTo
          ? { playerX: moveTo.x, playerY: moveTo.y, playerFacing: moveTo.dir }
          : {};
        return {
          ...prev,
          ...basePos,
          inventory: nextInv,
          collectedWorldItems: nextCollected,
        };
      });

      const isStudyBook =
        pickup.itemId === 'tactics_book' ||
        pickup.itemId === 'puzzle_book' ||
        pickup.itemId === 'endgame_book' ||
        pickup.itemId === 'chess_book';

      const bookStation: PuzzleDeskTab | undefined =
        pickup.itemId === 'tactics_book'
          ? 'school'
          : pickup.itemId === 'endgame_book'
            ? 'lab'
            : isStudyBook
              ? 'all'
              : undefined;

      setDialogue({
        speaker: isStudyBook ? 'FOUND CHESS BOOK!' : 'FOUND ITEM',
        subtitle: ITEMS[pickup.itemId].name,
        lines: [`You picked up ${pickup.label}!`, ITEMS[pickup.itemId].longDesc],
        lineIndex: 0,
        itemIconId: pickup.itemId,
        openPuzzleStation: bookStation,
      });
    },
    [save]
  );

  const attemptStep = useCallback(
    (dir: Direction) => {
      if (!save || isOverlayOpen) return;

      const dx = dir === 'left' ? -1 : dir === 'right' ? 1 : 0;
      const dy = dir === 'up' ? -1 : dir === 'down' ? 1 : 0;
      const nx = save.playerX + dx;
      const ny = save.playerY + dy;

      const map = GAME_MAPS[save.currentMap];
      if (ny < 0 || ny >= map.rows.length || nx < 0 || nx >= map.rows[0].length) {
        setSave((prev) => (prev ? { ...prev, playerFacing: dir } : prev));
        return;
      }

      const warp = map.warps.find((w) => w.x === nx && w.y === ny);
      if (warp) {
        sound.playDoor();
        setSave((prev) => {
          if (!prev) return prev;
          const discovered = prev.discoveredMaps.includes(warp.targetMap)
            ? prev.discoveredMaps
            : [...prev.discoveredMaps, warp.targetMap];
          return {
            ...prev,
            currentMap: warp.targetMap,
            playerX: warp.targetX,
            playerY: warp.targetY,
            playerFacing: warp.targetFacing,
            discoveredMaps: discovered,
          };
        });
        showToast(GAME_MAPS[warp.targetMap].name.toUpperCase());
        return;
      }

      const tile = map.rows[ny][nx];
      const npcBlocking = mapNpcs.some((n) => n.x === nx && n.y === ny);

      if (SOLID_TILES.has(tile) || npcBlocking) {
        setSave((prev) => (prev ? { ...prev, playerFacing: dir } : prev));
        return;
      }

      const pickup = WORLD_COLLECTIBLES.find(
        (c) =>
          c.mapId === save.currentMap &&
          c.x === nx &&
          c.y === ny &&
          !save.collectedWorldItems.includes(c.id)
      );

      if (pickup) {
        triggerCollectiblePickup(pickup, { x: nx, y: ny, dir });
        return;
      }

      sound.playStep();
      setSave((prev) =>
        prev
          ? {
              ...prev,
              playerX: nx,
              playerY: ny,
              playerFacing: dir,
            }
          : prev
      );
    },
    [save, isOverlayOpen, showToast, mapNpcs, triggerCollectiblePickup]
  );

  const interactAt = useCallback(
    (tx: number, ty: number) => {
      if (!save || isOverlayOpen) return;

      const npc = mapNpcs.find((n) => n.x === tx && n.y === ty);
      if (npc) {
        sound.playDialogueBlip();
        // Turn NPC to face the player naturally during conversation
        const dx = save.playerX - npc.x;
        const dy = save.playerY - npc.y;
        const faceTowardPlayer: Direction =
          Math.abs(dx) >= Math.abs(dy)
            ? dx > 0
              ? 'right'
              : 'left'
            : dy > 0
              ? 'down'
              : 'up';
        setNpcPositions((prev) => ({
          ...prev,
          [npc.id]: {
            x: npc.x,
            y: npc.y,
            facing: dx === 0 && dy === 0 ? oppositeDirection(save.playerFacing) : faceTowardPlayer,
          },
        }));

        const npcRating = save.npcRatings[npc.id] ?? npc.baseRating;
        const lines =
          timeOfDay === 'night' && npc.dialogue.nightGreeting
            ? npc.dialogue.nightGreeting
            : npc.dialogue.greeting;

        setDialogue({
          speaker: npc.name,
          subtitle: `${npc.title} · RTG ${npcRating}`,
          lines,
          lineIndex: 0,
          npc,
        });
        return;
      }

      const map = GAME_MAPS[save.currentMap];
      const obj = map.interactions.find((o) => o.x === tx && o.y === ty);
      if (obj) {
        sound.playDialogueBlip();
        if (obj.specialAction === 'practice_board') {
          setDialogue({
            speaker: obj.title,
            subtitle: 'Your Bedroom · Solo Practice',
            lines: obj.lines,
            lineIndex: 0,
            openPracticeBoard: true,
            itemIconId: 'pocket_chess_set',
          });
          return;
        }
        if (obj.specialAction === 'tactics_puzzles' || obj.specialAction === 'endgame_puzzles') {
          const station: PuzzleDeskTab = obj.specialAction === 'endgame_puzzles' ? 'lab' : 'school';
          setDialogue({
            speaker: obj.title,
            subtitle:
              station === 'lab'
                ? "Prof. Rook's Study Hall · Endgame Lab"
                : 'Pawn Valley · Tactics Training',
            lines: obj.lines,
            lineIndex: 0,
            openPuzzleStation: station,
            itemIconId: station === 'lab' ? 'endgame_book' : 'tactics_book',
          });
          return;
        }
        if (obj.specialAction === 'birthday_gift') {
          if (!save.birthdayGiftClaimed) {
            sound.playPickup();
            setSave((prev) => (prev ? { ...prev, birthdayGiftClaimed: true } : prev));
            addItemToInventory('pocket_chess_set', 1);
            addItemToInventory('blunder_juice', 1);
            setDialogue({
              speaker: '10TH BIRTHDAY GIFT',
              subtitle: 'From Mom & Dad',
              lines: [
                "You untied the ribbon and found Dad's Travel Chess Set plus a cold can of Blunder Juice!",
                'Mom & Dad also started your Opening Library (START → OPENINGS) with starter pages for The London System and The Italian Game!',
              ],
              lineIndex: 0,
              itemIconId: 'pocket_chess_set',
            });
            return;
          } else {
            setDialogue({
              speaker: 'BIRTHDAY TABLE',
              lines: ["The empty gift box rests on the rug. Dad's Travel Chess Set is tucked safely in your bag!"],
              lineIndex: 0,
            });
            return;
          }
        }

        const adVariant: BlunderAdVariant | undefined =
          obj.adVariant ??
          (obj.specialAction === 'tv_broadcast'
            ? 'tv'
            : obj.specialAction === 'blunder_juice_ad'
              ? 'billboard'
              : undefined);

        setDialogue({
          speaker: obj.title,
          lines: obj.lines,
          lineIndex: 0,
          adVariant,
        });
        return;
      }

      const col = WORLD_COLLECTIBLES.find(
        (c) =>
          c.mapId === save.currentMap &&
          c.x === tx &&
          c.y === ty &&
          !save.collectedWorldItems.includes(c.id)
      );
      if (col) {
        triggerCollectiblePickup(col);
      }
    },
    [save, isOverlayOpen, timeOfDay, addItemToInventory, mapNpcs, triggerCollectiblePickup]
  );

  const handleSelectStartMenuItem = useCallback(
    (actionId: StartMenuActionId) => {
      if (!save) return;
      if (actionId === 'exit') {
        sound.playDialogueBlip();
        setShowStartMenu(false);
        return;
      }
      if (actionId === 'save') {
        saveGameToLocal(save);
        sound.playPickup();
        setShowStartMenu(false);
        setDialogue({
          speaker: 'SAVE REPORT',
          subtitle: GAME_TITLE,
          lines: [
            `Saving a lot of data... Don't turn off the power!`,
            `${save.playerName} saved the game! (Rating ${save.rating} · Badges ${save.badges.length}/8)`,
          ],
          lineIndex: 0,
        });
        return;
      }
      if (actionId === 'openings') {
        sound.playDialogueBlip();
        setShowStartMenu(false);
        setOpeningLibraryFocus({ bookId: null, pageId: null });
        setShowOpeningLibrary(true);
        return;
      }
      sound.playDialogueBlip();
      setPhoneTab(actionId);
      setShowStartMenu(false);
      setShowPhone(true);
    },
    [save]
  );

  const handlePressA = useCallback(() => {
    if (!save || isBlockingModalOpen) return;

    // Select active option in classic Pokémon Start Menu
    if (showStartMenu) {
      const selected = START_MENU_ITEMS[startMenuIndex];
      if (selected) handleSelectStartMenuItem(selected.id);
      return;
    }

    // Advance or close dialogue
    if (dialogue) {
      if (dialogue.lineIndex < dialogue.lines.length - 1) {
        sound.playDialogueBlip();
        setDialogue({ ...dialogue, lineIndex: dialogue.lineIndex + 1 });
      } else if (dialogue.openPracticeBoard) {
        sound.playPickup();
        setDialogue(null);
        setShowPracticeBoard(true);
      } else if (dialogue.openPuzzleStation) {
        const station = dialogue.openPuzzleStation;
        sound.playPickup();
        setDialogue(null);
        setActivePuzzleStation(station);
      } else if (dialogue.openOpeningBook) {
        const targetBook = dialogue.openOpeningBook;
        sound.playPickup();
        setDialogue(null);
        setOpeningLibraryFocus({
          bookId: targetBook.bookId,
          pageId: targetBook.pageId ?? null,
        });
        setShowOpeningLibrary(true);
      } else if (dialogue.npc?.isChessPlayer && !dialogue.npc.isCoach && !dialogue.npc.isShopkeeper) {
        const target = dialogue.npc;
        sound.playPickup();
        setDialogue(null);
        setMatchStartInPieceTutorial(false);
        setActiveMatchNpc(target);
      } else if (!dialogue.npc?.isCoach && !dialogue.npc?.isShopkeeper) {
        sound.playDialogueBlip();
        setDialogue(null);
      }
      return;
    }

    // Interact with tile directly in front of player
    const dx = save.playerFacing === 'left' ? -1 : save.playerFacing === 'right' ? 1 : 0;
    const dy = save.playerFacing === 'up' ? -1 : save.playerFacing === 'down' ? 1 : 0;
    interactAt(save.playerX + dx, save.playerY + dy);
  }, [
    save,
    isBlockingModalOpen,
    showStartMenu,
    startMenuIndex,
    handleSelectStartMenuItem,
    dialogue,
    interactAt,
  ]);

  const handlePressB = useCallback(() => {
    if (showStartMenu) {
      sound.playDialogueBlip();
      setShowStartMenu(false);
      return;
    }
    if (dialogue) {
      sound.playDialogueBlip();
      setDialogue(null);
      return;
    }
    if (activePuzzleStation) {
      sound.playDialogueBlip();
      setActivePuzzleStation(null);
      return;
    }
    if (showOpeningLibrary) {
      sound.playDialogueBlip();
      setShowOpeningLibrary(false);
      return;
    }
    if (showPracticeBoard) {
      sound.playDialogueBlip();
      setShowPracticeBoard(false);
      return;
    }
    if (showPhone) {
      sound.playDialogueBlip();
      setShowPhone(false);
      return;
    }
    if (showShop) {
      sound.playDialogueBlip();
      setShowShop(false);
      return;
    }
    if (showReview) {
      sound.playDialogueBlip();
      setShowReview(false);
    }
  }, [
    showStartMenu,
    dialogue,
    activePuzzleStation,
    showOpeningLibrary,
    showPracticeBoard,
    showPhone,
    showShop,
    showReview,
  ]);

  const handlePressStart = useCallback(() => {
    if (activeMatchNpc || showShop || showReview || showPracticeBoard || activePuzzleStation || dialogue) return;
    if (showOpeningLibrary) {
      sound.playDialogueBlip();
      setShowOpeningLibrary(false);
      return;
    }
    if (showPhone) {
      sound.playDialogueBlip();
      setShowPhone(false);
      return;
    }
    sound.playDialogueBlip();
    setShowStartMenu((v) => !v);
  }, [
    activeMatchNpc,
    showShop,
    showReview,
    showPracticeBoard,
    activePuzzleStation,
    dialogue,
    showOpeningLibrary,
    showPhone,
  ]);

  const handlePressSelect = useCallback(() => {
    if (
      activeMatchNpc ||
      showShop ||
      showReview ||
      showPracticeBoard ||
      activePuzzleStation ||
      showOpeningLibrary ||
      dialogue
    ) {
      return;
    }
    sound.playDialogueBlip();
    if (showPhone && phoneTab === 'map') {
      setShowPhone(false);
      return;
    }
    setShowStartMenu(false);
    setPhoneTab('map');
    setShowPhone(true);
  }, [
    activeMatchNpc,
    showShop,
    showReview,
    showPracticeBoard,
    activePuzzleStation,
    showOpeningLibrary,
    dialogue,
    showPhone,
    phoneTab,
  ]);

  // Tactile D-Pad press/hold handler (also navigates Start Menu when open)
  const startDpadHold = useCallback(
    (dir: Direction) => {
      setActiveDpadVisual(dir);
      if (showStartMenu) {
        if (dir === 'up') {
          sound.playDialogueBlip();
          setStartMenuIndex((i) => (i - 1 + START_MENU_ITEMS.length) % START_MENU_ITEMS.length);
        } else if (dir === 'down') {
          sound.playDialogueBlip();
          setStartMenuIndex((i) => (i + 1) % START_MENU_ITEMS.length);
        }
        return;
      }
      if (isOverlayOpen) return;

      heldDpadDirRef.current = dir;
      // Fire an immediate first step so quick taps and continuous holds both feel super responsive
      lastMoveTimeRef.current = performance.now();
      attemptStep(dir);
    },
    [showStartMenu, isOverlayOpen, attemptStep]
  );

  const stopDpadHold = useCallback((dir?: Direction) => {
    if (!dir || heldDpadDirRef.current === dir) {
      heldDpadDirRef.current = null;
      setActiveDpadVisual(null);
    }
  }, []);

  // Prevent iOS/Android long-press text highlight, callout menus, and pinch-zoom gestures during gameplay
  useEffect(() => {
    const preventSelect = (e: Event) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      e.preventDefault();
    };
    const preventGesture = (e: Event) => {
      e.preventDefault();
    };
    const releaseAllHolds = () => {
      heldDpadDirRef.current = null;
      heldBRef.current = false;
      setActiveDpadVisual(null);
      setActiveBVisual(false);
      setActiveAVisual(false);
    };

    const preventGamepadTouchLoupe = (e: TouchEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('.gb-dpad-btn, .gb-ab-btn')) {
        e.preventDefault();
      }
    };

    document.addEventListener('selectstart', preventSelect);
    document.addEventListener('touchstart', preventGamepadTouchLoupe, { passive: false });
    document.addEventListener('gesturestart', preventGesture, { passive: false });
    document.addEventListener('gesturechange', preventGesture, { passive: false });
    window.addEventListener('blur', releaseAllHolds);
    return () => {
      document.removeEventListener('selectstart', preventSelect);
      document.removeEventListener('touchstart', preventGamepadTouchLoupe);
      document.removeEventListener('gesturestart', preventGesture);
      document.removeEventListener('gesturechange', preventGesture);
      window.removeEventListener('blur', releaseAllHolds);
    };
  }, []);

  // Keyboard bindings mapped cleanly to Game Boy controls
  useEffect(() => {
    if (screen !== 'playing') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const key = e.key.toLowerCase();

      if (key === 'shift') {
        heldBRef.current = true;
        setActiveBVisual(true);
        return;
      }

      if (key === 'escape' || key === 'x' || key === 'backspace') {
        if (!activeMatchNpc) {
          e.preventDefault();
          handlePressB();
        }
        return;
      }

      // START button shortcuts: Enter (outside dialogue), M, P
      if (key === 'm' || key === 'p' || (key === 'enter' && !dialogue && !showStartMenu)) {
        if (!activeMatchNpc && !showShop && !showReview && !showPracticeBoard && !activePuzzleStation) {
          e.preventDefault();
          handlePressStart();
        }
        return;
      }

      // SELECT button shortcut: Tab
      if (key === 'tab') {
        if (!activeMatchNpc && !showShop && !showReview && !showPracticeBoard && !activePuzzleStation && !dialogue) {
          e.preventDefault();
          handlePressSelect();
        }
        return;
      }

      // A button shortcuts: Space, Z, E, or Enter when inside Dialogue or Start Menu
      if (key === ' ' || key === 'z' || key === 'e' || (key === 'enter' && (dialogue || showStartMenu))) {
        if (!isBlockingModalOpen) {
          e.preventDefault();
          setActiveAVisual(true);
          handlePressA();
        }
        return;
      }

      // Directional keys
      const keyToDir: Record<string, Direction> = {
        arrowup: 'up',
        w: 'up',
        arrowdown: 'down',
        s: 'down',
        arrowleft: 'left',
        a: 'left',
        arrowright: 'right',
        d: 'right',
      };
      const dir = keyToDir[key];
      if (dir) {
        e.preventDefault();
        if (showStartMenu) {
          if (dir === 'up') {
            sound.playDialogueBlip();
            setStartMenuIndex((i) => (i - 1 + START_MENU_ITEMS.length) % START_MENU_ITEMS.length);
          } else if (dir === 'down') {
            sound.playDialogueBlip();
            setStartMenuIndex((i) => (i + 1) % START_MENU_ITEMS.length);
          }
          return;
        }
        const wasEmpty = pressedKeysRef.current.size === 0;
        pressedKeysRef.current.add(key);
        setActiveDpadVisual(dir);
        if (wasEmpty && !isOverlayOpen) {
          lastMoveTimeRef.current = performance.now();
          attemptStep(dir);
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key === 'shift') {
        heldBRef.current = false;
        setActiveBVisual(false);
      }
      if (key === ' ' || key === 'z' || key === 'e' || key === 'enter') {
        setActiveAVisual(false);
      }
      pressedKeysRef.current.delete(key);
      if (pressedKeysRef.current.size === 0 && !heldDpadDirRef.current) {
        setActiveDpadVisual(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [
    screen,
    activeMatchNpc,
    showShop,
    showReview,
    showPracticeBoard,
    dialogue,
    showStartMenu,
    isBlockingModalOpen,
    isOverlayOpen,
    handlePressA,
    handlePressB,
    handlePressStart,
    handlePressSelect,
    attemptStep,
  ]);

  // Continuous hold-to-walk loop (supports keyboard hold, D-Pad hold, and canvas hold + B Running Shoes)
  useEffect(() => {
    if (screen !== 'playing') return;
    let rafId = 0;

    const loop = (ts: number) => {
      const keys = pressedKeysRef.current;
      let keyDir: Direction | null = null;
      if (keys.has('arrowup') || keys.has('w')) keyDir = 'up';
      else if (keys.has('arrowdown') || keys.has('s')) keyDir = 'down';
      else if (keys.has('arrowleft') || keys.has('a')) keyDir = 'left';
      else if (keys.has('arrowright') || keys.has('d')) keyDir = 'right';

      const dir = heldDpadDirRef.current ?? canvasHoldDirRef.current ?? keyDir;
      const stepMs = heldBRef.current ? 92 : 148;

      if (dir && !isOverlayOpen) {
        setIsMoving(true);
        if (ts - lastMoveTimeRef.current >= stepMs) {
          lastMoveTimeRef.current = ts;
          attemptStep(dir);
        }
      } else {
        setIsMoving(false);
      }
      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [screen, isOverlayOpen, attemptStep]);

  const handleTileTap = useCallback(
    (tx: number, ty: number) => {
      if (!save || isOverlayOpen) return;
      const dx = tx - save.playerX;
      const dy = ty - save.playerY;
      const manhattan = Math.abs(dx) + Math.abs(dy);

      if (manhattan === 1) {
        const faceDir: Direction =
          dx === 1 ? 'right' : dx === -1 ? 'left' : dy === 1 ? 'down' : 'up';
        setSave((prev) => (prev ? { ...prev, playerFacing: faceDir } : prev));
        const hasNpc = mapNpcs.some((n) => n.x === tx && n.y === ty);
        const hasObj = GAME_MAPS[save.currentMap].interactions.some((o) => o.x === tx && o.y === ty);
        if (hasNpc || hasObj) {
          interactAt(tx, ty);
          return;
        }
        attemptStep(faceDir);
        return;
      }

      if (Math.abs(dx) >= Math.abs(dy)) {
        attemptStep(dx > 0 ? 'right' : 'left');
      } else {
        attemptStep(dy > 0 ? 'down' : 'up');
      }
    },
    [save, isOverlayOpen, interactAt, attemptStep, mapNpcs]
  );

  const handleCanvasHoldDir = useCallback(
    (dir: Direction | null) => {
      if (isOverlayOpen && dir !== null) return;
      canvasHoldDirRef.current = dir;
      setActiveDpadVisual(dir);
    },
    [isOverlayOpen]
  );

  const handleMatchFinished = (outcome: {
    result: 'win' | 'loss' | 'draw';
    ratingDelta: number;
    moneyDelta: number;
    badgeEarned?: number;
    record: CompletedGameRecord;
  }) => {
    const npc = activeMatchNpc;
    setActiveMatchNpc(null);
    if (!npc || !save) return;

    // Check if beating this opponent teaches a brand-new Opening Page!
    const rewardPageId =
      outcome.result === 'win' ? NPC_FIRST_WIN_OPENING_PAGE[npc.id] : undefined;
    const learnedReward =
      rewardPageId && !save.unlockedOpeningPages.includes(rewardPageId)
        ? findOpeningPageById(rewardPageId)
        : null;

    setSave((prev) => {
      if (!prev) return prev;
      const nextRating = Math.max(100, prev.rating + outcome.ratingDelta);
      const nextMoney = Math.max(0, prev.money + outcome.moneyDelta);
      const nextBadges =
        outcome.badgeEarned && !prev.badges.includes(outcome.badgeEarned)
          ? [...prev.badges, outcome.badgeEarned]
          : prev.badges;
      const nextDefeated =
        outcome.result === 'win' && !prev.defeatedNpcs.includes(npc.id)
          ? [...prev.defeatedNpcs, npc.id]
          : prev.defeatedNpcs;
      const nextUnlockedPages =
        learnedReward && !prev.unlockedOpeningPages.includes(learnedReward.page.id)
          ? [...prev.unlockedOpeningPages, learnedReward.page.id]
          : prev.unlockedOpeningPages;

      const oppCur = prev.npcRatings[npc.id] ?? npc.baseRating;
      const oppDelta =
        outcome.result === 'win'
          ? -Math.max(2, Math.round(Math.abs(outcome.ratingDelta) * 0.6))
          : outcome.result === 'loss'
            ? Math.max(4, Math.round(Math.abs(outcome.ratingDelta) * 0.7))
            : 0;
      const oppRec = prev.npcRecords[npc.id] ?? { wins: 3, losses: 3 };

      return {
        ...prev,
        rating: nextRating,
        money: nextMoney,
        wins: prev.wins + (outcome.result === 'win' ? 1 : 0),
        losses: prev.losses + (outcome.result === 'loss' ? 1 : 0),
        draws: prev.draws + (outcome.result === 'draw' ? 1 : 0),
        badges: nextBadges,
        defeatedNpcs: nextDefeated,
        unlockedOpeningPages: nextUnlockedPages,
        tutorialCompleted: prev.tutorialCompleted || Boolean(npc.isTutorial),
        jonMetOnRoute: prev.jonMetOnRoute || npc.id === 'jon_rival',
        npcRatings: {
          ...prev.npcRatings,
          [npc.id]: Math.max(100, oppCur + oppDelta),
        },
        npcRecords: {
          ...prev.npcRecords,
          [npc.id]: {
            wins: oppRec.wins + (outcome.result === 'loss' ? 1 : 0),
            losses: oppRec.losses + (outcome.result === 'win' ? 1 : 0),
          },
        },
        recentGames: [outcome.record, ...prev.recentGames].slice(0, 15),
      };
    });

    const baseReactionLines =
      outcome.result === 'win'
        ? npc.dialogue.afterWin ?? ['Great game! You outplayed me cleanly.']
        : npc.dialogue.afterLoss ?? ['Good match! Come back anytime for a rematch.'];

    const reactionLines = learnedReward
      ? [
          ...baseReactionLines,
          `[NEW OPENING PAGE!] Watching ${npc.name} play added Page ${learnedReward.page.pageNumber} ("${learnedReward.page.title}") to ${learnedReward.book.name} in your Opening Library!`,
        ]
      : baseReactionLines;

    setDialogue({
      speaker: npc.name,
      subtitle:
        outcome.result === 'win'
          ? `VICTORY · +${outcome.ratingDelta} RTG`
          : outcome.result === 'loss'
            ? `DEFEAT · ${outcome.ratingDelta} RTG`
            : 'DRAW',
      lines: reactionLines,
      lineIndex: 0,
      itemIconId: learnedReward ? 'opening_page' : undefined,
      openOpeningBook: learnedReward
        ? { bookId: learnedReward.book.id, pageId: learnedReward.page.id }
        : undefined,
    });
  };

  const handleMasterOpeningPage = useCallback(
    (pageId: string) => {
      setSave((prev) => {
        if (!prev || prev.masteredOpeningPages.includes(pageId)) return prev;
        return {
          ...prev,
          masteredOpeningPages: [...prev.masteredOpeningPages, pageId],
        };
      });
      showToast('★ OPENING PAGE MASTERED!');
    },
    [showToast]
  );

  const handleSolvePuzzle = useCallback(
    (puzzle: ChessPuzzle) => {
      if (!save || save.solvedPuzzles.includes(puzzle.id)) return;
      setSave((prev) => {
        if (!prev || prev.solvedPuzzles.includes(puzzle.id)) return prev;
        return {
          ...prev,
          solvedPuzzles: [...prev.solvedPuzzles, puzzle.id],
          money: prev.money + puzzle.rewardMoney,
          rating: prev.rating + 2,
        };
      });
      showToast(`★ PUZZLE SOLVED! +$${puzzle.rewardMoney} · +2 RTG`);
    },
    [save, showToast]
  );

  const handleDailyCoaching = () => {
    if (!save) return;
    const today = new Date().toISOString().slice(0, 10);
    if (save.coachedDatesByTown['pawn_valley'] === today) {
      setDialogue({
        speaker: 'Coach Arthur',
        subtitle: 'Daily Coaching Limit',
        lines: [
          'We already did your Pawn Valley Rating coaching lesson today! Your mind needs time to absorb tactics.',
          'My Post-Game Reviews are unlimited every day—bring any completed game whenever you want to analyze!',
        ],
        lineIndex: 0,
      });
      return;
    }

    if (save.money < COACHING_COST) {
      setDialogue({
        speaker: 'Coach Arthur',
        lines: [
          `Daily tactical coaching costs $${COACHING_COST}. Win a few matches or sell found collectibles first!`,
        ],
        lineIndex: 0,
      });
      return;
    }

    sound.playPickup();
    setSave((prev) =>
      prev
        ? {
            ...prev,
            money: prev.money - COACHING_COST,
            rating: prev.rating + COACHING_RATING_GAIN,
            coachedDatesByTown: { ...prev.coachedDatesByTown, pawn_valley: today },
          }
        : prev
    );
    setDialogue({
      speaker: 'Coach Arthur',
      subtitle: `COACHING COMPLETE · +${COACHING_RATING_GAIN} RTG`,
      lines: [
        'Splendid session! Before every move, check: Checks, Captures, and Threats.',
        `Your Rating rose by +${COACHING_RATING_GAIN}! Return tomorrow for another Pawn Valley lesson.`,
      ],
      lineIndex: 0,
    });
  };

  const handlePayForReview = (gameId: string) => {
    sound.playPickup();
    setSave((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        money: Math.max(0, prev.money - REVIEW_COST),
        recentGames: prev.recentGames.map((g) => (g.id === gameId ? { ...g, reviewed: true } : g)),
      };
    });
  };

  const handleBuyItem = (itemId: ItemId) => {
    if (!save) return;
    const def = ITEMS[itemId];
    if (save.money < def.buyPrice) return;
    sound.playPickup();
    setSave((prev) => (prev ? { ...prev, money: prev.money - def.buyPrice } : prev));
    addItemToInventory(itemId, 1);
    showToast(`BOUGHT ${def.name.toUpperCase()}`);
  };

  const handleSellItem = (itemId: ItemId) => {
    if (!save) return;
    const def = ITEMS[itemId];
    if (def.sellPrice <= 0) return;
    sound.playPickup();
    consumeItemFromInventory(itemId, 1);
    setSave((prev) => (prev ? { ...prev, money: prev.money + def.sellPrice } : prev));
    showToast(`SOLD ${def.name.toUpperCase()} +$${def.sellPrice}`);
  };

  const handleStartNewGame = (config: {
    playerName: string;
    gender: Gender;
    difficulty: DifficultyBandId;
    workingTitle: string;
  }) => {
    const fresh = createNewSaveState({ ...config, workingTitle: GAME_TITLE });
    setSave(fresh);
    setPreviousNpcRatings({ ...fresh.npcRatings });
    setShowStartMenu(false);
    setShowPhone(false);
    setScreen('playing');
    setDialogue({
      speaker: 'Mom',
      subtitle: 'Calling from downstairs',
      lines: [
        `Happy 10th birthday, ${fresh.playerName}! Come on downstairs whenever you're ready!`,
        'Dad and I have a birthday surprise waiting for you in the living room.',
      ],
      lineIndex: 0,
    });
  };

  const handleContinue = () => {
    if (!save) return;
    setPreviousNpcRatings({ ...save.npcRatings });
    setShowStartMenu(false);
    setScreen('playing');
  };

  if (screen === 'title' || !save) {
    return (
      <TitleScreen
        existingSave={save}
        onContinue={handleContinue}
        onStartNewGame={handleStartNewGame}
      />
    );
  }

  const isAtLastDialogueLine = dialogue ? dialogue.lineIndex >= dialogue.lines.length - 1 : false;

  return (
    <div
      onContextMenu={(e) => e.preventDefault()}
      className="h-dvh w-screen bg-[#10151f] overflow-hidden flex items-center justify-center pt-[max(0.25rem,env(safe-area-inset-top))] pb-[max(0.25rem,env(safe-area-inset-bottom))] pl-[max(0.25rem,env(safe-area-inset-left))] pr-[max(0.25rem,env(safe-area-inset-right))] sm:p-2.5 select-none"
    >
      {/* Handheld Shell: Full-height 9:16 on Portrait Phones · Sleek Wide Rectangle on Landscape/Tablets/Desktop */}
      <div className="w-full h-full sm:w-full sm:max-w-[min(1160px,calc((100dvh-20px)*2.05))] sm:h-[min(calc(100dvh-20px),55vw,620px)] gb-shell rounded-2xl p-1.5 sm:p-2.5 flex flex-col sm:grid sm:grid-cols-[124px_1fr_124px] md:grid-cols-[148px_1fr_148px] lg:grid-cols-[164px_1fr_164px] gap-1.5 sm:gap-2.5 items-stretch overflow-hidden">
        {/* LEFT GRIP (Landscape/Tablet/Desktop): SELECT up top away from thumb + Large Cross D-Pad below */}
        <div className="hidden sm:flex flex-col items-center justify-between py-2 md:py-3 px-1 touch-none">
          <div className="flex flex-col items-center gap-0.5">
            <button
              type="button"
              onClick={handlePressSelect}
              className="gb-meta-btn w-14 h-[16px] md:w-16 md:h-[18px] rounded-full cursor-pointer"
              aria-label="Select - Town Map"
            />
            <span className="font-display text-[8px] md:text-[9px] tracking-wider text-[#c2d1eb]">
              SELECT · MAP
            </span>
          </div>

          <div
            className="my-auto grid grid-cols-3 grid-rows-3 w-[108px] h-[108px] md:w-[128px] md:h-[128px] lg:w-[140px] lg:h-[140px] touch-none"
            role="group"
            aria-label="Directional Pad"
          >
            <div />
            <button
              type="button"
              data-active={activeDpadVisual === 'up'}
              onPointerDown={(e) => {
                e.preventDefault();
                startDpadHold('up');
              }}
              onPointerUp={() => stopDpadHold('up')}
              onPointerLeave={() => stopDpadHold('up')}
              onPointerCancel={() => stopDpadHold('up')}
              className="gb-dpad-btn rounded-t-lg flex items-center justify-center cursor-pointer touch-none"
              aria-label="Walk Up"
            >
              <svg viewBox="0 0 12 12" className="w-3.5 h-3.5 md:w-4 md:h-4 fill-current pointer-events-none" aria-hidden="true">
                <polygon points="6,2 11,10 1,10" />
              </svg>
            </button>
            <div />

            <button
              type="button"
              data-active={activeDpadVisual === 'left'}
              onPointerDown={(e) => {
                e.preventDefault();
                startDpadHold('left');
              }}
              onPointerUp={() => stopDpadHold('left')}
              onPointerLeave={() => stopDpadHold('left')}
              onPointerCancel={() => stopDpadHold('left')}
              className="gb-dpad-btn rounded-l-lg flex items-center justify-center cursor-pointer touch-none"
              aria-label="Walk Left"
            >
              <svg viewBox="0 0 12 12" className="w-3.5 h-3.5 md:w-4 md:h-4 fill-current pointer-events-none" aria-hidden="true">
                <polygon points="2,6 10,1 10,11" />
              </svg>
            </button>
            <div className="bg-[#1f232c] border-y-2 border-[#101318] flex items-center justify-center pointer-events-none">
              <div className="w-4 h-4 md:w-5 md:h-5 rounded-full bg-[#15181f] border border-[#2c3342]" />
            </div>
            <button
              type="button"
              data-active={activeDpadVisual === 'right'}
              onPointerDown={(e) => {
                e.preventDefault();
                startDpadHold('right');
              }}
              onPointerUp={() => stopDpadHold('right')}
              onPointerLeave={() => stopDpadHold('right')}
              onPointerCancel={() => stopDpadHold('right')}
              className="gb-dpad-btn rounded-r-lg flex items-center justify-center cursor-pointer touch-none"
              aria-label="Walk Right"
            >
              <svg viewBox="0 0 12 12" className="w-3.5 h-3.5 md:w-4 md:h-4 fill-current pointer-events-none" aria-hidden="true">
                <polygon points="10,6 2,1 2,11" />
              </svg>
            </button>

            <div />
            <button
              type="button"
              data-active={activeDpadVisual === 'down'}
              onPointerDown={(e) => {
                e.preventDefault();
                startDpadHold('down');
              }}
              onPointerUp={() => stopDpadHold('down')}
              onPointerLeave={() => stopDpadHold('down')}
              onPointerCancel={() => stopDpadHold('down')}
              className="gb-dpad-btn rounded-b-lg flex items-center justify-center cursor-pointer touch-none"
              aria-label="Walk Down"
            >
              <svg viewBox="0 0 12 12" className="w-3.5 h-3.5 md:w-4 md:h-4 fill-current pointer-events-none" aria-hidden="true">
                <polygon points="6,10 11,2 1,2" />
              </svg>
            </button>
            <div />
          </div>

          <div className="h-2 shrink-0" aria-hidden="true" />
        </div>

        {/* CENTER: Razor-Slim Screen Bezel (Maximizes Visible World) */}
        <div className="gb-bezel rounded-xl p-1 sm:p-1.5 flex-1 min-w-0 min-h-0 flex flex-col">
          {/* Micro Top Strip: Power LED · Emblem · Key Hint · Sound Toggle */}
          <div className="flex items-center justify-between gap-2 pb-1 px-1 shrink-0">
            <div className="flex items-center gap-1.5 shrink-0">
              <span
                className="w-2 h-2 rounded-full bg-[#38e06c] border border-[#0c2916] shadow-[0_0_5px_#38e06c]"
                aria-hidden="true"
              />
              <span className="font-display text-[9px] tracking-[0.2em] text-[#cdd6e6]">
                {GAME_TITLE.toUpperCase()}
              </span>
            </div>

            <div className="hidden lg:block text-[10px] text-[#8ea2c4] truncate">
              WASD: Walk · Shift: Run · Z/Space: A · X/Esc: B · Enter: Menu
            </div>

            <button
              type="button"
              onClick={() => {
                sound.muted = !muted;
                setMuted(!muted);
              }}
              className="gb-meta-btn px-1.5 py-0.5 rounded text-[8px] font-display cursor-pointer shrink-0"
              aria-label={muted ? 'Unmute sound' : 'Mute sound'}
            >
              {muted ? 'SFX OFF' : 'SFX ON'}
            </button>
          </div>

          {/* Crisp Full-Height Pixel Viewport */}
          <div className="relative flex-1 min-h-0 w-full bg-[#141d17] border-[3px] border-[#0c0f15] overflow-hidden">
            <OverworldCanvas
              mapId={save.currentMap}
              playerX={save.playerX}
              playerY={save.playerY}
              playerFacing={save.playerFacing}
              playerGender={save.gender}
              isMoving={isMoving}
              npcs={mapNpcs}
              collectibles={mapCollectibles}
              timeOfDay={timeOfDay}
              weather={weather}
              defeatedNpcs={save.defeatedNpcs}
              onTileTap={handleTileTap}
              onHoldDirectionChange={handleCanvasHoldDir}
            />

            {/* Top-Left Sleek Single-Line Town Signboard (Zero Collision on 9:16 Portrait) */}
            <div className="pointer-events-none absolute top-1.5 left-1.5 z-20 gba-sign px-1.5 sm:px-2 py-0.5 flex items-center gap-1 max-w-[56%]">
              <span className="font-display text-[9px] sm:text-[10px] font-bold leading-none text-[#1f293a] truncate">
                {currentMap.name.toUpperCase()}
              </span>
              <span className="hidden sm:inline font-mono-nums text-xs leading-none text-[#475569] whitespace-nowrap">
                · {formatClock(now)} · {TIME_LABELS[timeOfDay].toUpperCase()}
                {!currentMap.isInterior ? ` · ${WEATHER_LABELS[weather].toUpperCase()}` : ''}
              </span>
            </div>

            {/* Top-Right Compact Status Bar (Rating, Money, Badges) */}
            <div className="pointer-events-none absolute top-1.5 right-1.5 z-20 gba-sign px-1.5 sm:px-2 py-0.5 flex items-center gap-1 sm:gap-1.5 font-mono-nums text-xs sm:text-sm leading-none">
              <span>
                <span className="text-[#586578] mr-0.5">R</span>
                <span className="text-[#9e4c0e] font-bold">{save.rating}</span>
              </span>
              <span className="text-[#b5b09c]">|</span>
              <span className="text-[#1f7036] font-bold">${save.money}</span>
              <span className="hidden md:inline text-[#b5b09c]">|</span>
              <span className="hidden md:inline">
                <span className="text-[#586578] mr-0.5">BDG</span>
                <span className="text-[#1f293a] font-bold">{save.badges.length}/8</span>
              </span>
            </div>

            {/* Location / Shop Toast Banner */}
            {toastMsg && (
              <div className="pointer-events-none absolute top-9 left-1/2 -translate-x-1/2 z-30 gba-window px-2.5 py-0.5 font-display text-[10px] tracking-wide whitespace-nowrap">
                {toastMsg}
              </div>
            )}

            {/* Compact Right-Side START Menu */}
            {showStartMenu && (
              <nav
                aria-label="Start Menu"
                className="absolute top-1.5 right-1.5 z-30 w-44 gba-window p-1.5 space-y-0.5"
              >
                <div className="border-b-2 border-[#b9cbe0] pb-0.5 mb-0.5 flex items-center justify-between">
                  <span className="font-display text-[9px] text-[#3c5678] tracking-wider">
                    MENU
                  </span>
                  <span className="font-mono-nums text-xs leading-none text-[#475569]">
                    {save.playerName}
                  </span>
                </div>

                {START_MENU_ITEMS.map((item, idx) => {
                  const selected = idx === startMenuIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setStartMenuIndex(idx)}
                      onClick={() => handleSelectStartMenuItem(item.id)}
                      className={`w-full px-1.5 py-1 text-left font-display text-[10px] flex items-center justify-between cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[#dce9f7] text-[#1c2e4a] font-bold'
                          : 'text-[#2c384b] hover:bg-[#edf3fa]'
                      }`}
                    >
                      <span className="flex items-center gap-1">
                        <span
                          className={`text-[#d63638] text-[10px] leading-none ${
                            selected ? 'opacity-100' : 'opacity-0'
                          }`}
                        >
                          ▶
                        </span>
                        <span>{item.label}</span>
                      </span>
                      {item.id === 'openings' && (
                        <span className="font-mono-nums text-xs text-[#2a4d7d]">
                          {save.unlockedOpeningPages.length}/{TOTAL_OPENING_PAGES}
                        </span>
                      )}
                    </button>
                  );
                })}

                <div className="pt-0.5 border-t border-[#b9cbe0] flex items-center justify-between text-[8px] font-display text-[#5c708a]">
                  <span>A: OK</span>
                  <span>B: BACK</span>
                </div>
              </nav>
            )}

            {/* Handcrafted Chessoto Blunder Juice Ad Poster / Commercial Overlay */}
            {dialogue?.adVariant && (
              <div className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 z-30 w-[210px] sm:w-[270px]">
                <BlunderJuiceAdArt variant={dialogue.adVariant} />
              </div>
            )}

            {/* Ultra-Compact Dialogue Window Inside Screen */}
            {dialogue && (
              <div className="absolute bottom-1.5 inset-x-1.5 sm:inset-x-2 z-30">
                <div className="inline-block bg-[#2b3f5e] text-[#fff8e6] border-2 border-[#182336] px-2 py-0.5 -mb-1 ml-2 relative z-10 shadow-[2px_2px_0_rgba(0,0,0,0.35)]">
                  <span className="font-display text-[10px] text-[#ffe082]">
                    {dialogue.speaker.toUpperCase()}
                  </span>
                  {dialogue.subtitle && (
                    <span className="text-[10px] text-[#d5e3f5] ml-1.5">· {dialogue.subtitle}</span>
                  )}
                </div>

                <div className="gba-window p-2 sm:p-2.5 space-y-1">
                  <div className="flex items-start gap-2">
                    {dialogue.itemIconId && (
                      <div className="w-9 h-9 shrink-0 border-2 border-[#2b3548] bg-[#f8f3e3] p-0.5 flex items-center justify-center">
                        <ChessotoItemArt itemId={dialogue.itemIconId} className="w-full h-full" />
                      </div>
                    )}
                    <p className="text-xs sm:text-sm text-[#1e2636] leading-snug min-h-[1.8rem] flex-1">
                      {dialogue.lines[dialogue.lineIndex]}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-[#cbd8e8]">
                    <span className="font-mono-nums text-xs text-[#586b85]">
                      {dialogue.lineIndex + 1}/{dialogue.lines.length}
                    </span>

                    <div className="flex flex-wrap items-center gap-1">
                      {!isAtLastDialogueLine ? (
                        <button
                          type="button"
                          onClick={() => {
                            sound.playDialogueBlip();
                            setDialogue({ ...dialogue, lineIndex: dialogue.lineIndex + 1 });
                          }}
                          className="rpg-btn-primary px-2.5 py-0.5 font-display text-[10px] cursor-pointer flex items-center gap-1 whitespace-nowrap"
                        >
                          <span>NEXT</span>
                          <span className="text-[#c92a2a] rpg-cursor-bounce inline-block">▼</span>
                        </button>
                      ) : (
                        <>
                          {dialogue.openPracticeBoard && (
                            <button
                              type="button"
                              onClick={() => {
                                sound.playPickup();
                                setDialogue(null);
                                setShowPracticeBoard(true);
                              }}
                              className="rpg-btn-green px-2 py-0.5 font-display text-[10px] cursor-pointer whitespace-nowrap"
                            >
                              ▶ SIT &amp; PRACTICE
                            </button>
                          )}

                          {dialogue.openPuzzleStation && (
                            <button
                              type="button"
                              onClick={() => {
                                const station = dialogue.openPuzzleStation!;
                                sound.playPickup();
                                setDialogue(null);
                                setActivePuzzleStation(station);
                              }}
                              className="rpg-btn-green px-2 py-0.5 font-display text-[10px] cursor-pointer whitespace-nowrap"
                            >
                              ▶ SOLVE PUZZLES
                            </button>
                          )}

                          {dialogue.openOpeningBook && (
                            <button
                              type="button"
                              onClick={() => {
                                const targetBook = dialogue.openOpeningBook!;
                                sound.playPickup();
                                setDialogue(null);
                                setOpeningLibraryFocus({
                                  bookId: targetBook.bookId,
                                  pageId: targetBook.pageId ?? null,
                                });
                                setShowOpeningLibrary(true);
                              }}
                              className="rpg-btn-green px-2 py-0.5 font-display text-[10px] cursor-pointer whitespace-nowrap"
                            >
                              ▶ STUDY IN LIBRARY
                            </button>
                          )}

                          {dialogue.npc?.isTutorial && (
                            <button
                              type="button"
                              onClick={() => {
                                const target = dialogue.npc!;
                                sound.playPickup();
                                setDialogue(null);
                                setMatchStartInPieceTutorial(true);
                                setActiveMatchNpc(target);
                              }}
                              className="rpg-btn-primary px-2 py-0.5 font-display text-[10px] cursor-pointer whitespace-nowrap"
                            >
                              ▶ LEARN PIECES
                            </button>
                          )}

                          {dialogue.npc?.isChessPlayer && (
                            <button
                              type="button"
                              onClick={() => {
                                const target = dialogue.npc!;
                                sound.playPickup();
                                setDialogue(null);
                                setMatchStartInPieceTutorial(false);
                                setActiveMatchNpc(target);
                              }}
                              className="rpg-btn-green px-2 py-0.5 font-display text-[10px] cursor-pointer whitespace-nowrap"
                            >
                              ▶{' '}
                              {dialogue.npc.isTutorial
                                ? 'PLAY GAME'
                                : dialogue.npc.isChampion
                                  ? 'BADGE #1 MATCH'
                                  : 'PLAY CHESS'}
                            </button>
                          )}

                          {dialogue.npc?.isCoach && (
                            <>
                              <button
                                type="button"
                                onClick={handleDailyCoaching}
                                className="rpg-btn-primary px-2 py-0.5 font-display text-[10px] cursor-pointer whitespace-nowrap"
                              >
                                ▶ COACHING (${COACHING_COST})
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setDialogue(null);
                                  setShowReview(true);
                                }}
                                className="rpg-btn-primary px-2 py-0.5 font-display text-[10px] cursor-pointer whitespace-nowrap"
                              >
                                ▶ REVIEW (${REVIEW_COST})
                              </button>
                            </>
                          )}

                          {dialogue.npc?.isShopkeeper && (
                            <button
                              type="button"
                              onClick={() => {
                                setDialogue(null);
                                setShowShop(true);
                              }}
                              className="rpg-btn-primary px-2 py-0.5 font-display text-[10px] cursor-pointer whitespace-nowrap"
                            >
                              ▶ OPEN STORE
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => setDialogue(null)}
                            className="rpg-btn px-2 py-0.5 font-display text-[10px] cursor-pointer whitespace-nowrap"
                          >
                            CLOSE
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT GRIP (Landscape/Tablet/Desktop): START up top away from thumb + Large Diagonal B / A below */}
        <div className="hidden sm:flex flex-col items-center justify-between py-2 md:py-3 px-1 touch-none">
          <div className="flex flex-col items-center gap-0.5">
            <button
              type="button"
              onClick={handlePressStart}
              className="gb-meta-btn w-14 h-[16px] md:w-16 md:h-[18px] rounded-full cursor-pointer"
              aria-label="Start - Open Menu"
            />
            <span className="font-display text-[8px] md:text-[9px] tracking-wider text-[#c2d1eb]">
              START · MENU
            </span>
          </div>

          <div className="my-auto flex flex-col items-center gap-2">
            <div className="flex items-center gap-2 md:gap-3">
              <div className="flex flex-col items-center mt-7 md:mt-8">
                <button
                  type="button"
                  data-active={activeBVisual}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    heldBRef.current = true;
                    setActiveBVisual(true);
                    handlePressB();
                  }}
                  onPointerUp={() => {
                    heldBRef.current = false;
                    setActiveBVisual(false);
                  }}
                  onPointerLeave={() => {
                    heldBRef.current = false;
                    setActiveBVisual(false);
                  }}
                  onPointerCancel={() => {
                    heldBRef.current = false;
                    setActiveBVisual(false);
                  }}
                  className="gb-ab-btn w-12 h-12 md:w-14 md:h-14 lg:w-16 lg:h-16 rounded-full font-display text-base md:text-lg flex items-center justify-center cursor-pointer touch-none"
                  aria-label="B Button - Back or Hold to Run"
                >
                  <span className="pointer-events-none select-none">B</span>
                </button>
                <span className="mt-1 font-display text-[9px] md:text-[10px] text-[#b6c7e4] pointer-events-none">
                  RUN/B
                </span>
              </div>

              <div className="flex flex-col items-center -mt-6 md:-mt-7">
                <button
                  type="button"
                  data-active={activeAVisual}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    setActiveAVisual(true);
                    handlePressA();
                  }}
                  onPointerUp={() => setActiveAVisual(false)}
                  onPointerLeave={() => setActiveAVisual(false)}
                  onPointerCancel={() => setActiveAVisual(false)}
                  className="gb-ab-btn w-12 h-12 md:w-14 md:h-14 lg:w-16 lg:h-16 rounded-full font-display text-base md:text-lg flex items-center justify-center cursor-pointer touch-none"
                  aria-label="A Button - Talk or Confirm"
                >
                  <span className="pointer-events-none select-none">A</span>
                </button>
                <span className="mt-1 font-display text-[9px] md:text-[10px] text-[#b6c7e4] pointer-events-none">
                  OK/A
                </span>
              </div>
            </div>
          </div>

          <div className="h-2 shrink-0" aria-hidden="true" />
        </div>

        {/* 9:16 PORTRAIT HANDHELD CONTROLS DECK (< 640px): Classic 2-Row Game Boy Layout */}
        <div className="sm:hidden shrink-0 flex flex-col gap-2 px-3 pt-1.5 pb-1 touch-none">
          {/* Row 1: Wide-spaced D-Pad (Left) and B / A (Right) */}
          <div className="flex items-center justify-between">
            <div
              className="grid grid-cols-3 grid-rows-3 w-[108px] h-[108px] touch-none"
              role="group"
              aria-label="Directional Pad"
            >
              <div />
              <button
                type="button"
                data-active={activeDpadVisual === 'up'}
                onPointerDown={(e) => {
                  e.preventDefault();
                  startDpadHold('up');
                }}
                onPointerUp={() => stopDpadHold('up')}
                onPointerLeave={() => stopDpadHold('up')}
                onPointerCancel={() => stopDpadHold('up')}
                className="gb-dpad-btn rounded-t-md flex items-center justify-center touch-none"
                aria-label="Walk Up"
              >
                <svg viewBox="0 0 12 12" className="w-3.5 h-3.5 fill-current pointer-events-none" aria-hidden="true">
                  <polygon points="6,2 11,10 1,10" />
                </svg>
              </button>
              <div />
              <button
                type="button"
                data-active={activeDpadVisual === 'left'}
                onPointerDown={(e) => {
                  e.preventDefault();
                  startDpadHold('left');
                }}
                onPointerUp={() => stopDpadHold('left')}
                onPointerLeave={() => stopDpadHold('left')}
                onPointerCancel={() => stopDpadHold('left')}
                className="gb-dpad-btn rounded-l-md flex items-center justify-center touch-none"
                aria-label="Walk Left"
              >
                <svg viewBox="0 0 12 12" className="w-3.5 h-3.5 fill-current pointer-events-none" aria-hidden="true">
                  <polygon points="2,6 10,1 10,11" />
                </svg>
              </button>
              <div className="bg-[#1f232c] border-y-2 border-[#101318] flex items-center justify-center pointer-events-none">
                <div className="w-3.5 h-3.5 rounded-full bg-[#15181f] border border-[#2c3342]" />
              </div>
              <button
                type="button"
                data-active={activeDpadVisual === 'right'}
                onPointerDown={(e) => {
                  e.preventDefault();
                  startDpadHold('right');
                }}
                onPointerUp={() => stopDpadHold('right')}
                onPointerLeave={() => stopDpadHold('right')}
                onPointerCancel={() => stopDpadHold('right')}
                className="gb-dpad-btn rounded-r-md flex items-center justify-center touch-none"
                aria-label="Walk Right"
              >
                <svg viewBox="0 0 12 12" className="w-3.5 h-3.5 fill-current pointer-events-none" aria-hidden="true">
                  <polygon points="10,6 2,1 2,11" />
                </svg>
              </button>
              <div />
              <button
                type="button"
                data-active={activeDpadVisual === 'down'}
                onPointerDown={(e) => {
                  e.preventDefault();
                  startDpadHold('down');
                }}
                onPointerUp={() => stopDpadHold('down')}
                onPointerLeave={() => stopDpadHold('down')}
                onPointerCancel={() => stopDpadHold('down')}
                className="gb-dpad-btn rounded-b-md flex items-center justify-center touch-none"
                aria-label="Walk Down"
              >
                <svg viewBox="0 0 12 12" className="w-3.5 h-3.5 fill-current pointer-events-none" aria-hidden="true">
                  <polygon points="6,10 11,2 1,2" />
                </svg>
              </button>
              <div />
            </div>

            <div className="flex items-center gap-3 touch-none">
              <div className="flex flex-col items-center mt-5">
                <button
                  type="button"
                  data-active={activeBVisual}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    heldBRef.current = true;
                    setActiveBVisual(true);
                    handlePressB();
                  }}
                  onPointerUp={() => {
                    heldBRef.current = false;
                    setActiveBVisual(false);
                  }}
                  onPointerLeave={() => {
                    heldBRef.current = false;
                    setActiveBVisual(false);
                  }}
                  onPointerCancel={() => {
                    heldBRef.current = false;
                    setActiveBVisual(false);
                  }}
                  className="gb-ab-btn w-12 h-12 rounded-full font-display text-base flex items-center justify-center touch-none"
                  aria-label="B Button"
                >
                  <span className="pointer-events-none select-none">B</span>
                </button>
                <span className="font-display text-[8px] text-[#b6c7e4] mt-0.5 pointer-events-none">
                  RUN
                </span>
              </div>
              <div className="flex flex-col items-center -mt-4">
                <button
                  type="button"
                  data-active={activeAVisual}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    setActiveAVisual(true);
                    handlePressA();
                  }}
                  onPointerUp={() => setActiveAVisual(false)}
                  onPointerLeave={() => setActiveAVisual(false)}
                  onPointerCancel={() => setActiveAVisual(false)}
                  className="gb-ab-btn w-12 h-12 rounded-full font-display text-base flex items-center justify-center touch-none"
                  aria-label="A Button"
                >
                  <span className="pointer-events-none select-none">A</span>
                </button>
                <span className="font-display text-[8px] text-[#b6c7e4] mt-0.5 pointer-events-none">
                  OK
                </span>
              </div>
            </div>
          </div>

          {/* Row 2: Classic Centered SELECT & START well clear of D-Pad and B/A */}
          <div className="flex items-center justify-center gap-8 pt-1">
            <div className="flex flex-col items-center gap-0.5">
              <button
                type="button"
                onClick={handlePressSelect}
                className="gb-meta-btn w-14 h-[16px] rounded-full -rotate-12"
                aria-label="Select - Town Map"
              />
              <span className="font-display text-[8px] text-[#c2d1eb] pointer-events-none">
                SELECT · MAP
              </span>
            </div>
            <div className="flex flex-col items-center gap-0.5">
              <button
                type="button"
                onClick={handlePressStart}
                className="gb-meta-btn w-14 h-[16px] rounded-full -rotate-12"
                aria-label="Start - Open Menu"
              />
              <span className="font-display text-[8px] text-[#c2d1eb] pointer-events-none">
                START · MENU
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Chess Tabletop Arena */}
      {activeMatchNpc && (
        <ChessMatchModal
          opponent={activeMatchNpc}
          opponentRating={save.npcRatings[activeMatchNpc.id] ?? activeMatchNpc.baseRating}
          playerName={save.playerName}
          playerRating={save.rating}
          inventory={save.inventory}
          startInPieceTutorial={matchStartInPieceTutorial}
          onConsumeItem={(id) => consumeItemFromInventory(id, 1)}
          onFinishMatch={(outcome) => {
            setMatchStartInPieceTutorial(false);
            handleMatchFinished(outcome);
          }}
          onCancel={() => {
            setMatchStartInPieceTutorial(false);
            setActiveMatchNpc(null);
          }}
        />
      )}

      {/* Bedroom Solo Practice Board */}
      {showPracticeBoard && (
        <PracticeChessModal
          playerName={save.playerName}
          playerRating={save.rating}
          onClose={() => setShowPracticeBoard(false)}
        />
      )}

      {/* Tactics School & Study Hall Puzzle Station */}
      {activePuzzleStation && (
        <TacticsPuzzleModal
          initialStation={activePuzzleStation}
          solvedPuzzleIds={save.solvedPuzzles}
          playerMoney={save.money}
          onSolvePuzzle={handleSolvePuzzle}
          onClose={() => setActivePuzzleStation(null)}
        />
      )}

      {/* Coach Arthur Post-Game Review */}
      {showReview && (
        <PostGameReviewModal
          recentGames={save.recentGames}
          playerMoney={save.money}
          reviewCost={REVIEW_COST}
          onPayForReview={handlePayForReview}
          onClose={() => setShowReview(false)}
        />
      )}

      {/* Barnaby's General Store */}
      {showShop && (
        <ShopModal
          money={save.money}
          inventory={save.inventory}
          onBuy={handleBuyItem}
          onSell={handleSellItem}
          onClose={() => setShowShop(false)}
        />
      )}

      {/* Opening Books Catalogue & Interactive Drill Library */}
      {showOpeningLibrary && (
        <OpeningLibraryModal
          unlockedPageIds={save.unlockedOpeningPages}
          masteredPageIds={save.masteredOpeningPages}
          initialBookId={openingLibraryFocus.bookId}
          initialPageId={openingLibraryFocus.pageId}
          onMasterPage={handleMasterOpeningPage}
          onClose={() => setShowOpeningLibrary(false)}
        />
      )}

      {/* Player Card / Leaderboard / Town Map / Bag / Options */}
      {showPhone && (
        <PlayerPhoneModal
          save={save}
          initialTab={phoneTab}
          previousNpcRatings={previousNpcRatings}
          timeOverride={timeOverride}
          weatherOverride={weatherOverride}
          muted={muted}
          onChangeTimeOverride={setTimeOverride}
          onChangeWeatherOverride={setWeatherOverride}
          onToggleMute={() => {
            sound.muted = !muted;
            setMuted(!muted);
          }}
          onManualSave={() => {
            saveGameToLocal(save);
            showToast('GAME SAVED!');
          }}
          onOpenPuzzlesFromBook={(station) => {
            sound.playPickup();
            setShowPhone(false);
            setActivePuzzleStation(station);
          }}
          onReturnToTitle={() => {
            setShowPhone(false);
            setShowStartMenu(false);
            setSave(loadGameFromLocal().state);
            setScreen('title');
          }}
          onClose={() => setShowPhone(false)}
        />
      )}
    </div>
  );
}
