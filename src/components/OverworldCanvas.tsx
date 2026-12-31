import React, { useEffect, useRef } from 'react';
import type {
  Direction,
  Gender,
  MapId,
  NpcData,
  SpriteVariant,
  TimeOfDay,
  WeatherType,
  WorldCollectible,
} from '../game/types';
import { GAME_MAPS } from '../game/worldData';

interface OverworldCanvasProps {
  mapId: MapId;
  playerX: number;
  playerY: number;
  playerFacing: Direction;
  playerGender: Gender;
  isMoving: boolean;
  npcs: NpcData[];
  collectibles: WorldCollectible[];
  timeOfDay: TimeOfDay;
  weather: WeatherType;
  defeatedNpcs: string[];
  onTileTap: (tx: number, ty: number) => void;
  onHoldDirectionChange?: (dir: Direction | null) => void;
}

const TILE_SIZE = 44;

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
}

function r(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function tileAt(rows: string[], tx: number, ty: number): string {
  if (ty < 0 || ty >= rows.length) return 'T';
  const row = rows[ty];
  if (tx < 0 || tx >= row.length) return 'T';
  return row[tx];
}

/**
 * Pokémon FireRed / LeafGreen (32-bit GBA) inspired lush tile renderer:
 * rich emerald grass, auto-edged sandy paths, multi-shade rounded trees with cast shadows,
 * foam-bordered brooks, gabled roofs with eaves shadows, and cozy GBA interiors.
 */
function drawFrlgTile(
  ctx: CanvasRenderingContext2D,
  rows: string[],
  ch: string,
  tx: number,
  ty: number,
  px: number,
  py: number,
  tick: number,
  isNight: boolean,
  isSnowing: boolean
) {
  const s = TILE_SIZE;
  const hash = (tx * 41 + ty * 83) % 19;
  const up = tileAt(rows, tx, ty - 1);
  const down = tileAt(rows, tx, ty + 1);
  const left = tileAt(rows, tx - 1, ty);
  const right = tileAt(rows, tx + 1, ty);

  const isInteriorTile = [
    '_',
    'x',
    'u',
    '#',
    't',
    'p',
    'k',
    'o',
    'z',
    'y',
    'j',
    'A',
    'V',
    'g',
    'C',
    'M',
    'm',
    'N',
    'v',
    'X',
    'a',
    'O',
    'q',
    'h',
    '[',
    '=',
    ']',
    's',
    'e',
    'Y',
    'Z',
    '0',
    '1',
    '2',
    '3',
    '4',
    '5',
    '6',
    'U',
    'd',
    'E',
  ].includes(ch);

  // Outdoor sunlit meadow grass base (FireRed/LeafGreen + HeartGold vibrant layered emerald)
  if (!isInteriorTile) {
    const grassMain = isSnowing ? '#e3eff5' : '#63bf4b';
    const grassLight = isSnowing ? '#f4faff' : '#7fd962';
    const grassBright = isSnowing ? '#ffffff' : '#9be876';
    const grassShade = isSnowing ? '#c4dae6' : '#4a9e39';
    r(ctx, px, py, s, s, grassMain);

    // Subtle sunlit checkerboard meadow shimmer & organic grass blade tufts
    if ((tx + ty) % 2 === 0 && !isSnowing) {
      r(ctx, px, py, s, s, 'rgba(130, 224, 96, 0.08)');
    }
    if (hash % 3 === 0) {
      r(ctx, px + 6, py + 9, 5, 2, grassLight);
      r(ctx, px + 8, py + 7, 2, 4, grassBright);
      r(ctx, px + 7, py + 12, 4, 2, grassShade);
    }
    if (hash % 4 === 1) {
      r(ctx, px + 26, py + 27, 6, 2, grassLight);
      r(ctx, px + 29, py + 25, 2, 4, grassBright);
      r(ctx, px + 28, py + 30, 4, 2, grassShade);
    }
    if (hash % 5 === 2) {
      r(ctx, px + 15, py + 21, 5, 2, grassShade);
      r(ctx, px + 16, py + 19, 2, 2, grassLight);
    }
    if (hash % 7 === 0 && !isSnowing) {
      // Tiny white clover speck
      r(ctx, px + 32, py + 11, 2, 2, '#f7fbe8');
      r(ctx, px + 35, py + 13, 2, 2, '#fff5b8');
    }
  }

  switch (ch) {
    case ',': {
      // Sunlit cobbled-sand GBA country road with soft grass-lip borders & pebble details
      const sandMain = isSnowing ? '#dad4c6' : '#ebd496';
      const sandLight = isSnowing ? '#ece8df' : '#f7e7ba';
      const sandEdge = isSnowing ? '#b5aea0' : '#c4a260';
      const lipGreen = isSnowing ? '#c4dae6' : '#4a9e39';
      r(ctx, px, py, s, s, sandMain);

      // Sunlit pebbles & organic dust shading
      if (hash % 2 === 0) {
        r(ctx, px + 8 + (hash % 14), py + 10, 6, 3, sandLight);
        r(ctx, px + 9 + (hash % 14), py + 13, 4, 1, sandEdge);
      }
      if (hash % 3 === 0) r(ctx, px + 23, py + 29, 7, 3, sandEdge);
      if (hash % 5 === 1) r(ctx, px + 13, py + 26, 4, 2, sandLight);

      const isPathLike = (t: string) => t === ',' || t === 'c' || t === 'b' || t === 'D';
      if (!isPathLike(up)) {
        r(ctx, px, py, s, 4, lipGreen);
        r(ctx, px, py + 4, s, 3, sandEdge);
        r(ctx, px + 4, py + 7, s - 8, 1, sandLight);
      }
      if (!isPathLike(down)) {
        r(ctx, px, py + s - 4, s, 4, lipGreen);
        r(ctx, px, py + s - 7, s, 3, sandEdge);
      }
      if (!isPathLike(left)) {
        r(ctx, px, py, 4, s, lipGreen);
        r(ctx, px + 4, py, 3, s, sandEdge);
      }
      if (!isPathLike(right)) {
        r(ctx, px + s - 4, py, 4, s, lipGreen);
        r(ctx, px + s - 7, py, 3, s, sandEdge);
      }
      break;
    }

    case 'c': {
      // Polished beveled marble checkered plaza with mortar lines & subtle sheen
      const light = (tx + ty) % 2 === 0;
      r(ctx, px, py, s, s, light ? '#f4eee2' : '#6c7c91');
      r(ctx, px + 2, py + 2, s - 4, 3, light ? '#ffffff' : '#8a9db5');
      r(ctx, px + 2, py + 2, 3, s - 4, light ? '#fcf9f2' : '#7f92ab');
      r(ctx, px + 2, py + s - 4, s - 4, 2, light ? '#d6ccb8' : '#4e5b6e');
      r(ctx, px + s - 4, py + 2, 2, s - 4, light ? '#ded4c1' : '#556378');
      r(ctx, px, py, s, 1, 'rgba(20,28,42,0.28)');
      r(ctx, px, py, 1, s, 'rgba(20,28,42,0.28)');
      break;
    }

    case 'F': {
      // Vibrant animated FireRed/LeafGreen flowerbeds with shaded leaves
      const sway = Math.floor(Math.sin(tick * 0.08 + tx * 0.9 + ty) * 1.6);
      // Leafy grass cluster bases
      r(ctx, px + 5, py + 17, 10, 6, '#2d782b');
      r(ctx, px + 7, py + 15, 6, 6, '#43a339');
      r(ctx, px + 23, py + 26, 10, 6, '#2d782b');
      r(ctx, px + 25, py + 24, 6, 6, '#43a339');
      r(ctx, px + 14, py + 32, 9, 5, '#2d782b');
      // Blossoms (scarlet, sunflower gold, sky blue)
      r(ctx, px + 6 + sway, py + 9, 8, 8, '#e84848');
      r(ctx, px + 8 + sway, py + 11, 4, 4, '#fff085');
      r(ctx, px + 24 - sway, py + 19, 8, 8, '#ffc933');
      r(ctx, px + 26 - sway, py + 21, 4, 4, '#ffffff');
      r(ctx, px + 15 + sway, py + 27, 7, 7, '#54bfff');
      r(ctx, px + 17 + sway, py + 29, 3, 3, '#fff9db');
      break;
    }

    case 'w': {
      // Shimmering GBA sapphire water with 4-way shorelines & animated white surf foam!
      r(ctx, px, py, s, s, '#2e86d4');
      r(ctx, px + 2, py + 2, s - 4, s - 4, '#3a97e3');
      const shimmer = Math.floor((tick * 0.06 + ty * 2 + tx) % 14);
      const wavePulse = Math.floor(Math.sin(tick * 0.09 + tx + ty) * 1.5);
      r(ctx, px + 5 + (shimmer % 9), py + 9, 14, 3, '#72c5fa');
      r(ctx, px + 19 - (shimmer % 7), py + 23, 15, 3, '#8dd6ff');
      r(ctx, px + 9 + (shimmer % 6), py + 34, 12, 2, '#d8f3ff');

      const isWaterLike = (t: string) => t === 'w' || t === 'b' || t === '|';
      const shoreGrass = isSnowing ? '#c4dae6' : '#4a9e39';
      const shoreSand = '#dfc88a';
      const foam = '#d4f3ff';

      if (!isWaterLike(up)) {
        r(ctx, px, py, s, 4, shoreGrass);
        r(ctx, px, py + 4, s, 3, shoreSand);
        r(ctx, px, py + 7, s, 2 + (wavePulse > 0 ? 1 : 0), foam);
      }
      if (!isWaterLike(down)) {
        r(ctx, px, py + s - 4, s, 4, shoreGrass);
        r(ctx, px, py + s - 7, s, 3, shoreSand);
        r(ctx, px, py + s - 9, s, 2, foam);
      }
      if (!isWaterLike(left)) {
        r(ctx, px, py, 4, s, shoreGrass);
        r(ctx, px + 4, py, 3, s, shoreSand);
        r(ctx, px + 7, py, 2, s, foam);
      }
      if (!isWaterLike(right)) {
        r(ctx, px + s - 4, py, 4, s, shoreGrass);
        r(ctx, px + s - 7, py, 3, s, shoreSand);
        r(ctx, px + s - 9, py, 2, s, foam);
      }
      break;
    }

    case 'b': {
      // Sturdy GBA timber plank footbridge with shadow & riveted guardrails
      r(ctx, px, py, s, s, '#2e86d4');
      r(ctx, px, py + s - 5, s, 4, 'rgba(12, 34, 64, 0.35)'); // water reflection shadow
      r(ctx, px, py + 5, s, s - 10, '#8f592c');
      for (let i = 0; i < 4; i++) {
        r(ctx, px + i * 11, py + 6, 9, s - 12, i % 2 === 0 ? '#c98b4f' : '#b8793e');
        r(ctx, px + i * 11 + 2, py + 8, 5, 2, '#e3ac71');
        r(ctx, px + i * 11 + 3, py + 11, 2, 2, '#693c18');
        r(ctx, px + i * 11 + 3, py + s - 13, 2, 2, '#693c18');
      }
      r(ctx, px, py + 2, s, 5, '#5e3516');
      r(ctx, px, py + 2, s, 2, '#a36835');
      r(ctx, px, py + s - 7, s, 5, '#5e3516');
      r(ctx, px, py + s - 7, s, 2, '#a36835');
      break;
    }

    case 'T': {
      // Lush multi-canopy FireRed/LeafGreen oak tree with deep shading & sunlit crown clusters
      r(ctx, px + 4, py + 31, 36, 11, 'rgba(14, 38, 20, 0.32)');
      // Flared tree trunk & bark highlights
      r(ctx, px + 14, py + 26, 16, 14, '#593319');
      r(ctx, px + 16, py + 27, 12, 12, '#784826');
      r(ctx, px + 17, py + 27, 4, 11, '#9e663b');
      r(ctx, px + 13, py + 37, 5, 3, '#593319');
      r(ctx, px + 26, py + 37, 5, 3, '#593319');

      // 5-shade lush GBA canopy
      const cOut = isSnowing ? '#325257' : '#143d24';
      const cDark = isSnowing ? '#4a7578' : '#1e6134';
      const cMid = isSnowing ? '#6ea1a3' : '#318a42';
      const cBright = isSnowing ? '#b6d9de' : '#56bd4d';
      const cHi = isSnowing ? '#f4fbff' : '#a3eb6e';

      r(ctx, px + 2, py + 11, 40, 20, cOut);
      r(ctx, px + 4, py + 12, 36, 17, cDark);
      r(ctx, px + 4, py + 5, 36, 20, cOut);
      r(ctx, px + 6, py + 6, 32, 18, cMid);
      r(ctx, px + 9, py + 2, 26, 17, cBright);
      // Leafy sunlit crown puffs
      r(ctx, px + 11, py + 4, 10, 6, cHi);
      r(ctx, px + 24, py + 6, 9, 5, cHi);
      r(ctx, px + 7, py + 14, 9, 6, cBright);
      r(ctx, px + 27, py + 15, 9, 6, cBright);
      r(ctx, px + 15, py + 12, 12, 5, cHi);
      // Canopy underside rim shadow
      r(ctx, px + 6, py + 26, 32, 3, cDark);
      break;
    }

    case 'f': {
      // Crisp white/wood GBA picket fence
      r(ctx, px + 2, py + 32, s - 4, 6, 'rgba(16, 40, 20, 0.22)');
      r(ctx, px + 4, py + 9, 8, 26, '#8a5930');
      r(ctx, px + 6, py + 9, 4, 24, '#ba814c');
      r(ctx, px + 32, py + 9, 8, 26, '#8a5930');
      r(ctx, px + 34, py + 9, 4, 24, '#ba814c');
      r(ctx, px, py + 14, s, 5, '#d49d63');
      r(ctx, px, py + 14, s, 2, '#edd09f');
      r(ctx, px, py + 25, s, 5, '#c2884f');
      break;
    }

    case 'W': {
      // Lush golden swaying wheat crops
      const sway = Math.sin(tick * 0.06 + tx * 0.8) * 1.5;
      r(ctx, px + 2, py + 3, s - 4, s - 5, '#785030');
      r(ctx, px + 4, py + 5, s - 8, s - 9, '#634024');
      for (let i = 0; i < 4; i++) {
        const bx = px + 6 + i * 9 + sway;
        r(ctx, bx, py + 12, 6, 24, '#cc952b');
        r(ctx, bx + 1, py + 7, 5, 11, '#f5c94c');
        r(ctx, bx + 2, py + 6, 2, 4, '#fff2ad');
      }
      break;
    }

    case 'P': {
      // Glossy orange pumpkins with leafy vines
      r(ctx, px + 2, py + 3, s - 4, s - 5, '#664328');
      r(ctx, px + 5, py + 15, 32, 4, '#3a8c38'); // vine
      r(ctx, px + 6, py + 9, 15, 13, '#e86f1c');
      r(ctx, px + 9, py + 10, 6, 10, '#ff9640');
      r(ctx, px + 12, py + 6, 4, 4, '#2d732b');
      r(ctx, px + 22, py + 21, 16, 14, '#d95c14');
      r(ctx, px + 25, py + 22, 6, 10, '#f78736');
      r(ctx, px + 28, py + 18, 4, 4, '#2d732b');
      break;
    }

    case 'R': {
      // Detailed FireRed terracotta shingled roof with ridge cap, brick chimney & eaves!
      r(ctx, px, py, s, s, '#cc4b39');
      if (up !== 'R') {
        r(ctx, px, py, s, 5, '#7a2318');
        r(ctx, px, py + 2, s, 4, '#f0826e');
        if (left !== 'R') {
          // Cozy brick chimney on left roof ridge
          r(ctx, px + 8, py - 2, 12, 12, '#5e231c');
          r(ctx, px + 10, py, 8, 8, '#a64438');
          r(ctx, px + 9, py - 2, 10, 3, '#c96857');
        }
      } else {
        r(ctx, px, py + 2, s, 3, '#e36e5b');
      }
      r(ctx, px, py + 11, s, 3, '#9c3224');
      r(ctx, px, py + 23, s, 3, '#9c3224');
      r(ctx, px, py + 35, s, 3, '#9c3224');
      r(ctx, px, py + s - 4, s, 4, '#6b1e14');
      for (let i = 0; i < 4; i++) {
        r(ctx, px + i * 11 + 4, py + 14, 2, 9, '#a83628');
        r(ctx, px + i * 11 + 9, py + 26, 2, 9, '#a83628');
      }
      if (left !== 'R') r(ctx, px, py, 3, s, '#6b1e14');
      if (right !== 'R') r(ctx, px + s - 3, py, 3, s, '#6b1e14');
      if (isSnowing) {
        r(ctx, px, py, s, 9, '#f2f9ff');
        r(ctx, px, py + 9, s, 3, '#c7dfed');
      }
      break;
    }

    case 'Q': {
      // Detailed Kanto slate-blue civic/lab shingled roof with ridge cap & crest trim
      r(ctx, px, py, s, s, '#3668a8');
      if (up !== 'Q') {
        r(ctx, px, py, s, 5, '#1a3459');
        r(ctx, px, py + 2, s, 4, '#73a9e8');
      } else {
        r(ctx, px, py + 2, s, 3, '#5a8fd1');
      }
      r(ctx, px, py + 11, s, 3, '#254a7d');
      r(ctx, px, py + 23, s, 3, '#254a7d');
      r(ctx, px, py + 35, s, 3, '#254a7d');
      r(ctx, px, py + s - 4, s, 4, '#162c4d');
      for (let i = 0; i < 4; i++) {
        r(ctx, px + i * 11 + 4, py + 14, 2, 9, '#2b538a');
        r(ctx, px + i * 11 + 9, py + 26, 2, 9, '#2b538a');
      }
      if (left !== 'Q') r(ctx, px, py, 3, s, '#162c4d');
      if (right !== 'Q') r(ctx, px + s - 3, py, 3, s, '#162c4d');
      if (isSnowing) {
        r(ctx, px, py, s, 9, '#f2f9ff');
        r(ctx, px, py + 9, s, 3, '#c7dfed');
      }
      break;
    }

    case 'L': {
      // Kanto Research Lab / Study Hall limestone facade with stone pilasters & panoramic glass
      r(ctx, px, py, s, s, '#e2e8f0');
      if (up === 'Q') r(ctx, px, py, s, 6, 'rgba(20, 30, 48, 0.28)');
      if (left !== 'L' && left !== 'D') r(ctx, px, py, 4, s, '#94a6bd');
      if (right !== 'L' && right !== 'D') r(ctx, px + s - 4, py, 4, s, '#94a6bd');
      r(ctx, px, py + s - 7, s, 7, '#6f84a1');
      r(ctx, px, py + s - 8, s, 2, '#b0c2d9');
      if (tx % 2 === 0) {
        r(ctx, px + 6, py + 9, 32, 21, '#26354a');
        r(ctx, px + 9, py + 12, 26, 15, isNight ? '#ffe382' : '#7acaf0');
        if (!isNight) {
          r(ctx, px + 11, py + 14, 9, 4, '#e6f8ff');
          r(ctx, px + 24, py + 18, 6, 3, '#c4eeff');
        }
        r(ctx, px + 21, py + 12, 2, 15, '#26354a');
      }
      break;
    }

    case 'H': {
      // Crisp GBA cream cottage facade with timber framing & blooming flower window boxes!
      r(ctx, px, py, s, s, '#f7edd4');
      if (up === 'R') r(ctx, px, py, s, 6, 'rgba(34, 24, 16, 0.26)');
      if (left !== 'H' && left !== 'D') r(ctx, px, py, 4, s, '#a6825b');
      if (right !== 'H' && right !== 'D') r(ctx, px + s - 4, py, 4, s, '#a6825b');
      r(ctx, px, py + s - 6, s, 6, '#9c8b70');
      r(ctx, px, py + s - 8, s, 2, '#d4c3a5');
      if (tx % 2 === 0) {
        r(ctx, px + 8, py + 9, 28, 20, '#4f3522');
        r(ctx, px + 11, py + 12, 22, 14, isNight ? '#ffe078' : '#73c7f0');
        if (!isNight) {
          r(ctx, px + 13, py + 14, 7, 4, '#def6ff');
        }
        r(ctx, px + 21, py + 12, 2, 14, '#4f3522');
        r(ctx, px + 11, py + 18, 22, 2, '#4f3522');
        // Charming flower window box
        r(ctx, px + 8, py + 29, 28, 5, '#6e4223');
        r(ctx, px + 10, py + 27, 24, 3, '#3c963a');
        r(ctx, px + 12, py + 26, 4, 3, '#f05454');
        r(ctx, px + 20, py + 26, 4, 3, '#ffd447');
        r(ctx, px + 28, py + 26, 4, 3, '#f05454');
      }
      break;
    }

    case 'G': {
      // Pawn Valley Chess Club emerald-stone hall with checkered frieze & gold emblem sconces
      r(ctx, px, py, s, s, '#2c6b4f');
      r(ctx, px, py, s, 8, tx % 2 === 0 ? '#f5efe0' : '#1b3026');
      r(ctx, px, py + 8, s, 2, '#d9a441');
      if (left !== 'G' && left !== 'D') r(ctx, px, py + 8, 4, s - 8, '#1e4a37');
      if (right !== 'G' && right !== 'D') r(ctx, px + s - 4, py + 8, 4, s - 8, '#1e4a37');
      r(ctx, px, py + s - 6, s, 6, '#1c4231');
      if (tx % 2 === 1) {
        r(ctx, px + 8, py + 13, 28, 19, '#172921');
        r(ctx, px + 11, py + 16, 22, 13, isNight ? '#ffe891' : '#9ee3c4');
        if (!isNight) r(ctx, px + 13, py + 18, 8, 4, '#e8fff4');
        r(ctx, px + 21, py + 16, 2, 13, '#172921');
      } else {
        // Brass wall sconce lantern
        r(ctx, px + 18, py + 16, 8, 10, '#3d2817');
        r(ctx, px + 20, py + 18, 4, 6, isNight ? '#ffe875' : '#f2c15a');
      }
      break;
    }

    case 'S': {
      // Barnaby's General Store with scalloped emerald/cream awning & stocked display window
      r(ctx, px, py, s, s, '#f2e4c7');
      for (let i = 0; i < 4; i++) {
        r(ctx, px + i * 11, py, 11, 13, i % 2 === 0 ? '#278552' : '#ffffff');
        r(ctx, px + i * 11 + 1, py + 13, 9, 2, i % 2 === 0 ? '#1b633c' : '#d6cfc0');
      }
      r(ctx, px, py + 15, s, 3, 'rgba(20,30,24,0.22)');
      r(ctx, px + 8, py + 18, 28, 17, '#4f3522');
      r(ctx, px + 11, py + 21, 22, 11, isNight ? '#ffe078' : '#8ad7f7');
      // Tiny Blunder Juice cans visible inside shop window
      r(ctx, px + 14, py + 26, 4, 6, '#f59e0b');
      r(ctx, px + 20, py + 26, 4, 6, '#38bdf8');
      r(ctx, px + 26, py + 26, 4, 6, '#ef4444');
      r(ctx, px, py + s - 5, s, 5, '#9c8b70');
      break;
    }

    case 'D': {
      // Recessed welcoming GBA doorway with arched wood lintel, brass handle & stone step
      r(ctx, px, py, s, s, '#e8dac0');
      r(ctx, px + 5, py + 2, 34, 38, '#3d2415');
      r(ctx, px + 9, py + 6, 26, 32, '#7d4d2c');
      r(ctx, px + 12, py + 9, 20, 11, '#9e663d');
      r(ctx, px + 12, py + 23, 20, 12, '#693d20');
      r(ctx, px + 28, py + 21, 4, 4, '#ffd447');
      r(ctx, px + 4, py + 38, 36, 5, '#aeb7c4');
      r(ctx, px + 6, py + 39, 32, 2, '#dce3ed');
      break;
    }

    case 'r': {
      // Chess Rook stone gate pillar with shadow & carved battlements
      r(ctx, px + 5, py + 33, 34, 9, 'rgba(18, 30, 24, 0.28)');
      r(ctx, px + 7, py + 4, 30, 35, '#465466');
      r(ctx, px + 9, py + 6, 26, 31, '#cfd8e0');
      r(ctx, px + 8, py + 3, 7, 8, '#f0f5fa');
      r(ctx, px + 19, py + 3, 6, 8, '#f0f5fa');
      r(ctx, px + 29, py + 3, 7, 8, '#f0f5fa');
      r(ctx, px + 11, py + 14, 22, 20, '#aebac7');
      r(ctx, px + 13, py + 16, 6, 16, '#e2e9f0');
      r(ctx, px + 6, py + 33, 32, 7, '#7c8b99');
      break;
    }

    case 'K': {
      // Carved Marble Knight Monument on Plaza with brass plaque
      r(ctx, px, py, s, s, '#f4eee2');
      r(ctx, px + 4, py + 27, 36, 14, '#5a6878');
      r(ctx, px + 6, py + 28, 32, 11, '#8c9bad');
      r(ctx, px + 7, py + 29, 30, 3, '#c8d3e0');
      r(ctx, px + 16, py + 34, 12, 4, '#d9a441');
      r(ctx, px + 12, py + 11, 20, 17, '#5a6878');
      r(ctx, px + 13, py + 12, 18, 15, '#dce3eb');
      r(ctx, px + 14, py + 6, 16, 10, '#f2f6fa');
      r(ctx, px + 23, py + 9, 10, 6, '#f2f6fa');
      r(ctx, px + 21, py + 9, 2, 2, '#2d3748');
      break;
    }

    case 'B': {
      // Blunder Juice roadside billboard / club poster
      r(ctx, px + 18, py + 28, 8, 14, '#5e3c23');
      r(ctx, px + 3, py + 4, 38, 26, '#1f2d3a');
      r(ctx, px + 5, py + 6, 34, 22, '#f59e0b');
      r(ctx, px + 7, py + 8, 10, 18, '#fef3c7');
      r(ctx, px + 9, py + 11, 6, 10, '#f97316');
      r(ctx, px + 19, py + 9, 17, 6, '#1f2d3a');
      r(ctx, px + 19, py + 18, 14, 4, '#fffbeb');
      break;
    }

    case 'I': {
      // Classic GBA town signpost with shadow
      r(ctx, px + 14, py + 36, 16, 5, 'rgba(18, 34, 22, 0.25)');
      r(ctx, px + 18, py + 24, 8, 16, '#59371e');
      r(ctx, px + 20, py + 24, 3, 15, '#8a5933');
      r(ctx, px + 5, py + 6, 34, 21, '#4f2f18');
      r(ctx, px + 8, py + 9, 28, 15, '#edd098');
      r(ctx, px + 11, py + 13, 22, 2, '#6e4527');
      r(ctx, px + 11, py + 18, 16, 2, '#6e4527');
      break;
    }

    case '_': {
      // Warm GBA honey-oak hardwood interior floor with wall-base ambient shadow!
      r(ctx, px, py, s, s, ty % 2 === 0 ? '#e3bc86' : '#d8ae76');
      r(ctx, px, py + s - 2, s, 2, '#bd9059');
      r(ctx, px + (ty % 2 === 0 ? 22 : 10), py, 1, s, 'rgba(130, 88, 42, 0.24)');
      if (['#', 'O', 'a', 'q', 'z', '2', '4', 'k', 'V', 'A', 'y', 'e', 'Y', 'Z', 'X', 'v', '0', '1', '6'].includes(up)) {
        r(ctx, px, py, s, 6, 'rgba(30, 20, 12, 0.22)');
      }
      break;
    }

    case 'x': {
      // Polished checkered chess club/lab floor with sheen & wall-base shadow
      const light = (tx + ty) % 2 === 0;
      r(ctx, px, py, s, s, light ? '#f5ebd6' : '#396e52');
      r(ctx, px + 2, py + 2, s - 4, 2, light ? '#fffdf7' : '#4f8f6d');
      r(ctx, px + 2, py + s - 3, s - 4, 2, light ? '#dfd2b8' : '#28523c');
      if (['#', 'O', 'a', 'q', 'z', '2', '4', 'k', 'V', 'A', 'y', 'B', 'X', '0', '1'].includes(up)) {
        r(ctx, px, py, s, 6, 'rgba(15, 24, 20, 0.24)');
      }
      break;
    }

    case 'u': {
      // Seamless auto-bordered woven crimson & gold GBA carpet!
      const isRug = (t: string) =>
        t === 'u' ||
        t === 'g' ||
        t === 'p' ||
        t === 't' ||
        t === 's' ||
        t === '3' ||
        t === '[' ||
        t === '=' ||
        t === ']';
      r(ctx, px, py, s, s, '#c43e3e');
      r(ctx, px + 2, py + 2, s - 4, s - 4, '#d94e4e');
      if ((tx + ty) % 2 === 0) {
        r(ctx, px + 15, py + 15, s - 30, s - 30, '#e8685c');
      }
      // Woven gold trim strictly on outer edges of the rug!
      if (!isRug(up)) {
        r(ctx, px, py, s, 3, '#8f2525');
        r(ctx, px, py + 3, s, 3, '#f2c35e');
      }
      if (!isRug(down)) {
        r(ctx, px, py + s - 3, s, 3, '#8f2525');
        r(ctx, px, py + s - 6, s, 3, '#f2c35e');
      }
      if (!isRug(left)) {
        r(ctx, px, py, 3, s, '#8f2525');
        r(ctx, px + 3, py, 3, s, '#f2c35e');
      }
      if (!isRug(right)) {
        r(ctx, px + s - 3, py, 3, s, '#8f2525');
        r(ctx, px + s - 6, py, 3, s, '#f2c35e');
      }
      break;
    }

    case '#': {
      // Bright GBA cream-and-wainscoting interior wall
      r(ctx, px, py, s, s, '#3d4b61');
      r(ctx, px, py + 6, s, s - 16, '#f2ead6');
      r(ctx, px, py + 6, s, 3, '#dcd2ba');
      r(ctx, px, py + s - 10, s, 10, '#8c6443');
      r(ctx, px, py + s - 12, s, 2, '#c99c6e');
      r(ctx, px, py + s - 2, s, 2, '#5e3f26');
      break;
    }

    case 't': {
      // Club chess table with 4×4 mini chessboard
      r(ctx, px, py, s, s, '#d6aa72');
      r(ctx, px + 3, py + 7, 38, 31, '#5e381e');
      r(ctx, px + 6, py + 9, 32, 24, '#996036');
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 4; col++) {
          r(
            ctx,
            px + 12 + col * 5,
            py + 12 + row * 4.5,
            5,
            4.5,
            (row + col) % 2 === 0 ? '#faf3e1' : '#2e5940'
          );
        }
      }
      break;
    }

    case 'A': {
      // Fischer's Fish Tank on wooden stand with bubbling water & swimming goldfish
      r(ctx, px, py, s, s, '#dfb680');
      r(ctx, px, py, s, 4, 'rgba(30, 22, 16, 0.16)');
      // Wooden cabinet stand
      r(ctx, px + 4, py + 28, 36, 13, '#5c381e');
      r(ctx, px + 6, py + 30, 32, 9, '#8c562c');
      r(ctx, px + 19, py + 33, 6, 2, '#f2c15a');
      // Glass aquarium tank
      r(ctx, px + 4, py + 4, 36, 26, '#1f354a');
      r(ctx, px + 6, py + 7, 32, 21, '#4cc4ed');
      r(ctx, px + 6, py + 7, 32, 3, '#8be0fc');
      r(ctx, px + 6, py + 23, 32, 5, '#e3cb94'); // sandy bottom
      r(ctx, px + 9, py + 17, 3, 7, '#228b4c'); // little aquarium plant
      r(ctx, px + 31, py + 18, 3, 6, '#2ea35c');
      // Animated goldfish Fischer
      const fishX = px + 15 + Math.sin(tick * 0.08) * 7;
      const fishY = py + 14 + Math.cos(tick * 0.11) * 2.5;
      r(ctx, fishX, fishY, 9, 5, '#ff7b24');
      r(ctx, fishX + 6, fishY + 1, 2, 2, '#1c1c24');
      r(ctx, fishX - 3, fishY + 1, 3, 3, '#ffae42');
      const bubY = py + 21 - ((tick * 0.45) % 12);
      r(ctx, px + 28, bubY, 3, 3, '#ffffff');
      break;
    }

    case 'V': {
      // GBA living-room CRT TV on walnut media stand
      r(ctx, px, py, s, s, '#dfb680');
      r(ctx, px, py, s, 4, 'rgba(30, 22, 16, 0.16)');
      // Media stand
      r(ctx, px + 4, py + 31, 36, 10, '#4f2f18');
      r(ctx, px + 6, py + 33, 32, 6, '#87532b');
      // Retro rabbit-ears antenna
      r(ctx, px + 16, py + 2, 2, 5, '#64748b');
      r(ctx, px + 26, py + 2, 2, 5, '#64748b');
      // TV chassis
      r(ctx, px + 4, py + 6, 36, 26, '#252c38');
      r(ctx, px + 6, py + 8, 32, 22, '#3b4454');
      // Glowing broadcast screen
      r(ctx, px + 8, py + 10, 24, 17, tick % 70 < 35 ? '#3b82f6' : '#f59e0b');
      r(ctx, px + 11, py + 13, 18, 11, '#f8fafc');
      r(ctx, px + 16, py + 15, 8, 7, '#1e293b');
      // Side speaker & power LED
      r(ctx, px + 34, py + 12, 3, 8, '#1e2430');
      r(ctx, px + 34, py + 23, 3, 3, '#22c55e');
      break;
    }

    case 'g': {
      // Wrapped 10th Birthday Gift Box sitting neatly on the living room rug
      r(ctx, px, py, s, s, '#d45050');
      r(ctx, px + 8, py + 34, 28, 4, 'rgba(20, 12, 12, 0.28)');
      r(ctx, px + 8, py + 10, 28, 25, '#1e3a8a');
      r(ctx, px + 10, py + 12, 24, 21, '#2563eb');
      r(ctx, px + 10, py + 12, 24, 4, '#3b82f6');
      // Golden ribbon & bow on top
      r(ctx, px + 20, py + 11, 4, 23, '#facc15');
      r(ctx, px + 10, py + 20, 24, 4, '#facc15');
      r(ctx, px + 15, py + 6, 6, 5, '#fde047');
      r(ctx, px + 23, py + 6, 6, 5, '#fde047');
      r(ctx, px + 20, py + 8, 4, 4, '#eab308');
      break;
    }

    case 'C': {
      // Continuous Oak & Brass General Store Counter
      r(ctx, px, py, s, s, '#dfb680');
      const connL = left === 'C';
      const connR = right === 'C';
      const cx = connL ? px : px + 3;
      const cw = s - (connL ? 0 : 3) - (connR ? 0 : 3);
      r(ctx, cx, py + 34, cw, 5, 'rgba(20, 14, 10, 0.22)');
      r(ctx, cx, py + 7, cw, 29, '#573318');
      r(ctx, cx + (connL ? 0 : 2), py + 9, cw - (connL ? 0 : 2) - (connR ? 0 : 2), 11, '#d49a60');
      r(ctx, cx + (connL ? 0 : 2), py + 9, cw - (connL ? 0 : 2) - (connR ? 0 : 2), 2, '#f0c48e');
      r(ctx, cx + (connL ? 0 : 2), py + 22, cw - (connL ? 0 : 2) - (connR ? 0 : 2), 12, '#875329');
      // Brass register or display item on center counter
      if (tx % 2 === 1) {
        r(ctx, px + 13, py + 5, 18, 11, '#334155');
        r(ctx, px + 15, py + 7, 14, 5, '#86efac');
        r(ctx, px + 16, py + 13, 12, 2, '#facc15');
      } else {
        r(ctx, px + 10, py + 11, 6, 7, '#f59e0b');
        r(ctx, px + 24, py + 11, 8, 6, '#f8fafc');
      }
      break;
    }

    case 'M': {
      // Real 2-Tile Kid's Bed — TOP HALF (Oak Headboard, Fluffy Pillow, Folded Sheet)
      r(ctx, px, py, s, s, '#dfb680');
      // Carved oak headboard & corner bedposts
      r(ctx, px + 3, py + 1, 38, 13, '#4f2d16');
      r(ctx, px + 5, py + 3, 34, 9, '#8c562c');
      r(ctx, px + 5, py + 3, 34, 2, '#ba7e49');
      r(ctx, px + 3, py + 0, 5, 14, '#6e3f1e');
      r(ctx, px + 36, py + 0, 5, 14, '#6e3f1e');
      // Bed frame side rails
      r(ctx, px + 4, py + 13, 36, 31, '#5c341a');
      // Crisp white mattress & plump stitched pillow
      r(ctx, px + 7, py + 13, 30, 17, '#e2e8f0');
      r(ctx, px + 9, py + 14, 26, 13, '#ffffff');
      r(ctx, px + 11, py + 16, 22, 9, '#f8fafc');
      r(ctx, px + 10, py + 25, 24, 2, '#cbd5e1'); // pillow crease
      // Folded top sheet & start of royal-blue quilt
      r(ctx, px + 7, py + 30, 30, 5, '#dbeafe');
      r(ctx, px + 7, py + 35, 30, 9, '#2563eb');
      r(ctx, px + 7, py + 35, 30, 2, '#60a5fa');
      break;
    }

    case 'm': {
      // Real 2-Tile Kid's Bed — BOTTOM HALF (Stitched Quilt, Chess Emblem Patch, Oak Footboard)
      r(ctx, px, py, s, s, '#dfb680');
      // Subtle floor drop shadow under bed
      r(ctx, px + 4, py + 39, 36, 4, 'rgba(26, 18, 12, 0.28)');
      // Bed frame sides
      r(ctx, px + 4, py, 36, 38, '#5c341a');
      // Cozy royal-blue quilt with crisp diagonal stripe accent
      r(ctx, px + 7, py, 30, 31, '#2563eb');
      r(ctx, px + 7, py + 6, 30, 4, '#1d4ed8');
      r(ctx, px + 7, py + 16, 30, 4, '#3b82f6');
      // Little gold-and-cream chess-checkered blanket trim
      for (let i = 0; i < 6; i++) {
        r(ctx, px + 7 + i * 5, py + 25, 5, 5, i % 2 === 0 ? '#facc15' : '#1e3a8a');
      }
      // Carved oak footboard & posts
      r(ctx, px + 3, py + 31, 38, 8, '#4f2d16');
      r(ctx, px + 5, py + 32, 34, 5, '#8c562c');
      r(ctx, px + 3, py + 30, 5, 10, '#6e3f1e');
      r(ctx, px + 36, py + 30, 5, 10, '#6e3f1e');
      break;
    }

    case 'N': {
      // Bedside Nightstand with warm glowing lamp & mini alarm clock
      r(ctx, px, py, s, s, '#dfb680');
      r(ctx, px + 7, py + 36, 30, 4, 'rgba(26, 18, 12, 0.24)');
      // Nightstand cabinet
      r(ctx, px + 7, py + 16, 30, 22, '#5c341a');
      r(ctx, px + 9, py + 18, 26, 18, '#965d32');
      r(ctx, px + 9, py + 18, 26, 3, '#c48650');
      r(ctx, px + 11, py + 25, 22, 8, '#7d4a25'); // drawer
      r(ctx, px + 20, py + 28, 4, 2, '#facc15'); // brass knob
      // Cozy bedside lamp on left side of stand
      r(ctx, px + 13, py + 12, 4, 6, '#78350f');
      r(ctx, px + 9, py + 4, 12, 9, '#fef08a');
      r(ctx, px + 11, py + 5, 8, 6, '#fef9c3');
      // Tiny red alarm clock on right side
      r(ctx, px + 25, py + 11, 8, 7, '#dc2626');
      r(ctx, px + 27, py + 13, 4, 3, '#ffffff');
      break;
    }

    case 'v': {
      // Kid's Bedroom TV + Retro Game Console & Controllers (classic 90s kid room!)
      r(ctx, px, py, s, s, '#dfb680');
      r(ctx, px, py, s, 4, 'rgba(30, 22, 16, 0.16)');
      // Low TV stand
      r(ctx, px + 6, py + 22, 32, 8, '#4a3525');
      // Small bedroom CRT TV
      r(ctx, px + 8, py + 4, 28, 20, '#2c3545');
      r(ctx, px + 11, py + 7, 22, 13, tick % 60 < 30 ? '#38bdf8' : '#34d399');
      r(ctx, px + 15, py + 10, 6, 5, '#fef08a');
      r(ctx, px + 23, py + 12, 6, 5, '#f8fafc');
      // Retro 90s grey cartridge console sitting on the floor in front!
      r(ctx, px + 11, py + 31, 22, 10, '#64748b');
      r(ctx, px + 13, py + 32, 18, 7, '#cbd5e1');
      r(ctx, px + 16, py + 33, 12, 3, '#7c3aed'); // purple game cartridge
      r(ctx, px + 14, py + 37, 3, 2, '#ef4444'); // power LED
      // Tiny controller resting beside console
      r(ctx, px + 34, py + 34, 6, 4, '#334155');
      break;
    }

    case 'X': {
      // Kid's Bedroom Computer Desk (Retro 90s Beige PC Monitor & Keyboard!)
      r(ctx, px, py, s, s, '#dfb680');
      r(ctx, px, py, s, 4, 'rgba(30, 22, 16, 0.16)');
      // Wooden study desk
      r(ctx, px + 3, py + 17, 38, 23, '#5c381e');
      r(ctx, px + 5, py + 19, 34, 15, '#9e6638');
      r(ctx, px + 5, py + 19, 34, 2, '#c98e59');
      // Beige CRT monitor
      r(ctx, px + 10, py + 3, 24, 18, '#94a3b8');
      r(ctx, px + 11, py + 4, 22, 15, '#e2e8f0');
      r(ctx, px + 14, py + 6, 16, 10, '#1e3a8a');
      r(ctx, px + 16, py + 8, 9, 2, '#93c5fd');
      r(ctx, px + 16, py + 11, 12, 2, '#38bdf8');
      // Keyboard & mouse on desk
      r(ctx, px + 10, py + 24, 18, 6, '#e2e8f0');
      r(ctx, px + 12, py + 25, 14, 4, '#94a3b8');
      r(ctx, px + 31, py + 25, 5, 5, '#cbd5e1');
      break;
    }

    case 'h': {
      // Kid's Toy Chest & Board-Game Box
      r(ctx, px, py, s, s, '#dfb680');
      r(ctx, px + 5, py + 35, 34, 4, 'rgba(26, 18, 12, 0.25)');
      // Painted red-and-oak toy trunk
      r(ctx, px + 5, py + 12, 34, 25, '#5c2818');
      r(ctx, px + 7, py + 14, 30, 8, '#dc2626'); // hinged lid
      r(ctx, px + 7, py + 23, 30, 12, '#b91c1c'); // trunk body
      r(ctx, px + 7, py + 21, 30, 2, '#facc15'); // brass trim band
      r(ctx, px + 19, py + 20, 6, 5, '#fde047'); // golden clasp
      // Little wooden toy block & plush pawn peeking on top
      r(ctx, px + 11, py + 6, 8, 8, '#38bdf8');
      r(ctx, px + 13, py + 8, 4, 4, '#fef08a');
      r(ctx, px + 24, py + 7, 7, 7, '#f8fafc');
      break;
    }

    case 'O': {
      // Sunlit Interior Wall Window (automatically starry at night!)
      r(ctx, px, py, s, s, '#3d4b61');
      r(ctx, px, py + 6, s, s - 16, '#f2ead6');
      r(ctx, px, py + s - 10, s, 10, '#8c6443');
      r(ctx, px, py + s - 12, s, 2, '#c99c6e');
      // Window wooden frame
      r(ctx, px + 5, py + 7, 34, 25, '#5c381e');
      r(ctx, px + 8, py + 10, 28, 19, isNight ? '#16254a' : '#7dd3fc');
      if (isNight) {
        r(ctx, px + 13, py + 13, 3, 3, '#fef08a');
        r(ctx, px + 28, py + 16, 2, 2, '#ffffff');
        r(ctx, px + 21, py + 12, 2, 2, '#e2e8f0');
      } else {
        // Fluffy cloud & sunlit glint
        r(ctx, px + 11, py + 13, 10, 4, '#f0f9ff');
        r(ctx, px + 23, py + 19, 9, 4, '#e0f2fe');
      }
      // Windowpanes crossbars & soft side curtains
      r(ctx, px + 21, py + 10, 2, 19, '#8c562c');
      r(ctx, px + 8, py + 18, 28, 2, '#8c562c');
      r(ctx, px + 7, py + 9, 5, 20, '#fef3c7');
      r(ctx, px + 32, py + 9, 5, 20, '#fef3c7');
      r(ctx, px + 4, py + 31, 36, 3, '#c48650'); // windowsill
      break;
    }

    case 'a': {
      // Framed Wall Art / Chess Poster mounted right on the interior wall!
      r(ctx, px, py, s, s, '#3d4b61');
      r(ctx, px, py + 6, s, s - 16, '#f2ead6');
      r(ctx, px, py + s - 10, s, 10, '#8c6443');
      r(ctx, px, py + s - 12, s, 2, '#c99c6e');
      // Gilt wooden frame
      r(ctx, px + 6, py + 8, 32, 24, '#5c381e');
      r(ctx, px + 8, py + 10, 28, 20, '#eab308');
      if (tx % 2 === 0) {
        // Scenic Board Town Coastline & Meadow Landscape painting
        r(ctx, px + 10, py + 12, 24, 9, '#60a5fa');
        r(ctx, px + 10, py + 21, 24, 7, '#22c55e');
        r(ctx, px + 26, py + 14, 5, 5, '#fef08a'); // sun
        r(ctx, px + 13, py + 18, 8, 6, '#dc2626'); // little red cottage roof
      } else {
        // Royal Gold-and-Navy Chess Knight Poster
        r(ctx, px + 10, py + 12, 24, 16, '#1e3a8a');
        r(ctx, px + 17, py + 14, 10, 12, '#fef3c7');
        r(ctx, px + 15, py + 24, 14, 3, '#facc15');
        r(ctx, px + 19, py + 16, 3, 3, '#1e293b');
      }
      break;
    }

    case 'q': {
      // Wall Pendulum Clock mounted on the interior wall (live swinging brass pendulum!)
      r(ctx, px, py, s, s, '#3d4b61');
      r(ctx, px, py + 6, s, s - 16, '#f2ead6');
      r(ctx, px, py + s - 10, s, 10, '#8c6443');
      r(ctx, px, py + s - 12, s, 2, '#c99c6e');
      // Mahogany clock casing
      r(ctx, px + 11, py + 6, 22, 32, '#4a2511');
      r(ctx, px + 13, py + 8, 18, 28, '#7c3f1c');
      // Round ivory clock face
      r(ctx, px + 15, py + 10, 14, 12, '#fffdf5');
      r(ctx, px + 21, py + 12, 2, 5, '#1e293b'); // minute hand
      r(ctx, px + 21, py + 16, 5, 2, '#dc2626'); // hour hand
      // Glass pendulum window with swinging brass bob
      r(ctx, px + 16, py + 24, 12, 10, '#1f2937');
      const pendX = px + 20 + Math.round(Math.sin(tick * 0.09) * 3);
      r(ctx, pendX + 1, py + 24, 1, 6, '#eab308');
      r(ctx, pendX, py + 29, 4, 4, '#facc15');
      break;
    }

    case '[':
    case '=':
    case ']': {
      // Plush 3-Tile Family Living Room Couch viewed from BEHIND in 3/4 RPG perspective (facing NORTH toward the TV!)
      r(ctx, px, py, s, s, '#d45050');
      const leftPad = ch === '[' ? 3 : 0;
      const rightPad = ch === ']' ? 3 : 0;
      const totalW = s - leftPad - rightPad;

      // Soft floor shadow behind/beneath the back of the sofa
      r(ctx, px + leftPad, py + 37, totalW, 4, 'rgba(20, 12, 12, 0.30)');
      // Wooden rear sofa feet on outer corners
      if (ch === '[') {
        r(ctx, px + 6, py + 35, 5, 5, '#4a2b14');
        r(ctx, px + 7, py + 35, 2, 3, '#734522');
      }
      if (ch === ']') {
        r(ctx, px + s - 11, py + 35, 5, 5, '#4a2b14');
        r(ctx, px + s - 10, py + 35, 2, 3, '#734522');
      }

      // 1. NORTH SIDE (closest to TV): Recessed seat cushions peeking over the tall backrest
      const seatLeft = ch === '[' ? 10 : 0;
      const seatRight = ch === ']' ? 10 : 0;
      const seatW = s - seatLeft - seatRight;
      r(ctx, px + seatLeft, py + 6, seatW, 10, '#123b2a');
      r(ctx, px + seatLeft, py + 8, seatW, 7, '#297a58');
      r(ctx, px + seatLeft, py + 8, seatW, 2, '#3d9e75'); // Front cushion edge facing TV
      r(ctx, px + seatLeft, py + 13, seatW, 2, '#154230'); // Shadow cast by tall backrest onto seat
      if (ch === '=') {
        r(ctx, px, py + 8, 2, 7, '#123b2a');
        r(ctx, px + s - 2, py + 8, 2, 7, '#123b2a');
      }

      // Cozy mustard throw pillow tucked into the left seat corner facing the TV
      if (ch === '[') {
        r(ctx, px + 12, py + 7, 11, 8, '#b45309');
        r(ctx, px + 13, py + 8, 9, 6, '#facc15');
        r(ctx, px + 14, py + 9, 6, 2, '#fef08a');
      }

      // 2. SIDE ARMRESTS extending NORTHWARD toward the coffee table & TV
      if (ch === '[') {
        r(ctx, px + 2, py + 5, 10, 31, '#0f3324');
        r(ctx, px + 4, py + 6, 6, 10, '#2d8560');
        r(ctx, px + 5, py + 7, 4, 4, '#52b88d'); // Rolled armrest top pointing north
      }
      if (ch === ']') {
        r(ctx, px + s - 12, py + 5, 10, 31, '#0f3324');
        r(ctx, px + s - 10, py + 6, 6, 10, '#2d8560');
        r(ctx, px + s - 9, py + 7, 4, 4, '#52b88d'); // Rolled armrest top pointing north
      }

      // 3. SOUTH SIDE (facing camera): Tall, smooth, solid BACKREST of the couch!
      const backLeft = ch === '[' ? 4 : 0;
      const backRight = ch === ']' ? 4 : 0;
      const backW = s - backLeft - backRight;
      // Crisp top contour separating backrest from recessed seat behind it
      r(ctx, px + backLeft, py + 14, backW, 2, '#0f3324');
      // Sunlit rounded top crest of the backrest
      r(ctx, px + backLeft, py + 16, backW, 5, '#34966d');
      r(
        ctx,
        px + backLeft + (ch === '[' ? 2 : 0),
        py + 16,
        backW - (ch === '[' ? 2 : 0) - (ch === ']' ? 2 : 0),
        2,
        '#5bc297'
      );
      // Tall flat upholstered vertical back panel of the sofa
      r(ctx, px + backLeft, py + 21, backW, 12, '#1f6347');
      r(ctx, px + backLeft, py + 21, backW, 2, '#184f38'); // Crease shadow below rolled top crest
      r(ctx, px + backLeft, py + 31, backW, 2, '#14422f'); // Bottom bevel shadow above wood rail
      // Subtle stitched back-panel seams
      if (ch === '=') {
        r(ctx, px, py + 16, 2, 17, '#164733');
        r(ctx, px + s - 2, py + 16, 2, 17, '#164733');
      }
      // Solid mahogany wood base rail along the bottom rear edge
      r(ctx, px + backLeft, py + 33, backW, 3, '#4a2b14');
      r(ctx, px + backLeft, py + 33, backW, 1, '#734522');
      break;
    }

    case 's': {
      // Cozy Walnut Coffee Table on living room rug (with teacup & Chessoto magazine!)
      r(ctx, px, py, s, s, '#d45050');
      r(ctx, px + 5, py + 34, 34, 4, 'rgba(20, 12, 12, 0.25)');
      // Table legs
      r(ctx, px + 6, py + 29, 4, 7, '#4a2b14');
      r(ctx, px + 34, py + 29, 4, 7, '#4a2b14');
      // Polished walnut tabletop
      r(ctx, px + 4, py + 10, 36, 22, '#4f2f18');
      r(ctx, px + 6, py + 12, 32, 17, '#965e33');
      r(ctx, px + 6, py + 12, 32, 3, '#c48650');
      // Open Chessoto Weekly magazine & warm mug
      r(ctx, px + 10, py + 16, 12, 9, '#fffdf5');
      r(ctx, px + 12, py + 18, 8, 2, '#2563eb');
      r(ctx, px + 12, py + 21, 6, 2, '#64748b');
      r(ctx, px + 27, py + 17, 6, 6, '#f8fafc');
      r(ctx, px + 28, py + 18, 4, 3, '#92400e'); // cocoa/tea
      break;
    }

    case 'e': {
      // Vintage Cream Family Refrigerator with kid's chess magnets!
      r(ctx, px, py, s, s, '#dfb680');
      r(ctx, px, py, s, 4, 'rgba(30, 22, 16, 0.16)');
      r(ctx, px + 6, py + 3, 32, 38, '#64748b');
      r(ctx, px + 8, py + 5, 28, 12, '#f8fafc'); // freezer door
      r(ctx, px + 8, py + 19, 28, 20, '#f1f5f9'); // fridge door
      // Chrome handles
      r(ctx, px + 31, py + 8, 2, 7, '#94a3b8');
      r(ctx, px + 31, py + 22, 2, 10, '#94a3b8');
      // Colorful kid's drawing & magnets stuck on fridge!
      r(ctx, px + 12, py + 22, 10, 9, '#fef9c3');
      r(ctx, px + 14, py + 24, 6, 4, '#2563eb');
      r(ctx, px + 24, py + 23, 3, 3, '#ef4444');
      r(ctx, px + 24, py + 28, 3, 3, '#22c55e');
      break;
    }

    case 'Y': {
      // Kitchen Counter & Stove with simmering copper kettle
      r(ctx, px, py, s, s, '#dfb680');
      r(ctx, px, py, s, 4, 'rgba(30, 22, 16, 0.16)');
      // Cabinet base
      r(ctx, px + 1, py + 10, s - 2, 31, '#5c381e');
      r(ctx, px + 3, py + 12, s - 6, 15, '#cbd5e1'); // stovetop surface
      r(ctx, px + 3, py + 28, s - 6, 11, '#8c5a32'); // oven front
      r(ctx, px + 8, py + 31, 28, 6, '#1e293b'); // oven window
      // Two stove burners
      r(ctx, px + 7, py + 15, 11, 9, '#334155');
      r(ctx, px + 25, py + 15, 11, 9, '#334155');
      // Copper tea kettle with tiny rising steam puff!
      r(ctx, px + 9, py + 13, 8, 8, '#d97706');
      r(ctx, px + 11, py + 11, 4, 3, '#f59e0b');
      const steamY = py + 8 - ((tick * 0.25) % 6);
      r(ctx, px + 12, steamY, 3, 3, 'rgba(255,255,255,0.75)');
      break;
    }

    case 'Z': {
      // Kitchen Counter & Stainless Sink with dish towel
      r(ctx, px, py, s, s, '#dfb680');
      r(ctx, px, py, s, 4, 'rgba(30, 22, 16, 0.16)');
      r(ctx, px + 1, py + 10, s - 2, 31, '#5c381e');
      r(ctx, px + 3, py + 12, s - 6, 15, '#e2e8f0'); // marble countertop
      r(ctx, px + 3, py + 28, s - 6, 11, '#9c683b'); // cabinet doors
      // Sink basin & chrome faucet
      r(ctx, px + 9, py + 14, 24, 11, '#64748b');
      r(ctx, px + 11, py + 16, 20, 7, '#bae6fd');
      r(ctx, px + 20, py + 10, 3, 6, '#cbd5e1');
      // Hanging red gingham dish towel on cabinet front
      r(ctx, px + 14, py + 30, 8, 8, '#ef4444');
      r(ctx, px + 16, py + 32, 4, 4, '#fecaca');
      break;
    }

    case 'p': {
      // Bedroom Solo Practice Chess Desk & Stool (with miniature pieces ready to play!)
      r(ctx, px, py, s, s, '#d45050'); // sits neatly on bedroom rug
      // Cozy wooden stool tucked in front
      r(ctx, px + 15, py + 33, 14, 8, '#4a2b14');
      r(ctx, px + 17, py + 34, 10, 5, '#c4834b');
      // Walnut study desk
      r(ctx, px + 3, py + 5, 38, 29, '#4a2b14');
      r(ctx, px + 5, py + 7, 34, 24, '#8f5930');
      r(ctx, px + 5, py + 7, 34, 2, '#b87c4a');
      // Crisp 4x4 inlaid chessboard on top
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 4; col++) {
          r(
            ctx,
            px + 10 + col * 6,
            py + 10 + row * 4.5,
            6,
            4.5,
            (row + col) % 2 === 0 ? '#faf2dc' : '#2f6944'
          );
        }
      }
      // Miniature dark & light chess pieces standing on the board
      r(ctx, px + 12, py + 10, 3, 4, '#1b202b');
      r(ctx, px + 24, py + 10, 3, 4, '#1b202b');
      r(ctx, px + 18, py + 23, 3, 4, '#ffffff');
      r(ctx, px + 30, py + 23, 3, 4, '#ffffff');
      // Warm gold desk lamp glint on corner
      r(ctx, px + 6, py + 9, 3, 3, '#fde047');
      break;
    }

    case 'k': {
      // Classic wooden bookshelf packed with colorful chess books (grounded on wood floor!)
      r(ctx, px, py, s, s, '#dfb680');
      r(ctx, px, py, s, 4, 'rgba(30, 22, 16, 0.16)');
      r(ctx, px + 3, py + 4, 38, 36, '#5c381e');
      r(ctx, px + 6, py + 7, 32, 12, '#2d1c10');
      r(ctx, px + 6, py + 22, 32, 12, '#2d1c10');
      // Colorful book spines on top shelf
      r(ctx, px + 7, py + 9, 5, 10, '#d9483b');
      r(ctx, px + 13, py + 8, 5, 11, '#2b6cb0');
      r(ctx, px + 19, py + 9, 4, 10, '#eab308');
      r(ctx, px + 24, py + 8, 6, 11, '#2f855a');
      r(ctx, px + 31, py + 9, 6, 10, '#805ad5');
      // Colorful book spines on lower shelf
      r(ctx, px + 8, py + 24, 6, 10, '#38a169');
      r(ctx, px + 15, py + 23, 5, 11, '#dd6b20');
      r(ctx, px + 21, py + 24, 6, 10, '#3182ce');
      r(ctx, px + 28, py + 23, 8, 11, '#e53e3e');
      break;
    }

    case 'o': {
      // Iconic Kanto indoor potted leafy plant!
      r(ctx, px, py, s, s, '#dfb680');
      r(ctx, px + 12, py + 27, 20, 13, '#7c3a1d');
      r(ctx, px + 10, py + 25, 24, 5, '#b85c30');
      r(ctx, px + 14, py + 29, 16, 8, '#a04d28');
      // Lush green foliage
      r(ctx, px + 9, py + 11, 26, 15, '#1f6132');
      r(ctx, px + 12, py + 7, 20, 16, '#349448');
      r(ctx, px + 15, py + 9, 8, 6, '#70cc66');
      r(ctx, px + 23, py + 12, 6, 5, '#70cc66');
      break;
    }

    case 'U': {
      // Kanto 1F Staircase going UP to 2F Bedroom!
      r(ctx, px, py, s, s, '#5c381e');
      for (let i = 0; i < 5; i++) {
        const sy = py + 4 + i * 7;
        r(ctx, px + 5, sy, 34, 5, i % 2 === 0 ? '#d9ab73' : '#c9975e');
        r(ctx, px + 5, sy + 5, 34, 2, '#7d4f28');
      }
      // Side banisters & subtle UP arrow badge
      r(ctx, px + 2, py + 2, 4, 40, '#8f5930');
      r(ctx, px + 38, py + 2, 4, 40, '#8f5930');
      r(ctx, px + 19, py + 8, 6, 3, '#fff5d6');
      r(ctx, px + 17, py + 11, 10, 3, '#fff5d6');
      break;
    }

    case 'd': {
      // Kanto 2F Staircase going DOWN to 1F Living Room!
      r(ctx, px, py, s, s, '#26180e');
      for (let i = 0; i < 5; i++) {
        const sy = py + 6 + i * 7;
        const shade = 165 - i * 18;
        r(ctx, px + 5, sy, 34, 5, `rgb(${shade}, ${Math.round(shade * 0.72)}, ${Math.round(shade * 0.44)})`);
        r(ctx, px + 5, sy + 5, 34, 2, '#3d2412');
      }
      r(ctx, px + 2, py + 2, 4, 40, '#8f5930');
      r(ctx, px + 38, py + 2, 4, 40, '#8f5930');
      r(ctx, px + 17, py + 28, 10, 3, '#fff5d6');
      r(ctx, px + 19, py + 31, 6, 3, '#fff5d6');
      break;
    }

    case 'z': {
      // Wall-mounted Pawn Valley Tactics School green chalkboard with chalk chess diagrams
      r(ctx, px, py, s, s, '#3d4b61');
      r(ctx, px, py + 6, s, s - 16, '#f2ead6');
      r(ctx, px, py + s - 10, s, 10, '#8c6443');
      r(ctx, px, py + s - 12, s, 2, '#c99c6e');
      const connL = left === 'z';
      const connR = right === 'z';
      const bx = connL ? px : px + 3;
      const bw = s - (connL ? 0 : 3) - (connR ? 0 : 3);
      r(ctx, bx, py + 7, bw, 27, '#5c381e');
      r(ctx, bx + (connL ? 0 : 3), py + 10, bw - (connL ? 0 : 3) - (connR ? 0 : 3), 20, '#1e4d34');
      // Crisp white chalk notation lines & knight-fork arrow diagram
      if (tx % 2 === 0) {
        r(ctx, px + 8, py + 13, 18, 2, '#e6f5ec');
        r(ctx, px + 8, py + 18, 24, 2, '#c7e8d4');
        r(ctx, px + 12, py + 23, 14, 2, '#facc15');
      } else {
        // Tiny chalk chessboard grid sketch
        for (let rr = 0; rr < 3; rr++) {
          for (let cc = 0; cc < 3; cc++) {
            r(ctx, px + 11 + cc * 5, py + 12 + rr * 5, 4, 4, (rr + cc) % 2 === 0 ? '#d8f3e3' : '#2d6e4a');
          }
        }
        r(ctx, px + 29, py + 14, 7, 2, '#fde047');
        r(ctx, px + 29, py + 19, 9, 2, '#ffffff');
      }
      // Wooden chalk ledge
      r(ctx, bx, py + 31, bw, 4, '#a87042');
      r(ctx, px + 14, py + 30, 6, 2, '#ffffff');
      r(ctx, px + 24, py + 30, 5, 2, '#fde047');
      break;
    }

    case 'y': {
      // Golden Championship Trophy Display Case (grounded cleanly on hardwood floor!)
      r(ctx, px, py, s, s, '#dfb680');
      r(ctx, px, py, s, 4, 'rgba(30, 22, 16, 0.16)');
      r(ctx, px + 4, py + 36, 36, 4, 'rgba(20, 14, 10, 0.22)');
      r(ctx, px + 4, py + 4, 36, 35, '#4a2e1a');
      r(ctx, px + 6, py + 31, 32, 6, '#7a4b26'); // mahogany cabinet base
      r(ctx, px + 7, py + 7, 30, 24, '#c7e9f5');
      r(ctx, px + 9, py + 9, 7, 20, '#e6f7fc'); // glass sheen
      // Gleaming gold trophy cup inside
      r(ctx, px + 16, py + 10, 12, 9, '#eab308');
      r(ctx, px + 13, py + 11, 3, 5, '#facc15');
      r(ctx, px + 28, py + 11, 3, 5, '#facc15');
      r(ctx, px + 18, py + 11, 4, 6, '#fef08a');
      r(ctx, px + 20, py + 19, 4, 5, '#ca8a04');
      r(ctx, px + 15, py + 24, 14, 4, '#78350f');
      break;
    }

    case 'j': {
      // Prof. Rook's Lab Glass-Domed Showcase Chess Set Table
      r(ctx, px, py, s, s, '#396e52');
      r(ctx, px + 3, py + 7, 38, 32, '#2d3b4e');
      r(ctx, px + 5, py + 9, 34, 26, '#cbd5e1');
      // Velvet pedestal cushion
      r(ctx, px + 10, py + 16, 24, 15, '#991b1b');
      r(ctx, px + 12, py + 18, 20, 11, '#dc2626');
      // Miniature gleaming King piece under dome
      const pieceCol = tx % 3 === 0 ? '#faf3e0' : tx % 3 === 1 ? '#1e293b' : '#facc15';
      r(ctx, px + 19, py + 13, 6, 12, pieceCol);
      r(ctx, px + 17, py + 23, 10, 3, pieceCol);
      // Shimmering glass dome highlight
      r(ctx, px + 11, py + 11, 22, 2, 'rgba(224, 247, 255, 0.85)');
      r(ctx, px + 11, py + 11, 3, 14, 'rgba(224, 247, 255, 0.65)');
      break;
    }

    case 'l': {
      // Ornate Village Street Lamp (glows warmly at dusk & night!)
      const isLit = isNight;
      r(ctx, px + 15, py + 36, 14, 5, 'rgba(16, 28, 20, 0.30)');
      // Wrought-iron base & slim post
      r(ctx, px + 17, py + 33, 10, 6, '#1f2937');
      r(ctx, px + 20, py + 13, 4, 22, '#2b3547');
      r(ctx, px + 21, py + 14, 1, 20, '#64748b');
      // Lantern cap & glass housing
      r(ctx, px + 14, py + 4, 16, 4, '#1f2937');
      r(ctx, px + 18, py + 1, 8, 3, '#334155');
      r(ctx, px + 15, py + 8, 14, 9, '#1f2937');
      r(ctx, px + 17, py + 9, 10, 7, isLit ? '#fde047' : '#d8edf7');
      if (isLit) {
        r(ctx, px + 19, py + 10, 6, 5, '#ffffff');
      }
      r(ctx, px + 15, py + 17, 14, 2, '#334155');
      break;
    }

    case 'n': {
      // Cozy Wooden Park / Club Spectator Bench (adapts cleanly to outdoor grass or indoor floor!)
      const indoors = [up, down, left, right].some((t) => t === '_' || t === 'x' || t === 'u' || t === '#');
      if (indoors) {
        const useCheck = [up, down, left, right].some((t) => t === 'x');
        r(ctx, px, py, s, s, useCheck ? ((tx + ty) % 2 === 0 ? '#f5ebd6' : '#396e52') : '#dfb680');
      }
      r(ctx, px + 5, py + 34, 34, 5, 'rgba(18, 24, 20, 0.25)');
      // Wrought-iron legs
      r(ctx, px + 7, py + 26, 4, 10, '#1f2937');
      r(ctx, px + 33, py + 26, 4, 10, '#1f2937');
      // Backrest slats
      r(ctx, px + 4, py + 10, 36, 10, '#4f2d16');
      r(ctx, px + 6, py + 11, 32, 3, '#b87642');
      r(ctx, px + 6, py + 16, 32, 3, '#9c5f31');
      // Seat slat
      r(ctx, px + 3, py + 21, 38, 8, '#4f2d16');
      r(ctx, px + 5, py + 22, 34, 5, '#c98750');
      r(ctx, px + 5, py + 22, 34, 2, '#e3a872');
      break;
    }

    case 'i': {
      // Classic Village Mailbox Post next to Home & Jon's House
      r(ctx, px + 14, py + 36, 16, 4, 'rgba(18, 32, 22, 0.25)');
      r(ctx, px + 19, py + 22, 6, 16, '#6e4526');
      r(ctx, px + 21, py + 22, 2, 15, '#9c673b');
      // Curved metal mailbox body + red flag
      r(ctx, px + 10, py + 9, 24, 15, '#1e293b');
      r(ctx, px + 12, py + 11, 20, 11, '#dbeafe');
      r(ctx, px + 12, py + 11, 20, 3, '#ffffff');
      r(ctx, px + 14, py + 15, 10, 4, '#2563eb'); // mail slot emblem
      r(ctx, px + 29, py + 8, 3, 9, '#dc2626'); // raised red mailbox flag
      r(ctx, px + 29, py + 8, 6, 3, '#ef4444');
      break;
    }

    case '|': {
      // Walkable Coastal Wooden Pier / Dock extending over shimmering sapphire water!
      r(ctx, px, py, s, s, '#2e86d4');
      const shimmer = Math.floor((tick * 0.06 + ty * 2 + tx) % 10);
      r(ctx, px + 2, py + 6 + shimmer, 6, 2, '#8dd6ff');
      r(ctx, px + 36, py + 26 - shimmer, 6, 2, '#8dd6ff');
      // Timber support pilings beneath pier
      r(ctx, px + 5, py + 2, 5, s - 4, '#4a2c16');
      r(ctx, px + 34, py + 2, 5, s - 4, '#4a2c16');
      // Sun-bleached cedar pier decking planks
      r(ctx, px + 6, py, s - 12, s, '#8f6038');
      for (let pyOff = 2; pyOff < s; pyOff += 8) {
        r(ctx, px + 7, py + pyOff, s - 14, 6, '#c7925c');
        r(ctx, px + 7, py + pyOff, s - 14, 2, '#e0b07a');
        r(ctx, px + 7, py + pyOff + 6, s - 14, 2, '#694222');
      }
      // Corner bollard post if southern end of pier
      if (down === 'w') {
        r(ctx, px + 8, py + 32, 7, 8, '#543318');
        r(ctx, px + 9, py + 32, 5, 3, '#d4a36a');
        r(ctx, px + 29, py + 32, 7, 8, '#543318');
        r(ctx, px + 30, py + 32, 5, 3, '#d4a36a');
      }
      break;
    }

    case '0': {
      // Glowing Blunder Juice Glass Beverage Cooler (Barnaby's Store)
      r(ctx, px, py, s, s, '#dfb680');
      r(ctx, px, py, s, 4, 'rgba(30, 22, 16, 0.16)');
      r(ctx, px + 4, py + 3, 36, 38, '#1e293b');
      r(ctx, px + 6, py + 5, 32, 5, '#f59e0b'); // glowing header banner
      r(ctx, px + 10, py + 6, 24, 3, '#fffbeb');
      r(ctx, px + 6, py + 11, 32, 26, '#bae6fd'); // illuminated glass display
      // 3 frosty rows of Blunder Juice cans (Citrus, Berry, Mint)
      for (let col = 0; col < 4; col++) {
        r(ctx, px + 9 + col * 7, py + 13, 5, 6, '#f97316');
        r(ctx, px + 9 + col * 7, py + 21, 5, 6, '#ef4444');
        r(ctx, px + 9 + col * 7, py + 29, 5, 6, '#22c55e');
      }
      // Subtle diagonal glass gleam
      r(ctx, px + 8, py + 12, 4, 24, 'rgba(255,255,255,0.45)');
      break;
    }

    case '1': {
      // Stocked General Store Wooden Merchandise Shelf
      r(ctx, px, py, s, s, '#dfb680');
      r(ctx, px, py, s, 4, 'rgba(30, 22, 16, 0.16)');
      r(ctx, px + 3, py + 4, 38, 36, '#5c381e');
      r(ctx, px + 5, py + 7, 34, 12, '#3b2412');
      r(ctx, px + 5, py + 22, 34, 13, '#3b2412');
      // Top shelf: Opening Folios & Travel Chess boxes
      r(ctx, px + 7, py + 9, 8, 10, '#2563eb');
      r(ctx, px + 9, py + 11, 4, 3, '#facc15');
      r(ctx, px + 17, py + 9, 9, 10, '#15803d');
      r(ctx, px + 19, py + 11, 5, 3, '#fde047');
      r(ctx, px + 28, py + 10, 9, 9, '#b91c1c');
      // Lower shelf: White & Black Bracelets + Lucky Trinkets
      r(ctx, px + 8, py + 26, 7, 7, '#f8fafc');
      r(ctx, px + 10, py + 28, 3, 3, '#94a3b8');
      r(ctx, px + 18, py + 26, 7, 7, '#1e293b');
      r(ctx, px + 20, py + 28, 3, 3, '#eab308');
      r(ctx, px + 28, py + 25, 8, 8, '#f59e0b');
      break;
    }

    case '2': {
      // Wall-Mounted Chessoto Regional Map Chart (on Row 0 wall!)
      r(ctx, px, py, s, s, '#3d4b61');
      r(ctx, px, py + 6, s, s - 16, '#f2ead6');
      r(ctx, px, py + s - 10, s, 10, '#8c6443');
      r(ctx, px, py + s - 12, s, 2, '#c99c6e');
      // Brass-pinned parchment & azure peninsula chart
      r(ctx, px + 3, py + 7, 38, 28, '#5c381e');
      r(ctx, px + 5, py + 9, 34, 24, '#3a8fd6');
      // Miniature green Chessoto peninsula + Check Island + red town pins!
      r(ctx, px + 9, py + 12, 24, 15, '#5ec450');
      r(ctx, px + 18, py + 24, 7, 6, '#5ec450');
      r(ctx, px + 10, py + 28, 6, 3, '#5ec450');
      r(ctx, px + 12, py + 23, 3, 3, '#ef4444');
      r(ctx, px + 12, py + 17, 3, 3, '#ef4444');
      r(ctx, px + 24, py + 16, 3, 3, '#facc15');
      r(ctx, px + 29, py + 19, 3, 3, '#ef4444');
      break;
    }

    case '3': {
      // Interactive Tactics & Endgame Puzzle Station Desk (with golden scroll & chess clock!)
      const onRug = [up, down, left, right].some((t) => t === 'u');
      const onCheck = [up, down, left, right].some((t) => t === 'x');
      r(
        ctx,
        px,
        py,
        s,
        s,
        onRug ? '#d45050' : onCheck ? ((tx + ty) % 2 === 0 ? '#f5ebd6' : '#396e52') : '#dfb680'
      );
      r(ctx, px + 4, py + 35, 36, 4, 'rgba(18, 14, 10, 0.28)');
      // Rich mahogany puzzle table
      r(ctx, px + 2, py + 5, 40, 32, '#3d2210');
      r(ctx, px + 4, py + 7, 36, 27, '#875129');
      r(ctx, px + 4, py + 7, 36, 3, '#c4864f');
      // Tournament green-and-ivory 4x4 puzzle board
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 4; col++) {
          r(
            ctx,
            px + 7 + col * 5,
            py + 11 + row * 5,
            5,
            5,
            (row + col) % 2 === 0 ? '#faf2dc' : '#266b43'
          );
        }
      }
      // Golden Puzzle Scroll & Brass Chess Clock on right side of desk!
      r(ctx, px + 29, py + 11, 9, 10, '#facc15');
      r(ctx, px + 31, py + 13, 5, 6, '#fef9c3');
      r(ctx, px + 29, py + 23, 9, 7, '#1e293b');
      r(ctx, px + 30, py + 24, 3, 4, '#ffffff');
      r(ctx, px + 34, py + 24, 3, 4, '#ffffff');
      // Subtle animated golden sparkle indicating playable puzzle station!
      if (Math.floor(tick / 18) % 2 === 0) {
        r(ctx, px + 32, py + 8, 3, 3, '#fef08a');
      }
      break;
    }

    case '4': {
      // Wall-Mounted Harvest Pawn Club Championship Banner (on Row 0 wall!)
      r(ctx, px, py, s, s, '#3d4b61');
      r(ctx, px, py + 6, s, s - 16, '#f2ead6');
      r(ctx, px, py + s - 10, s, 10, '#8c6443');
      r(ctx, px, py + s - 12, s, 2, '#c99c6e');
      // Gold crossbar rod
      r(ctx, px + 8, py + 7, 28, 3, '#eab308');
      // Emerald pennant tapestry
      r(ctx, px + 11, py + 10, 22, 24, '#14532d');
      r(ctx, px + 13, py + 10, 18, 22, '#1f7a44');
      r(ctx, px + 15, py + 32, 14, 4, '#1f7a44');
      // Gold pawn emblem in center
      r(ctx, px + 19, py + 14, 6, 5, '#facc15');
      r(ctx, px + 20, py + 19, 4, 5, '#fde047');
      r(ctx, px + 17, py + 24, 10, 3, '#eab308');
      break;
    }

    case '5': {
      // Classroom Instructor Lectern / Podium (Pawn Valley Tactics School)
      r(ctx, px, py, s, s, '#dfb680');
      r(ctx, px + 8, py + 35, 28, 4, 'rgba(20, 14, 10, 0.25)');
      r(ctx, px + 9, py + 12, 26, 25, '#4f2d16');
      r(ctx, px + 11, py + 14, 22, 21, '#8c552b');
      r(ctx, px + 7, py + 7, 30, 10, '#6e3f1d');
      r(ctx, px + 9, py + 9, 26, 6, '#b87742');
      // Open red-bound tactics manual on lectern
      r(ctx, px + 14, py + 8, 16, 7, '#fffdf5');
      r(ctx, px + 21, py + 8, 2, 7, '#94a3b8');
      break;
    }

    case '6': {
      // Jon's Obsidian Caro-Kann Study Desk & Stacked Opening Binders
      r(ctx, px, py, s, s, '#dfb680');
      r(ctx, px, py, s, 4, 'rgba(30, 22, 16, 0.16)');
      r(ctx, px + 3, py + 7, 38, 32, '#1e293b');
      r(ctx, px + 5, py + 9, 34, 26, '#334155');
      r(ctx, px + 5, py + 9, 34, 3, '#64748b');
      // Sleek dark/ivory Caro-Kann analysis mini-board
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 3; col++) {
          r(ctx, px + 8 + col * 5, py + 14 + row * 5, 5, 5, (row + col) % 2 === 0 ? '#e2e8f0' : '#0f172a');
        }
      }
      // Blue Caro-Kann binder with sticky notes
      r(ctx, px + 26, py + 13, 10, 14, '#1d4ed8');
      r(ctx, px + 28, py + 15, 6, 3, '#fde047');
      r(ctx, px + 28, py + 20, 6, 2, '#93c5fd');
      break;
    }

    case 'E': {
      // Exit doorway doormat
      r(ctx, px, py, s, s, '#d8ae76');
      r(ctx, px + 5, py + 14, 34, 20, '#a83c32');
      r(ctx, px + 9, py + 18, 26, 12, '#f2c15a');
      break;
    }

    default:
      break;
  }
}

interface SpritePalette {
  hair: string;
  hairHi: string;
  skin: string;
  shirt: string;
  shirtShade: string;
  accent: string;
  pants: string;
  shoes: string;
  hat?: string;
  hatHi?: string;
  hatTrim?: string;
  ribbon?: string;
  isFemale?: boolean;
  hasPonytail?: boolean;
  hasSkirt?: boolean;
  hasBackpack?: boolean;
  hasSatchel?: boolean;
  hasGlasses?: boolean;
  hasLabCoat?: boolean;
  hatStyle?: 'cap' | 'sunhat' | 'straw' | 'beret';
}

const SPRITE_PALETTES: Record<SpriteVariant, SpritePalette> = {
  boy: {
    hair: '#4a2b19',
    hairHi: '#78482c',
    skin: '#fcd5b0',
    shirt: '#2864c7',
    shirtShade: '#1a458f',
    accent: '#facc15',
    pants: '#28334a',
    shoes: '#d93636',
    hat: '#d93636',
    hatHi: '#ff6b6b',
    hatTrim: '#f8fafc',
    hasBackpack: true,
    hatStyle: 'cap',
  },
  girl: {
    hair: '#6b341e',
    hairHi: '#a35634',
    skin: '#fdd9b5',
    shirt: '#d93860',
    shirtShade: '#a32143',
    accent: '#fff5d6',
    pants: '#233b6e', // Navy pleated skirt
    shoes: '#e04868',
    hat: '#2e965b',
    hatHi: '#59c983',
    hatTrim: '#f7eed3',
    ribbon: '#f25782',
    isFemale: true,
    hasPonytail: true,
    hasSkirt: true,
    hasSatchel: true,
    hatStyle: 'sunhat',
  },
  dad: {
    hair: '#8d99ae',
    hairHi: '#cbd5e1',
    skin: '#f2c69c',
    shirt: '#475569',
    shirtShade: '#334155',
    accent: '#eab308',
    pants: '#1e293b',
    shoes: '#3b2416',
  },
  mom: {
    hair: '#6b3a24',
    hairHi: '#965739',
    skin: '#fad0a7',
    shirt: '#2f9e66',
    shirtShade: '#1f7047',
    accent: '#fef3c7',
    pants: '#2c5282',
    shoes: '#7a4028',
    ribbon: '#facc15',
    isFemale: true,
    hasSkirt: true,
  },
  jon: {
    hair: '#1e293b',
    hairHi: '#475569',
    skin: '#fad0a7',
    shirt: '#1d594c',
    shirtShade: '#123b32',
    accent: '#38bdf8',
    pants: '#1e242b',
    shoes: '#334155',
    hasBackpack: true,
  },
  elena: {
    hair: '#243045',
    hairHi: '#64748b',
    skin: '#fad0a7',
    shirt: '#3730a3',
    shirtShade: '#251e75',
    accent: '#fde047',
    pants: '#1e1b4b',
    shoes: '#312e81',
    ribbon: '#f59e0b',
    isFemale: true,
    hasPonytail: true,
    hasSkirt: true,
  },
  prof_rook: {
    hair: '#cbd5e1',
    hairHi: '#f8fafc',
    skin: '#f2c69c',
    shirt: '#f1f5f9',
    shirtShade: '#cbd5e1',
    accent: '#991b1b',
    pants: '#334155',
    shoes: '#291d14',
    hasGlasses: true,
    hasLabCoat: true,
  },
  lab_aide: {
    hair: '#5c3a21',
    hairHi: '#8a5936',
    skin: '#f5caa2',
    shirt: '#f8fafc',
    shirtShade: '#cbd5e1',
    accent: '#2563eb',
    pants: '#1e293b',
    shoes: '#1e293b',
    hasGlasses: true,
    hasLabCoat: true,
  },
  instructor_nora: {
    hair: '#6e341c',
    hairHi: '#a35533',
    skin: '#fcd5b0',
    shirt: '#0f766e',
    shirtShade: '#115e59',
    accent: '#fef3c7',
    pants: '#1e3a5f',
    shoes: '#4a2c1a',
    ribbon: '#f59e0b',
    isFemale: true,
    hasPonytail: true,
    hasSkirt: true,
    hasGlasses: true,
  },
  milo: {
    hair: '#54351d',
    hairHi: '#825532',
    skin: '#edb98c',
    shirt: '#4d7c0f',
    shirtShade: '#365314',
    accent: '#fde047',
    pants: '#574230',
    shoes: '#3b2416',
    hat: '#a16207',
    hatHi: '#ca8a04',
    hatTrim: '#3f6212',
    hasBackpack: true,
    hatStyle: 'straw',
  },
  champion_marigold: {
    hair: '#9c4215',
    hairHi: '#d46b28',
    skin: '#f7cca0',
    shirt: '#d97706',
    shirtShade: '#9e5304',
    accent: '#fef3c7',
    pants: '#572408',
    shoes: '#78350f',
    hat: '#eab308',
    hatHi: '#fde047',
    hatTrim: '#fffbeb',
    ribbon: '#dc2626',
    isFemale: true,
    hasPonytail: true,
    hasSkirt: true,
    hatStyle: 'beret',
  },
  coach_arthur: {
    hair: '#cbd5e1',
    hairHi: '#f1f5f9',
    skin: '#f0c49b',
    shirt: '#694e3c',
    shirtShade: '#4a3527',
    accent: '#a78bfa',
    pants: '#27272a',
    shoes: '#1f1612',
  },
  shopkeeper: {
    hair: '#7c2d12',
    hairHi: '#a6411f',
    skin: '#f5c99f',
    shirt: '#1b8a44',
    shirtShade: '#12612e',
    accent: '#ffffff',
    pants: '#3f3f46',
    shoes: '#27272a',
  },
  villager_m: {
    hair: '#4a3222',
    hairHi: '#735038',
    skin: '#f2c59b',
    shirt: '#3b82f6',
    shirtShade: '#2259bd',
    accent: '#dbeafe',
    pants: '#334155',
    shoes: '#1e293b',
  },
  villager_f: {
    hair: '#b45309',
    hairHi: '#de7823',
    skin: '#fad3ad',
    shirt: '#9333ea',
    shirtShade: '#6b1fb5',
    accent: '#f3e8ff',
    pants: '#3b245e',
    shoes: '#6b1fb5',
    isFemale: true,
    hasSkirt: true,
  },
  farmer: {
    hair: '#6b4423',
    hairHi: '#966338',
    skin: '#f0c094',
    shirt: '#b85d19',
    shirtShade: '#87400d',
    accent: '#fde68a',
    pants: '#1e3a8a',
    shoes: '#523018',
    hat: '#deb162',
    hatHi: '#f7d997',
    hatTrim: '#9e4b1c',
    hasBackpack: true,
    hatStyle: 'straw',
  },
  kid: {
    hair: '#3b281c',
    hairHi: '#634532',
    skin: '#fcd5b0',
    shirt: '#ea580c',
    shirtShade: '#b53f04',
    accent: '#fef08a',
    pants: '#1e293b',
    shoes: '#d93636',
  },
};

/**
 * Handcrafted 32-bit GBA FireRed/LeafGreen outlined character sprite.
 * Renders distinct Boy vs Girl silhouettes, directional profiles (up/down/left/right),
 * flowing hair & ponytails, skirts vs pants, hats/caps, backpacks, and crisp stride frames.
 */
function drawFrlgSprite(
  ctx: CanvasRenderingContext2D,
  variant: SpriteVariant,
  px: number,
  py: number,
  facing: Direction,
  walkPhase: number,
  badgeIcon?: boolean,
  label?: string
) {
  const pal = SPRITE_PALETTES[variant];
  const bob = Math.abs(Math.sin(walkPhase)) * 2.5;
  const stride = Math.sin(walkPhase) * 3.5;
  const sway = Math.sin(walkPhase) * 1.8;

  // Ground shadow
  ctx.fillStyle = 'rgba(18, 28, 22, 0.36)';
  ctx.beginPath();
  ctx.ellipse(px + 22, py + 40, 12.5, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const cy = py - 5 - bob;
  const outline = '#1b202b';

  // Trailing ponytail drawn BEHIND head when facing left/right
  if (pal.hasPonytail && (facing === 'left' || facing === 'right')) {
    const tailX = facing === 'left' ? px + 30 : px + 5;
    const ribbonX = facing === 'left' ? px + 29 : px + 11;
    r(ctx, tailX, cy + 9 + sway * 0.4, 9, 13, outline);
    r(ctx, tailX + 1, cy + 10 + sway * 0.4, 7, 11, pal.hair);
    r(ctx, tailX + 2, cy + 11 + sway * 0.4, 3, 7, pal.hairHi);
    if (pal.ribbon) {
      r(ctx, ribbonX, cy + 10, 4, 4, pal.ribbon);
    }
  }

  // Side backpack drawn behind torso when facing left/right
  if (pal.hasBackpack && (facing === 'left' || facing === 'right')) {
    const bpX = facing === 'left' ? px + 28 : px + 8;
    r(ctx, bpX, cy + 19, 8, 13, outline);
    r(ctx, bpX + 1, cy + 20, 6, 11, '#5d7a46');
    r(ctx, bpX + 2, cy + 21, 4, 4, '#88ab6a');
  }

  // LEGS / SKIRT + SHOES
  if (pal.hasSkirt) {
    // Pale legs + white ankle socks + distinct shoes
    r(ctx, px + 14, cy + 33 + stride, 7, 9, outline);
    r(ctx, px + 15, cy + 33 + stride, 5, 4, pal.skin);
    r(ctx, px + 15, cy + 37 + stride, 5, 2, '#f8fafc');
    r(ctx, px + 15, cy + 39 + stride, 5, 2, pal.shoes);

    r(ctx, px + 23, cy + 33 - stride, 7, 9, outline);
    r(ctx, px + 24, cy + 33 - stride, 5, 4, pal.skin);
    r(ctx, px + 24, cy + 37 - stride, 5, 2, '#f8fafc');
    r(ctx, px + 24, cy + 39 - stride, 5, 2, pal.shoes);

    // Flared A-line pleated skirt!
    r(ctx, px + 9, cy + 27, 26, 8, outline);
    r(ctx, px + 11, cy + 28, 22, 6, pal.pants);
    // Skirt pleats & bright hem highlight
    r(ctx, px + 15, cy + 28, 2, 6, '#152445');
    r(ctx, px + 21, cy + 28, 2, 6, '#152445');
    r(ctx, px + 27, cy + 28, 2, 6, '#152445');
    r(ctx, px + 11, cy + 33, 22, 1, pal.accent);
  } else {
    // Pants + crisp sneakers
    r(ctx, px + 13, cy + 31 + stride, 8, 11, outline);
    r(ctx, px + 14, cy + 32 + stride, 6, 6, pal.pants);
    r(ctx, px + 14, cy + 38 + stride, 6, 3, pal.shoes);
    r(ctx, px + 14, cy + 40 + stride, 6, 1, '#f8fafc');

    r(ctx, px + 23, cy + 31 - stride, 8, 11, outline);
    r(ctx, px + 24, cy + 32 - stride, 6, 6, pal.pants);
    r(ctx, px + 24, cy + 38 - stride, 6, 3, pal.shoes);
    r(ctx, px + 24, cy + 40 - stride, 6, 1, '#f8fafc');
  }

  // TORSO / JACKET / CARDIGAN
  const torsoW = pal.isFemale ? 20 : 22;
  const torsoX = Math.round(px + 22 - torsoW / 2);
  r(ctx, torsoX - 1, cy + 18, torsoW + 2, 12, outline);
  r(ctx, torsoX, cy + 19, torsoW, 10, pal.shirt);
  r(ctx, torsoX, cy + 26, torsoW, 3, pal.shirtShade);

  if (facing !== 'up') {
    // Front shirt accent / collar / bow
    if (pal.isFemale) {
      r(ctx, px + 17, cy + 19, 10, 4, pal.accent);
      r(ctx, px + 19, cy + 23, 6, 5, pal.accent);
      if (pal.ribbon) {
        r(ctx, px + 20, cy + 22, 4, 2, pal.hat ?? pal.ribbon);
      }
      if (pal.hasSatchel) {
        r(ctx, px + 14, cy + 19, 2, 9, '#e8c884');
      }
    } else if (pal.hasLabCoat) {
      // Crisp white Federation lab coat with vest/tie underneath
      r(ctx, px + 18, cy + 19, 8, 10, pal.accent);
      r(ctx, px + 21, cy + 19, 2, 9, '#f8fafc');
      r(ctx, px + 16, cy + 19, 2, 10, '#cbd5e1');
      r(ctx, px + 26, cy + 19, 2, 10, '#cbd5e1');
    } else {
      r(ctx, px + 18, cy + 19, 8, 10, '#f8fafc');
      r(ctx, px + 17, cy + 19, 1, 10, pal.accent);
      r(ctx, px + 26, cy + 19, 1, 10, pal.accent);
    }
  } else {
    // Facing UP: show backpack or satchel clearly on the back!
    if (pal.hasBackpack) {
      r(ctx, px + 13, cy + 19, 18, 12, outline);
      r(ctx, px + 14, cy + 20, 16, 10, '#5d7a46');
      r(ctx, px + 15, cy + 21, 14, 4, '#88ab6a');
      r(ctx, px + 18, cy + 25, 8, 4, '#d9b56c');
    } else if (pal.hasSatchel) {
      r(ctx, px + 14, cy + 19, 2, 9, '#e8c884');
      r(ctx, px + 25, cy + 24, 6, 6, outline);
      r(ctx, px + 26, cy + 25, 4, 4, '#f2d9a0');
    }
  }

  // ARMS swinging with stride
  r(ctx, torsoX - 5, cy + 19 - stride * 0.45, 5, 11, outline);
  r(ctx, torsoX - 4, cy + 20 - stride * 0.45, 3, 6, pal.shirt);
  r(ctx, torsoX - 4, cy + 26 - stride * 0.45, 3, 3, pal.skin);

  r(ctx, torsoX + torsoW, cy + 19 + stride * 0.45, 5, 11, outline);
  r(ctx, torsoX + torsoW + 1, cy + 20 + stride * 0.45, 3, 6, pal.shirt);
  r(ctx, torsoX + torsoW + 1, cy + 26 + stride * 0.45, 3, 3, pal.skin);

  // FEMALE LONG HAIR BEHIND FACE (visible when facing down so Girl silhouette is unmistakable!)
  if (pal.isFemale && facing === 'down') {
    r(ctx, px + 7, cy + 8, 30, 15, outline);
    r(ctx, px + 8, cy + 9, 28, 13, pal.hair);
    r(ctx, px + 9, cy + 10, 3, 10, pal.hairHi);
    r(ctx, px + 32, cy + 10, 3, 10, pal.hairHi);
    // Cute side ponytail peeking off to the right!
    if (pal.hasPonytail) {
      r(ctx, px + 34, cy + 11 + sway * 0.3, 6, 10, outline);
      r(ctx, px + 35, cy + 12 + sway * 0.3, 4, 8, pal.hair);
      if (pal.ribbon) {
        r(ctx, px + 33, cy + 11, 3, 3, pal.ribbon);
      }
    }
  }

  // HEAD BASE
  r(ctx, px + 10, cy + 2, 24, 17, outline);
  if (facing === 'up') {
    // Full back-of-head hair (never blank flesh!)
    r(ctx, px + 11, cy + 3, 22, 15, pal.hair);
    r(ctx, px + 14, cy + 5, 14, 3, pal.hairHi);
    if (pal.isFemale) {
      // Long flowing hair hanging over shoulders!
      r(ctx, px + 9, cy + 11, 26, 13, outline);
      r(ctx, px + 10, cy + 11, 24, 12, pal.hair);
      r(ctx, px + 13, cy + 12, 4, 9, pal.hairHi);
      r(ctx, px + 27, cy + 12, 4, 9, pal.hairHi);
      if (pal.hasPonytail) {
        r(ctx, px + 17 + sway * 0.4, cy + 14, 10, 12, outline);
        r(ctx, px + 18 + sway * 0.4, cy + 15, 8, 10, pal.hair);
        r(ctx, px + 20 + sway * 0.4, cy + 16, 3, 6, pal.hairHi);
        if (pal.ribbon) {
          r(ctx, px + 18, cy + 13, 8, 3, pal.ribbon);
        }
      }
    } else {
      // Neckline peek under short hair
      r(ctx, px + 14, cy + 16, 16, 2, pal.skin);
    }
  } else {
    // Face skin
    r(ctx, px + 12, cy + 5, 20, 13, pal.skin);
    // Hair fringe / bangs / side locks
    r(ctx, px + 11, cy + 3, 22, 5, pal.hair);
    r(ctx, px + 14, cy + 4, 12, 2, pal.hairHi);
    if (facing === 'down') {
      r(ctx, px + 11, cy + 7, 3, pal.isFemale ? 11 : 5, pal.hair);
      r(ctx, px + 30, cy + 7, 3, pal.isFemale ? 11 : 5, pal.hair);
      if (pal.isFemale) {
        // Soft curved bangs
        r(ctx, px + 14, cy + 7, 4, 2, pal.hair);
        r(ctx, px + 26, cy + 7, 4, 2, pal.hair);
      } else {
        // Spiky tufts
        r(ctx, px + 15, cy + 7, 2, 2, pal.hair);
        r(ctx, px + 21, cy + 7, 2, 2, pal.hair);
        r(ctx, px + 27, cy + 7, 2, 2, pal.hair);
      }
    } else if (facing === 'left') {
      r(ctx, px + 22, cy + 6, 11, pal.isFemale ? 14 : 9, pal.hair);
      r(ctx, px + 25, cy + 7, 4, 6, pal.hairHi);
    } else {
      r(ctx, px + 11, cy + 6, 11, pal.isFemale ? 14 : 9, pal.hair);
      r(ctx, px + 15, cy + 7, 4, 6, pal.hairHi);
    }
  }

  // HATS (Cap / Sunhat / Straw / Beret)
  if (pal.hat) {
    if (pal.hatStyle === 'sunhat') {
      // Cute FireRed/LeafGreen rounded emerald sunhat with cream band & coral bow!
      r(ctx, px + 7, cy + 3, 30, 6, outline);
      r(ctx, px + 10, cy - 1, 24, 6, outline);
      r(ctx, px + 11, cy + 0, 22, 5, pal.hat);
      r(ctx, px + 14, cy + 1, 14, 2, pal.hatHi ?? pal.hat);
      r(ctx, px + 8, cy + 4, 28, 3, pal.hatTrim ?? '#f7eed3');
      r(ctx, px + 8, cy + 7, 28, 1, pal.hat);
      // Pink bow on side of sunhat
      if (pal.ribbon) {
        const bowX = facing === 'left' ? px + 13 : facing === 'right' ? px + 25 : px + 26;
        r(ctx, bowX, cy + 3, 6, 4, pal.ribbon);
        r(ctx, bowX + 2, cy + 4, 2, 2, '#ffb3c6');
      }
    } else if (pal.hatStyle === 'cap') {
      // Classic Boy baseball cap with directional visor!
      r(ctx, px + 9, cy + 0, 26, 8, outline);
      r(ctx, px + 11, cy + 1, 22, 6, pal.hat);
      r(ctx, px + 14, cy + 2, 14, 2, pal.hatHi ?? pal.hat);
      if (facing === 'down') {
        // White front panel + gold chess emblem + curved visor
        r(ctx, px + 16, cy + 2, 12, 4, pal.hatTrim ?? '#f8fafc');
        r(ctx, px + 20, cy + 3, 4, 2, '#eab308');
        r(ctx, px + 8, cy + 6, 28, 3, outline);
        r(ctx, px + 10, cy + 6, 24, 2, '#b32424');
      } else if (facing === 'left') {
        // Visor sticking out to the left!
        r(ctx, px + 5, cy + 5, 16, 3, outline);
        r(ctx, px + 6, cy + 6, 14, 2, '#b32424');
        r(ctx, px + 11, cy + 2, 6, 3, pal.hatTrim ?? '#f8fafc');
      } else if (facing === 'right') {
        // Visor sticking out to the right!
        r(ctx, px + 23, cy + 5, 16, 3, outline);
        r(ctx, px + 24, cy + 6, 14, 2, '#b32424');
        r(ctx, px + 27, cy + 2, 6, 3, pal.hatTrim ?? '#f8fafc');
      } else {
        // Facing UP: back adjustment strap
        r(ctx, px + 18, cy + 5, 8, 2, pal.hatTrim ?? '#f8fafc');
      }
    } else if (pal.hatStyle === 'straw') {
      r(ctx, px + 6, cy + 3, 32, 5, outline);
      r(ctx, px + 11, cy - 1, 22, 6, outline);
      r(ctx, px + 12, cy + 0, 20, 4, pal.hat);
      r(ctx, px + 7, cy + 4, 30, 3, pal.hatHi ?? pal.hat);
      r(ctx, px + 11, cy + 3, 22, 2, pal.hatTrim ?? '#9e4b1c');
    } else {
      // Champion beret
      r(ctx, px + 9, cy + 0, 26, 7, outline);
      r(ctx, px + 11, cy + 1, 22, 5, pal.hat);
      r(ctx, px + 14, cy + 2, 14, 2, pal.hatHi ?? pal.hat);
      r(ctx, px + 11, cy + 5, 22, 2, pal.hatTrim ?? '#fffbeb');
    }
  }

  // EXPRESSIVE GBA EYES + BLUSH CHEEKS
  if (facing === 'down') {
    r(ctx, px + 15, cy + 11, 3, 4, '#1b202b');
    r(ctx, px + 15, cy + 11, 1, 1, '#ffffff');
    r(ctx, px + 26, cy + 11, 3, 4, '#1b202b');
    r(ctx, px + 26, cy + 11, 1, 1, '#ffffff');
    if (pal.isFemale) {
      // Eyelash flicks & soft rosy cheeks
      r(ctx, px + 14, cy + 11, 1, 1, '#1b202b');
      r(ctx, px + 29, cy + 11, 1, 1, '#1b202b');
      r(ctx, px + 13, cy + 15, 3, 1, '#f5989d');
      r(ctx, px + 28, cy + 15, 3, 1, '#f5989d');
    }
  } else if (facing === 'left') {
    r(ctx, px + 13, cy + 11, 3, 4, '#1b202b');
    r(ctx, px + 13, cy + 11, 1, 1, '#ffffff');
    if (pal.isFemale) {
      r(ctx, px + 12, cy + 15, 3, 1, '#f5989d');
    }
  } else if (facing === 'right') {
    r(ctx, px + 28, cy + 11, 3, 4, '#1b202b');
    r(ctx, px + 28, cy + 11, 1, 1, '#ffffff');
    if (pal.isFemale) {
      r(ctx, px + 29, cy + 15, 3, 1, '#f5989d');
    }
  }

  // Crisp pixel spectacles for Prof. Rook, Aide Leo, and Instructor Nora
  if (pal.hasGlasses && facing !== 'up') {
    if (facing === 'down') {
      r(ctx, px + 13, cy + 10, 7, 1, '#1e293b');
      r(ctx, px + 13, cy + 15, 7, 1, '#1e293b');
      r(ctx, px + 24, cy + 10, 7, 1, '#1e293b');
      r(ctx, px + 24, cy + 15, 7, 1, '#1e293b');
      r(ctx, px + 20, cy + 12, 4, 1, '#1e293b');
    } else if (facing === 'left') {
      r(ctx, px + 11, cy + 10, 7, 1, '#1e293b');
      r(ctx, px + 11, cy + 15, 7, 1, '#1e293b');
      r(ctx, px + 18, cy + 12, 5, 1, '#1e293b');
    } else {
      r(ctx, px + 26, cy + 10, 7, 1, '#1e293b');
      r(ctx, px + 26, cy + 15, 7, 1, '#1e293b');
      r(ctx, px + 21, cy + 12, 5, 1, '#1e293b');
    }
  }

  // Gold crown crest above Town Champion
  if (badgeIcon) {
    r(ctx, px + 15, cy - 9, 14, 6, outline);
    r(ctx, px + 16, cy - 8, 12, 4, '#fbbf24');
    r(ctx, px + 16, cy - 11, 3, 3, '#fef08a');
    r(ctx, px + 21, cy - 12, 3, 4, '#fef08a');
    r(ctx, px + 25, cy - 11, 3, 3, '#fef08a');
  }

  if (label) {
    ctx.font = '700 9px "Silkscreen", monospace';
    const textWidth = ctx.measureText(label).width;
    const boxW = Math.ceil(textWidth + 10);
    const boxX = Math.round(px + 22 - boxW / 2);
    const boxY = Math.round(cy - (badgeIcon ? 26 : 16));
    ctx.fillStyle = '#2b3548';
    ctx.fillRect(boxX - 1, boxY - 1, boxW + 2, 15);
    ctx.fillStyle = '#f8f9fc';
    ctx.fillRect(boxX, boxY, boxW, 13);
    ctx.fillStyle = '#202838';
    ctx.textAlign = 'center';
    ctx.fillText(label, px + 22, boxY + 9.5);
  }
}

export const OverworldCanvas: React.FC<OverworldCanvasProps> = ({
  mapId,
  playerX,
  playerY,
  playerFacing,
  playerGender,
  isMoving,
  npcs,
  collectibles,
  timeOfDay,
  weather,
  defeatedNpcs,
  onTileTap,
  onHoldDirectionChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const visualPosRef = useRef({ x: playerX, y: playerY, mapId });
  const npcVisualPosRef = useRef<Map<string, { x: number; y: number }>>(new Map());
  const particlesRef = useRef<Particle[]>([]);
  const cameraRef = useRef({ x: 0, y: 0 });
  const scaleRef = useRef(0.76);
  const pointerHeldRef = useRef(false);
  const tickRef = useRef(0);

  // Store latest reactive props in a ref so the 60fps requestAnimationFrame loop
  // never restarts or resets animations when the player takes a step
  const latestPropsRef = useRef({
    mapId,
    playerX,
    playerY,
    playerFacing,
    playerGender,
    isMoving,
    npcs,
    collectibles,
    timeOfDay,
    weather,
    defeatedNpcs,
  });
  latestPropsRef.current = {
    mapId,
    playerX,
    playerY,
    playerFacing,
    playerGender,
    isMoving,
    npcs,
    collectibles,
    timeOfDay,
    weather,
    defeatedNpcs,
  };

  useEffect(() => {
    if (visualPosRef.current.mapId !== mapId) {
      visualPosRef.current = { x: playerX, y: playerY, mapId };
      npcVisualPosRef.current.clear();
    }
  }, [mapId, playerX, playerY]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;

    if (particlesRef.current.length === 0) {
      for (let i = 0; i < 90; i++) {
        particlesRef.current.push({
          x: Math.random() * 1000,
          y: Math.random() * 700,
          vx: -1.5,
          vy: 6,
          size: 2 + Math.random() * 2,
          alpha: 0.45 + Math.random() * 0.45,
        });
      }
    }

    const posMod = (val: number, span: number) => ((val % span) + span) % span;

    const render = () => {
      tickRef.current += 1;
      const tick = tickRef.current;
      const {
        mapId: curMapId,
        playerX: curPlayerX,
        playerY: curPlayerY,
        playerFacing: curFacing,
        playerGender: curGender,
        isMoving: curMoving,
        npcs: curNpcs,
        collectibles: curCollectibles,
        timeOfDay: curTimeOfDay,
        weather: curWeather,
        defeatedNpcs: curDefeatedNpcs,
      } = latestPropsRef.current;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const cssW = Math.max(240, Math.floor(rect.width));
      const cssH = Math.max(180, Math.floor(rect.height));

      if (canvas.width !== Math.floor(cssW * dpr) || canvas.height !== Math.floor(cssH * dpr)) {
        canvas.width = Math.floor(cssW * dpr);
        canvas.height = Math.floor(cssH * dpr);
      }

      const map = GAME_MAPS[curMapId];
      const mapW = map.rows[0].length * TILE_SIZE;
      const mapH = map.rows.length * TILE_SIZE;

      // Compact handheld zoom: fit entire interior rooms even on narrow 9:16 phones & show wider outdoor vistas
      const worldScale = map.isInterior
        ? Math.max(0.54, Math.min(0.86, (cssW - 8) / mapW, (cssH - 8) / mapH))
        : cssW < 480
          ? 0.72
          : 0.78;

      const viewW = cssW / worldScale;
      const viewH = cssH / worldScale;

      ctx.setTransform(dpr * worldScale, 0, 0, dpr * worldScale, 0, 0);
      ctx.imageSmoothingEnabled = false;

      // Smooth GBA stride interpolation for player
      const lerp = 0.3;
      visualPosRef.current.x += (curPlayerX - visualPosRef.current.x) * lerp;
      visualPosRef.current.y += (curPlayerY - visualPosRef.current.y) * lerp;
      if (Math.abs(curPlayerX - visualPosRef.current.x) < 0.01) visualPosRef.current.x = curPlayerX;
      if (Math.abs(curPlayerY - visualPosRef.current.y) < 0.01) visualPosRef.current.y = curPlayerY;

      let camX = visualPosRef.current.x * TILE_SIZE + TILE_SIZE / 2 - viewW / 2;
      let camY = visualPosRef.current.y * TILE_SIZE + TILE_SIZE / 2 - viewH / 2;

      if (mapW <= viewW) camX = -(viewW - mapW) / 2;
      else camX = Math.max(0, Math.min(mapW - viewW, camX));

      if (mapH <= viewH) camY = -(viewH - mapH) / 2;
      else camY = Math.max(0, Math.min(mapH - viewH, camY));

      cameraRef.current = { x: camX, y: camY };
      scaleRef.current = worldScale;

      ctx.fillStyle = map.isInterior ? '#141820' : '#1b4728';
      ctx.fillRect(0, 0, viewW, viewH);

      const isNight = curTimeOfDay === 'night';
      const isSnowing = !map.isInterior && curWeather === 'snow';

      for (let ty = 0; ty < map.rows.length; ty++) {
        const row = map.rows[ty];
        for (let tx = 0; tx < row.length; tx++) {
          const px = Math.round(tx * TILE_SIZE - camX);
          const py = Math.round(ty * TILE_SIZE - camY);
          if (px + TILE_SIZE < 0 || py + TILE_SIZE < 0 || px > viewW || py > viewH) continue;
          drawFrlgTile(ctx, map.rows, row[tx], tx, ty, px, py, tick, isNight, isSnowing);
        }
      }

      // Classic shiny ground pickups: loose Opening Pages, Chess Study Books, & Treasures
      for (const col of curCollectibles) {
        const cx = Math.round(col.x * TILE_SIZE - camX);
        const cy = Math.round(col.y * TILE_SIZE - camY);
        const pulse = Math.sin(tick * 0.12) * 1.5;
        if (col.itemId === 'opening_page') {
          // Fluttering cream parchment Opening Page with mini chess diagram & gold glint
          const pyOff = Math.round(pulse * 0.5);
          r(ctx, cx + 13, cy + 12 + pyOff, 18, 21, '#1b202b');
          r(ctx, cx + 15, cy + 14 + pyOff, 14, 17, '#fbf4df');
          r(ctx, cx + 25, cy + 14 + pyOff, 4, 4, '#d9c698');
          // Mini 2x2 chess diagram on the parchment
          r(ctx, cx + 17, cy + 16 + pyOff, 4, 4, '#4f7a53');
          r(ctx, cx + 21, cy + 16 + pyOff, 4, 4, '#e6d3ad');
          r(ctx, cx + 17, cy + 20 + pyOff, 4, 4, '#e6d3ad');
          r(ctx, cx + 21, cy + 20 + pyOff, 4, 4, '#4f7a53');
          r(ctx, cx + 17, cy + 26 + pyOff, 10, 2, '#9c7844');
          r(ctx, cx + 20, cy + 6 - pulse, 4, 4, '#fde047');
        } else if (
          col.itemId === 'tactics_book' ||
          col.itemId === 'puzzle_book' ||
          col.itemId === 'endgame_book' ||
          col.itemId === 'chess_book'
        ) {
          // Distinct colored hardcover Chess Study Book resting on the ground
          const cover =
            col.itemId === 'tactics_book'
              ? '#dc2626'
              : col.itemId === 'puzzle_book'
                ? '#2563eb'
                : '#257a49';
          const spine =
            col.itemId === 'tactics_book'
              ? '#7f1d1d'
              : col.itemId === 'puzzle_book'
                ? '#1e3a8a'
                : '#14532d';
          r(ctx, cx + 11, cy + 14 + pulse * 0.4, 22, 17, '#1b202b');
          r(ctx, cx + 13, cy + 16 + pulse * 0.4, 18, 13, cover);
          r(ctx, cx + 13, cy + 16 + pulse * 0.4, 4, 13, spine);
          r(ctx, cx + 18, cy + 18 + pulse * 0.4, 11, 8, '#fef3c7');
          r(ctx, cx + 20, cy + 20 + pulse * 0.4, 7, 2, '#b45309');
          r(ctx, cx + 20, cy + 23 + pulse * 0.4, 5, 2, '#b45309');
          r(ctx, cx + 20, cy + 8 - pulse, 4, 4, '#fde047');
        } else {
          r(ctx, cx + 13, cy + 16 + pulse * 0.4, 18, 15, '#1b202b');
          r(ctx, cx + 15, cy + 18 + pulse * 0.4, 14, 11, '#f59e0b');
          r(ctx, cx + 17, cy + 19 + pulse * 0.4, 10, 4, '#fef08a');
          r(ctx, cx + 20, cy + 10 - pulse, 4, 4, '#ffffff');
        }
      }

      const entities: Array<{ y: number; draw: () => void }> = [];

      // Smoothly interpolate wandering NPCs across tiles with animated footsteps
      for (const npc of curNpcs) {
        let vis = npcVisualPosRef.current.get(npc.id);
        if (!vis) {
          vis = { x: npc.x, y: npc.y };
          npcVisualPosRef.current.set(npc.id, vis);
        }
        vis.x += (npc.x - vis.x) * 0.2;
        vis.y += (npc.y - vis.y) * 0.2;
        if (Math.abs(npc.x - vis.x) < 0.01) vis.x = npc.x;
        if (Math.abs(npc.y - vis.y) < 0.01) vis.y = npc.y;

        const npcDist = Math.hypot(npc.x - vis.x, npc.y - vis.y);
        const npcWalkPhase = npcDist > 0.03 ? tick * 0.28 : 0;
        const drawX = Math.round(vis.x * TILE_SIZE - camX);
        const drawY = Math.round(vis.y * TILE_SIZE - camY);

        entities.push({
          y: vis.y,
          draw: () => {
            const beaten = curDefeatedNpcs.includes(npc.id);
            const tag = npc.isChampion
              ? `${npc.name} ★`
              : beaten && npc.isChessPlayer
                ? `${npc.name} ✓`
                : npc.name;
            drawFrlgSprite(ctx, npc.sprite, drawX, drawY, npc.facing, npcWalkPhase, npc.isChampion, tag);
          },
        });
      }

      const distMoved = Math.hypot(
        curPlayerX - visualPosRef.current.x,
        curPlayerY - visualPosRef.current.y
      );
      const walkPhase = curMoving || distMoved > 0.04 ? tick * 0.3 : 0;

      entities.push({
        y: visualPosRef.current.y,
        draw: () => {
          const px = Math.round(visualPosRef.current.x * TILE_SIZE - camX);
          const py = Math.round(visualPosRef.current.y * TILE_SIZE - camY);
          drawFrlgSprite(ctx, curGender, px, py, curFacing, walkPhase);
        },
      });

      entities.sort((a, b) => a.y - b.y);
      entities.forEach((e) => e.draw());

      // Day/Night, World-Space Butterflies / Fireflies & Weather Atmosphere Pass
      if (!map.isInterior) {
        // Living outdoor wildlife anchored smoothly in WORLD coordinates (never glitches when walking!)
        if (curWeather === 'sunny' || curWeather === 'overcast') {
          if (curTimeOfDay === 'night') {
            for (let i = 0; i < 14; i++) {
              const worldFx = posMod(
                i * 197 + tick * 0.35 + Math.sin(tick * 0.025 + i * 2.1) * 34,
                mapW
              );
              const worldFy = posMod(
                i * 149 + Math.cos(tick * 0.03 + i * 1.7) * 28,
                mapH
              );
              const fx = Math.round(worldFx - camX);
              const fy = Math.round(worldFy - camY);
              if (fx < -8 || fy < -8 || fx > viewW + 8 || fy > viewH + 8) continue;
              const glow = 0.35 + 0.55 * Math.abs(Math.sin(tick * 0.055 + i));
              ctx.fillStyle = `rgba(255, 240, 120, ${glow})`;
              ctx.fillRect(fx, fy, 3, 3);
            }
          } else {
            for (let i = 0; i < 6; i++) {
              const anchorX = ((i * 223 + 110) % Math.max(120, mapW - 80)) + 40;
              const anchorY = ((i * 157 + 90) % Math.max(120, mapH - 80)) + 40;
              const worldBx = anchorX + Math.sin(tick * 0.018 + i * 1.9) * 52 + Math.cos(tick * 0.032 + i) * 14;
              const worldBy = anchorY + Math.cos(tick * 0.022 + i * 2.4) * 38 + Math.sin(tick * 0.045 + i) * 10;
              const bx = Math.round(worldBx - camX);
              const by = Math.round(worldBy - camY);
              if (bx < -12 || by < -12 || bx > viewW + 12 || by > viewH + 12) continue;
              const flap = Math.floor(tick / 9 + i) % 2 === 0;
              const wingColor = i % 3 === 0 ? '#ffe566' : i % 3 === 1 ? '#f48fb1' : '#80deea';
              ctx.fillStyle = '#1b202b';
              ctx.fillRect(bx, by, 2, 3);
              ctx.fillStyle = wingColor;
              if (flap) {
                ctx.fillRect(bx - 3, by - 1, 3, 3);
                ctx.fillRect(bx + 2, by - 1, 3, 3);
              } else {
                ctx.fillRect(bx - 2, by + 1, 2, 2);
                ctx.fillRect(bx + 2, by + 1, 2, 2);
              }
            }
          }
        }

        if (curTimeOfDay === 'morning') {
          ctx.fillStyle = 'rgba(255, 210, 130, 0.10)';
          ctx.fillRect(0, 0, viewW, viewH);
        } else if (curTimeOfDay === 'dusk') {
          ctx.fillStyle = 'rgba(235, 118, 60, 0.22)';
          ctx.fillRect(0, 0, viewW, viewH);
        } else if (curTimeOfDay === 'night') {
          ctx.fillStyle = 'rgba(14, 24, 54, 0.44)';
          ctx.fillRect(0, 0, viewW, viewH);
          const pCenterX = visualPosRef.current.x * TILE_SIZE + TILE_SIZE / 2 - camX;
          const pCenterY = visualPosRef.current.y * TILE_SIZE + TILE_SIZE / 2 - camY;
          const grad = ctx.createRadialGradient(pCenterX, pCenterY, 16, pCenterX, pCenterY, 165);
          grad.addColorStop(0, 'rgba(255, 224, 150, 0.18)');
          grad.addColorStop(1, 'rgba(255, 224, 150, 0)');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, viewW, viewH);
        }

        // Warm glowing amber lantern pools around every outdoor street lamp ('l') at dusk & night!
        if (curTimeOfDay === 'dusk' || curTimeOfDay === 'night') {
          const lampAlpha = curTimeOfDay === 'night' ? 0.34 : 0.2;
          for (let ty = 0; ty < map.rows.length; ty++) {
            const row = map.rows[ty];
            for (let tx = 0; tx < row.length; tx++) {
              if (row[tx] === 'l') {
                const lx = tx * TILE_SIZE + TILE_SIZE / 2 - camX;
                const ly = ty * TILE_SIZE + 12 - camY;
                if (lx < -80 || ly < -80 || lx > viewW + 80 || ly > viewH + 80) continue;
                const lGrad = ctx.createRadialGradient(lx, ly, 4, lx, ly, 76);
                lGrad.addColorStop(0, `rgba(255, 232, 130, ${lampAlpha})`);
                lGrad.addColorStop(0.5, `rgba(255, 198, 84, ${lampAlpha * 0.45})`);
                lGrad.addColorStop(1, 'rgba(255, 180, 60, 0)');
                ctx.fillStyle = lGrad;
                ctx.fillRect(lx - 78, ly - 78, 156, 156);
              }
            }
          }
        }

        if (curWeather === 'overcast') {
          ctx.fillStyle = 'rgba(72, 92, 110, 0.15)';
          ctx.fillRect(0, 0, viewW, viewH);
        } else if (curWeather === 'light_rain' || curWeather === 'thunderstorm') {
          ctx.fillStyle =
            curWeather === 'thunderstorm' ? 'rgba(16, 28, 48, 0.26)' : 'rgba(28, 52, 78, 0.14)';
          ctx.fillRect(0, 0, viewW, viewH);
          ctx.strokeStyle = 'rgba(190, 228, 255, 0.58)';
          ctx.lineWidth = 1.5;
          for (const p of particlesRef.current) {
            p.x -= curWeather === 'thunderstorm' ? 3.2 : 1.8;
            p.y += curWeather === 'thunderstorm' ? 11 : 7.5;
            if (p.y > viewH) {
              p.y = -10;
              p.x = Math.random() * (viewW + 160);
            }
            if (p.x < -20) p.x = viewW + 20;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x - 4, p.y + 12);
            ctx.stroke();
          }
          if (curWeather === 'thunderstorm' && tick % 260 > 254) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
            ctx.fillRect(0, 0, viewW, viewH);
          }
        } else if (curWeather === 'snow') {
          for (const p of particlesRef.current) {
            p.x += Math.sin(tick * 0.02 + p.size) * 0.7 - 0.3;
            p.y += 1.1 + p.size * 0.25;
            if (p.y > viewH) {
              p.y = -8;
              p.x = Math.random() * viewW;
            }
            if (p.x < 0) p.x = viewW;
            if (p.x > viewW) p.x = 0;
            ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha})`;
            ctx.fillRect(p.x, p.y, p.size + 1, p.size + 1);
          }
        }
      }

      animId = window.requestAnimationFrame(render);
    };

    animId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(animId);
  }, []);

  const computeDirFromPointer = (clientX: number, clientY: number): { dir: Direction; tx: number; ty: number } | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const scale = scaleRef.current || 1;
    const worldX = (clientX - rect.left) / scale + cameraRef.current.x;
    const worldY = (clientY - rect.top) / scale + cameraRef.current.y;
    const tx = Math.floor(worldX / TILE_SIZE);
    const ty = Math.floor(worldY / TILE_SIZE);
    const dx = tx - playerX;
    const dy = ty - playerY;
    const dir: Direction =
      Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 'right' : 'left') : dy >= 0 ? 'down' : 'up';
    return { dir, tx, ty };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const info = computeDirFromPointer(e.clientX, e.clientY);
    if (!info) return;
    pointerHeldRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);

    const manhattan = Math.abs(info.tx - playerX) + Math.abs(info.ty - playerY);
    if (manhattan <= 1) {
      onTileTap(info.tx, info.ty);
      // If tapping an adjacent walkable tile and holding, also allow continuous walk!
      if (manhattan === 1) {
        onHoldDirectionChange?.(info.dir);
      }
      return;
    }

    onHoldDirectionChange?.(info.dir);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!pointerHeldRef.current) return;
    const info = computeDirFromPointer(e.clientX, e.clientY);
    if (info) {
      onHoldDirectionChange?.(info.dir);
    }
  };

  const stopHold = () => {
    if (pointerHeldRef.current) {
      pointerHeldRef.current = false;
      onHoldDirectionChange?.(null);
    }
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={stopHold}
      onPointerCancel={stopHold}
      onPointerLeave={stopHold}
      className="pixel-canvas block w-full h-full cursor-pointer touch-none"
      aria-label="Chessoto overworld screen"
    />
  );
};
