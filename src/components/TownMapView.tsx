import React from 'react';
import type { SaveState } from '../game/types';
import { REGIONAL_BADGES } from '../game/rating';
import { REGIONAL_LEADERBOARD_ROSTER, REGIONAL_MAP_NODES, type RegionMapNode } from '../game/worldData';

interface TownMapViewProps {
  save: SaveState;
  selectedNodeId: string;
  onSelectNode: (id: string) => void;
}

const W = 320;
const H = 200;

function toSvgCoords(node: RegionMapNode): { x: number; y: number } {
  return {
    x: Math.round(node.xPercent * 3.2),
    y: Math.round(node.yPercent * 2.0),
  };
}

function getCurrentRegionNodeId(currentMap: SaveState['currentMap']): string {
  if (
    currentMap === 'board_town' ||
    currentMap === 'home_interior' ||
    currentMap === 'home_bedroom' ||
    currentMap === 'jons_house' ||
    currentMap === 'board_town_lab'
  ) {
    return 'board_town';
  }
  if (currentMap === 'route_1') return 'route_1';
  if (
    currentMap === 'pawn_valley' ||
    currentMap === 'pawn_valley_club' ||
    currentMap === 'pawn_valley_shop' ||
    currentMap === 'pawn_valley_school'
  ) {
    return 'pawn_valley';
  }
  return 'board_town';
}

function buildRoutePath(a: RegionMapNode, b: RegionMapNode): { d: string; isSea: boolean; isBridge?: boolean } {
  const p1 = toSvgCoords(a);
  const p2 = toSvgCoords(b);
  const pair = [a.id, b.id].sort().join('::');

  if (pair === 'board_town::check_island') {
    return { d: `M ${p1.x} ${p1.y} L ${p2.x} ${p2.y}`, isSea: true };
  }
  if (pair === 'castle_grove::check_island') {
    return { d: `M ${p1.x} ${p1.y} L ${p1.x} ${p2.y} L ${p2.x} ${p2.y}`, isSea: true };
  }
  if (pair === 'championship::pawn_valley') {
    const pv = a.id === 'pawn_valley' ? p1 : p2;
    const ch = a.id === 'championship' ? p1 : p2;
    return { d: `M ${pv.x} ${pv.y} L ${ch.x} ${pv.y} L ${ch.x} ${ch.y}`, isSea: false };
  }
  if (pair === 'dusk_hollow::knight_harbor') {
    const kh = a.id === 'knight_harbor' ? p1 : p2;
    const dh = a.id === 'dusk_hollow' ? p1 : p2;
    return { d: `M ${kh.x} ${kh.y} L ${dh.x} ${kh.y} L ${dh.x} ${dh.y}`, isSea: false };
  }
  if (pair === 'castle_grove::dusk_hollow') {
    const dh = a.id === 'dusk_hollow' ? p1 : p2;
    const cg = a.id === 'castle_grove' ? p1 : p2;
    return {
      d: `M ${dh.x} ${dh.y} L ${dh.x} 136 L 222 136 L 222 ${cg.y} L ${cg.x} ${cg.y}`,
      isSea: false,
      isBridge: true,
    };
  }
  if (pair === 'castle_grove::queen_city') {
    const qc = a.id === 'queen_city' ? p1 : p2;
    const cg = a.id === 'castle_grove' ? p1 : p2;
    return {
      d: `M ${qc.x} ${qc.y} L 142 ${qc.y} L 142 ${cg.y} L ${cg.x} ${cg.y}`,
      isSea: false,
    };
  }
  if (pair === 'bishop_bay::castle_grove') {
    const bb = a.id === 'bishop_bay' ? p1 : p2;
    const cg = a.id === 'castle_grove' ? p1 : p2;
    return {
      d: `M ${bb.x} ${bb.y} L ${bb.x} ${cg.y} L ${cg.x} ${cg.y}`,
      isSea: false,
    };
  }

  if (p1.x === p2.x || p1.y === p2.y) {
    return { d: `M ${p1.x} ${p1.y} L ${p2.x} ${p2.y}`, isSea: false };
  }
  return { d: `M ${p1.x} ${p1.y} L ${p2.x} ${p1.y} L ${p2.x} ${p2.y}`, isSea: false };
}

const NODE_LABELS: Record<
  string,
  { text: string; dx: number; dy: number; anchor: 'start' | 'middle' | 'end' }
> = {
  championship: { text: 'GM PLATEAU', dx: 4, dy: -12, anchor: 'middle' },
  rook_ridge: { text: 'ROOK RIDGE', dx: 0, dy: -12, anchor: 'middle' },
  pawn_valley: { text: 'PAWN VALLEY', dx: 10, dy: 3, anchor: 'start' },
  route_1: { text: 'RTE 1', dx: 9, dy: 3, anchor: 'start' },
  board_town: { text: 'BOARD TOWN', dx: 10, dy: 3, anchor: 'start' },
  check_island: { text: 'CHECK ISLAND', dx: 11, dy: 4, anchor: 'start' },
  knight_harbor: { text: 'KNIGHT HARBOR', dx: 0, dy: -12, anchor: 'middle' },
  queen_city: { text: 'QUEEN CITY', dx: -11, dy: 3, anchor: 'end' },
  dusk_hollow: { text: 'DUSK HOLLOW', dx: 0, dy: -12, anchor: 'middle' },
  bishop_bay: { text: 'BISHOP BAY', dx: 11, dy: 3, anchor: 'start' },
  castle_grove: { text: 'CASTLE GROVE', dx: 11, dy: 3, anchor: 'start' },
};

// Handcrafted decorative pixel pine clusters (x, y)
const FOREST_CLUSTERS: Array<[number, number]> = [
  [65, 112],
  [71, 117],
  [64, 125],
  [68, 74],
  [74, 80],
  [62, 82],
  [116, 66],
  [124, 62],
  [131, 69],
  [152, 72],
  [159, 66],
  [214, 71],
  [222, 66],
  [229, 73],
  [268, 68],
  [275, 76],
  [266, 108],
  [273, 114],
  [152, 142],
  [158, 148],
  [184, 149],
  [118, 116],
  [125, 122],
];

// Handcrafted stepped mountain peaks (x, y, snowy?)
const MOUNTAIN_PEAKS: Array<[number, number, boolean]> = [
  [30, 38, true],
  [44, 34, true],
  [58, 40, true],
  [74, 35, false],
  [98, 42, false],
  [112, 38, false],
  [134, 42, false],
  [154, 38, false],
  [24, 72, false],
  [50, 74, false],
  [234, 44, false],
];

export const TownMapView: React.FC<TownMapViewProps> = ({ save, selectedNodeId, onSelectNode }) => {
  const currentRegionNodeId = getCurrentRegionNodeId(save.currentMap);
  const selectedIndex = Math.max(
    0,
    REGIONAL_MAP_NODES.findIndex((n) => n.id === selectedNodeId)
  );
  const selectedNode = REGIONAL_MAP_NODES[selectedIndex] ?? REGIONAL_MAP_NODES[0];

  const isNodeDiscovered = (node: RegionMapNode): boolean =>
    Boolean(node.mapId && save.discoveredMaps.includes(node.mapId));

  const selectedBadge = selectedNode.badgeNumber
    ? REGIONAL_BADGES.find((b) => b.id === selectedNode.badgeNumber)
    : undefined;
  const selectedBadgeEarned = selectedBadge ? save.badges.includes(selectedBadge.id) : false;

  const selectedChampion = selectedNode.badgeNumber
    ? selectedNode.id === 'pawn_valley'
      ? { name: 'Marigold', rating: save.npcRatings['club_champ_marigold'] ?? 200 }
      : REGIONAL_LEADERBOARD_ROSTER.find((r) => r.town.startsWith(selectedNode.name))
    : undefined;

  const handleStep = (delta: number) => {
    const nextIdx = (selectedIndex + delta + REGIONAL_MAP_NODES.length) % REGIONAL_MAP_NODES.length;
    onSelectNode(REGIONAL_MAP_NODES[nextIdx].id);
  };

  // Deduplicated route edges
  const routeEdges: Array<{ a: RegionMapNode; b: RegionMapNode }> = [];
  for (const node of REGIONAL_MAP_NODES) {
    for (const targetId of node.connections) {
      const target = REGIONAL_MAP_NODES.find((n) => n.id === targetId);
      if (!target || node.id > target.id) continue;
      routeEdges.push({ a: node, b: target });
    }
  }

  return (
    <div className="space-y-3">
      {/* Map Frame Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#202838]">
        <span className="font-display tracking-wide">
          CHESSOTO REGION ATLAS · 9 TOWNS · 8 BADGE CLUBS
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleStep(-1)}
            className="rpg-btn px-2 py-0.5 font-display text-[10px] cursor-pointer whitespace-nowrap"
          >
            ◀ PREV
          </button>
          <button
            type="button"
            onClick={() => onSelectNode(currentRegionNodeId)}
            className="rpg-btn px-2 py-0.5 font-display text-[10px] cursor-pointer whitespace-nowrap"
          >
            LOCATE ME
          </button>
          <button
            type="button"
            onClick={() => handleStep(1)}
            className="rpg-btn px-2 py-0.5 font-display text-[10px] cursor-pointer whitespace-nowrap"
          >
            NEXT ▶
          </button>
        </div>
      </div>

      {/* Illustrated 32-bit Retro Region Cartography */}
      <div className="relative w-full aspect-[16/10] bg-[#2a73bf] border-4 border-[#1e2736] shadow-[inset_0_0_0_2px_#59a9eb] overflow-hidden select-none">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full h-full block"
          role="img"
          aria-label="Chessoto Region Town Map"
        >
          {/* 1. Deep Ocean Base & Subtle Bathymetry Bands */}
          <rect x="0" y="0" width={W} height={H} fill="#2b75c2" />
          <rect x="0" y="0" width={W} height="30" fill="#2466ad" opacity="0.55" />
          <rect x="0" y="170" width={W} height="30" fill="#2466ad" opacity="0.45" />

          {/* Nautical Chart Grid Lines */}
          <g stroke="#4ca0e6" strokeWidth="0.6" opacity="0.38">
            {[32, 64, 96, 128, 160, 192, 224, 256, 288].map((gx) => (
              <line key={`gx-${gx}`} x1={gx} y1="0" x2={gx} y2={H} />
            ))}
            {[25, 50, 75, 100, 125, 150, 175].map((gy) => (
              <line key={`gy-${gy}`} x1="0" y1={gy} x2={W} y2={gy} />
            ))}
          </g>

          {/* Subtle Open-Sea Pixel Wave Ripples */}
          <g fill="#73c2fa" opacity="0.42">
            {[
              [16, 146],
              [34, 168],
              [18, 184],
              [122, 186],
              [240, 176],
              [274, 154],
              [296, 140],
              [294, 42],
              [262, 18],
              [140, 14],
              [206, 182],
              [44, 156],
            ].map(([wx, wy], i) => (
              <g key={`wave-${i}`}>
                <rect x={wx} y={wy} width="8" height="1.5" />
                <rect x={wx + 3} y={wy + 2.5} width="5" height="1.2" />
              </g>
            ))}
          </g>

          {/* 2. Shallow Coastal Shelf Halo (Peninsula + Check Island + Atolls) */}
          <path
            d="M 14 34 L 40 24 L 112 24 L 166 28 L 246 26 L 288 46 L 296 106 L 280 138 L 254 146 L 234 134 L 222 146 L 226 174 L 194 182 L 142 182 L 128 162 L 106 160 L 60 160 L 42 142 L 18 118 L 14 64 Z"
            fill="#479fe3"
          />
          <path
            d="M 56 162 L 110 162 L 112 192 L 54 192 Z"
            fill="#479fe3"
          />
          {/* Tiny Southern Sea Islets Shelf */}
          <rect x="116" y="170" width="14" height="10" rx="2" fill="#479fe3" />
          <rect x="136" y="176" width="10" height="8" rx="2" fill="#479fe3" />

          {/* 3. White Surf Foam Coastline Rim */}
          <path
            d="M 20 38 L 44 29 L 110 29 L 166 33 L 242 31 L 281 50 L 289 104 L 274 133 L 252 139 L 236 126 L 216 140 L 219 169 L 192 176 L 146 176 L 132 155 L 108 153 L 64 153 L 48 136 L 24 114 L 20 66 Z"
            fill="#bfeaff"
          />
          <path
            d="M 62 166 L 104 166 L 106 187 L 60 187 Z"
            fill="#bfeaff"
          />

          {/* 4. Sandy Coastal Shore Base */}
          <path
            d="M 23 40 L 46 32 L 109 32 L 166 36 L 240 34 L 278 52 L 286 103 L 271 130 L 250 135 L 235 122 L 212 138 L 215 166 L 190 173 L 148 173 L 135 152 L 109 150 L 66 150 L 50 134 L 27 112 L 23 67 Z"
            fill="#ead494"
            stroke="#366335"
            strokeWidth="1.2"
          />

          {/* 5. Main Lush Emerald Landmass */}
          <path
            d="M 26 42 L 48 35 L 109 35 L 166 39 L 238 37 L 274 54 L 282 101 L 268 126 L 248 130 L 235 117 L 208 135 L 211 163 L 188 169 L 151 169 L 138 148 L 108 145 L 69 145 L 54 130 L 31 110 L 26 68 Z"
            fill="#5ec450"
          />

          {/* Sunlit Meadow Lowland Patches */}
          <path
            d="M 66 94 L 138 84 L 180 104 L 146 138 L 76 138 Z"
            fill="#74d662"
            opacity="0.7"
          />
          <path
            d="M 188 50 L 262 56 L 266 106 L 198 116 Z"
            fill="#6ed15c"
            opacity="0.55"
          />

          {/* 6. Western Highlands & Grandmaster Plateau Escarpment */}
          <path
            d="M 26 42 L 48 35 L 116 35 L 148 44 L 132 62 L 96 68 L 62 74 L 54 96 L 31 106 L 26 68 Z"
            fill="#98a866"
          />
          <path
            d="M 28 43 L 49 37 L 94 37 L 82 58 L 54 64 L 29 66 Z"
            fill="#b5a27d"
            opacity="0.85"
          />

          {/* 7. Winding Northern Canal & Central River into Bishop Bay */}
          <path
            d="M 192 38 L 192 54 L 205 68 L 205 112 L 192 126 L 198 138"
            fill="none"
            stroke="#3a94de"
            strokeWidth="4.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M 192 38 L 192 54 L 205 68 L 205 112 L 192 126 L 198 138"
            fill="none"
            stroke="#87d2fc"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* 8. Check Island (Southwest Sea) + Scenic Sea Islets */}
          <path
            d="M 65 168 L 101 168 L 103 185 L 63 185 Z"
            fill="#ead494"
            stroke="#366335"
            strokeWidth="1.1"
          />
          <path d="M 68 171 L 98 171 L 99 182 L 67 182 Z" fill="#5ec450" />
          {/* Check Island southern cliff ridge */}
          <path d="M 69 178 L 80 173 L 94 179 L 97 182 L 68 182 Z" fill="#8f785a" />

          {/* Tiny Sea Islets */}
          <rect x="119" y="172" width="8" height="5" fill="#ead494" stroke="#366335" strokeWidth="0.7" />
          <rect x="120" y="173" width="6" height="3" fill="#5ec450" />
          <rect x="138" y="178" width="6" height="4" fill="#ead494" stroke="#366335" strokeWidth="0.7" />

          {/* 9. Handcrafted Mountain Peaks */}
          {MOUNTAIN_PEAKS.map(([mx, my, snowy], i) => (
            <g key={`mtn-${i}`}>
              <polygon points={`${mx - 7},${my + 6} ${mx},${my - 5} ${mx + 7},${my + 6}`} fill="#786348" />
              <polygon points={`${mx - 5},${my + 6} ${mx},${my - 4} ${mx + 1},${my + 6}`} fill="#9c8666" />
              {snowy && (
                <polygon points={`${mx - 2.5},${my} ${mx},${my - 5} ${mx + 2.5},${my}`} fill="#f4f8fc" />
              )}
            </g>
          ))}

          {/* 10. Handcrafted Pine Forest Clusters */}
          {FOREST_CLUSTERS.map(([fx, fy], i) => (
            <g key={`tree-${i}`}>
              <rect x={fx - 1} y={fy + 3} width="2" height="2" fill="#5e3d20" />
              <polygon points={`${fx - 4},${fy + 3} ${fx},${fy - 4} ${fx + 4},${fy + 3}`} fill="#28692c" />
              <polygon points={`${fx - 3},${fy + 1} ${fx},${fy - 4} ${fx + 1},${fy + 1}`} fill="#3b943e" />
            </g>
          ))}

          {/* 11. Orthogonal Regional Route Network (Land Roads, Coastal Bridges, Sea Lanes) */}
          {routeEdges.map(({ a, b }) => {
            const { d, isSea, isBridge } = buildRoutePath(a, b);
            const bothDiscovered = isNodeDiscovered(a) && isNodeDiscovered(b);

            if (isSea) {
              return (
                <g key={`edge-${a.id}-${b.id}`}>
                  <path
                    d={d}
                    fill="none"
                    stroke="#1c4d82"
                    strokeWidth="3.2"
                    strokeDasharray="3.5 3"
                    opacity="0.55"
                  />
                  <path
                    d={d}
                    fill="none"
                    stroke="#dcf4ff"
                    strokeWidth="1.6"
                    strokeDasharray="3.5 3"
                  />
                </g>
              );
            }

            if (isBridge) {
              return (
                <g key={`edge-${a.id}-${b.id}`}>
                  <path d={d} fill="none" stroke="#4d3118" strokeWidth="4.2" strokeLinejoin="miter" />
                  <path
                    d={d}
                    fill="none"
                    stroke={bothDiscovered ? '#d9a462' : '#967754'}
                    strokeWidth="2.4"
                    strokeDasharray="3 1.5"
                    strokeLinejoin="miter"
                  />
                </g>
              );
            }

            return (
              <g key={`edge-${a.id}-${b.id}`}>
                <path
                  d={d}
                  fill="none"
                  stroke={bothDiscovered ? '#54381c' : '#2d4d2e'}
                  strokeWidth={bothDiscovered ? '4.8' : '3.2'}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                <path
                  d={d}
                  fill="none"
                  stroke={bothDiscovered ? '#f7e5ab' : '#85a67c'}
                  strokeWidth={bothDiscovered ? '2.8' : '1.5'}
                  strokeDasharray={bothDiscovered ? undefined : '3 2.2'}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              </g>
            );
          })}

          {/* 12. Crisp Pixel Map Labels */}
          {REGIONAL_MAP_NODES.map((node) => {
            const { x, y } = toSvgCoords(node);
            const lbl = NODE_LABELS[node.id];
            if (!lbl) return null;
            const discovered = isNodeDiscovered(node);
            const isSelected = selectedNode.id === node.id;
            return (
              <g key={`lbl-${node.id}`} className="pointer-events-none">
                <text
                  x={x + lbl.dx}
                  y={y + lbl.dy}
                  textAnchor={lbl.anchor}
                  fontSize={node.kind === 'route' ? '5.2' : '5.8'}
                  fontWeight="700"
                  fontFamily="monospace"
                  stroke="#132233"
                  strokeWidth="2.2"
                  paintOrder="stroke"
                  fill={isSelected ? '#ffe573' : discovered ? '#ffffff' : '#d2e2f2'}
                  letterSpacing="0.3"
                >
                  {lbl.text}
                </text>
              </g>
            );
          })}

          {/* 13. Interactive Town & Route Markers */}
          {REGIONAL_MAP_NODES.map((node) => {
            const { x, y } = toSvgCoords(node);
            const discovered = isNodeDiscovered(node);
            const isHere = currentRegionNodeId === node.id;
            const isSelected = selectedNode.id === node.id;
            const badgeEarned = node.badgeNumber ? save.badges.includes(node.badgeNumber) : false;

            return (
              <g
                key={node.id}
                onClick={() => onSelectNode(node.id)}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                aria-label={`Inspect ${node.name}`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectNode(node.id);
                  }
                }}
              >
                {/* Generous invisible hit area for easy clicking */}
                <circle cx={x} cy={y} r="11" fill="transparent" />

                {/* Selection targeting reticle brackets */}
                {isSelected && (
                  <g stroke="#ffe054" strokeWidth="1.6" fill="none">
                    <path d={`M ${x - 9} ${y - 5} L ${x - 9} ${y - 9} L ${x - 5} ${y - 9}`} />
                    <path d={`M ${x + 5} ${y - 9} L ${x + 9} ${y - 9} L ${x + 9} ${y - 5}`} />
                    <path d={`M ${x - 9} ${y + 5} L ${x - 9} ${y + 9} L ${x - 5} ${y + 9}`} />
                    <path d={`M ${x + 5} ${y + 9} L ${x + 9} ${y + 9} L ${x + 9} ${y + 5}`} />
                  </g>
                )}

                {node.kind === 'championship' ? (
                  /* Grandmaster Plateau Golden Crown Crest */
                  <g>
                    <polygon
                      points={`${x},${y - 7.5} ${x + 7.5},${y} ${x},${y + 7.5} ${x - 7.5},${y}`}
                      fill="#f5b836"
                      stroke="#1b2230"
                      strokeWidth="1.6"
                    />
                    <polygon
                      points={`${x},${y - 4} ${x + 4},${y} ${x},${y + 4} ${x - 4},${y}`}
                      fill="#fff4b8"
                    />
                  </g>
                ) : node.kind === 'route' ? (
                  /* Route Waypoint Marker */
                  <g>
                    <rect
                      x={x - 3.5}
                      y={y - 3.5}
                      width="7"
                      height="7"
                      fill={discovered ? '#f7f0d4' : '#a9bdd1'}
                      stroke="#1b2230"
                      strokeWidth="1.3"
                    />
                    <rect x={x - 1.5} y={y - 1.5} width="3" height="3" fill="#b86b28" />
                  </g>
                ) : node.id === 'board_town' ? (
                  /* Home Village Red-Roof Emblem */
                  <g>
                    <rect
                      x={x - 5.5}
                      y={y - 5.5}
                      width="11"
                      height="11"
                      fill="#e3493b"
                      stroke="#1b2230"
                      strokeWidth="1.5"
                    />
                    <rect x={x - 3.5} y={y - 1} width="7" height="4.5" fill="#fff7e6" />
                    <polygon points={`${x - 4.5},${y - 0.5} ${x},${y - 4.5} ${x + 4.5},${y - 0.5}`} fill="#b8251d" />
                  </g>
                ) : (
                  /* Regional Badge Town Square */
                  <g>
                    <rect
                      x={x - 5.5}
                      y={y - 5.5}
                      width="11"
                      height="11"
                      fill={badgeEarned ? '#eab308' : discovered ? '#e3493b' : '#637891'}
                      stroke="#1b2230"
                      strokeWidth="1.5"
                    />
                    <rect
                      x={x - 3}
                      y={y - 3}
                      width="6"
                      height="6"
                      fill={badgeEarned ? '#fef08a' : discovered ? '#fff6e0' : '#b4c4d6'}
                    />
                    {badgeEarned && (
                      <rect x={x - 1.5} y={y - 1.5} width="3" height="3" fill="#9a3412" />
                    )}
                  </g>
                )}

                {/* Live "YOU ARE HERE" Player Pin */}
                {isHere && (
                  <g className="pointer-events-none">
                    <circle
                      cx={x}
                      cy={y}
                      r="7.8"
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth="1.4"
                      strokeDasharray="2.5 2"
                    />
                    <g transform={`translate(${x}, ${y - 10})`}>
                      <polygon
                        points="0,4 -4,-2 4,-2"
                        fill="#1b2230"
                      />
                      <rect
                        x="-4.5"
                        y="-7.5"
                        width="9"
                        height="6"
                        rx="1.5"
                        fill={save.gender === 'girl' ? '#db4269' : '#2b67c7'}
                        stroke="#ffffff"
                        strokeWidth="1.1"
                      />
                      <rect x="-2" y="-5.5" width="4" height="2" fill="#ffe66d" />
                    </g>
                  </g>
                )}
              </g>
            );
          })}

          {/* 14. Classic Cartographic Compass Rose (Bottom-Right Ocean Corner) */}
          <g transform="translate(296, 174)" className="pointer-events-none">
            <circle cx="0" cy="0" r="11" fill="#1d4d82" stroke="#9cd4ff" strokeWidth="1" opacity="0.88" />
            <polygon points="0,-9 2.4,0 0,-2.2 -2.4,0" fill="#f5d15b" />
            <polygon points="0,9 2.4,0 0,2.2 -2.4,0" fill="#9cd4ff" />
            <polygon points="9,0 0,2.4 2.2,0 0,-2.4" fill="#d8efff" />
            <polygon points="-9,0 0,2.4 -2.2,0 0,-2.4" fill="#d8efff" />
            <circle cx="0" cy="0" r="1.4" fill="#1b2230" />
            <text
              x="0"
              y="-12.5"
              textAnchor="middle"
              fontSize="5.5"
              fontWeight="700"
              fontFamily="monospace"
              fill="#fff7d6"
              stroke="#132233"
              strokeWidth="1.6"
              paintOrder="stroke"
            >
              N
            </text>
          </g>

          {/* 15. Subtle Sea Title Cartouche (Bottom-Left) */}
          <g transform="translate(10, 188)" className="pointer-events-none">
            <text
              x="0"
              y="0"
              fontSize="5.2"
              fontWeight="700"
              fontFamily="monospace"
              fill="#bce4ff"
              opacity="0.85"
              letterSpacing="0.8"
            >
              CHESSOTO SEA
            </text>
          </g>
        </svg>
      </div>

      {/* Compact Unboxed Cartographic Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#3a4a63] px-1">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block w-2.5 h-2.5 bg-[#e3493b] border border-[#1b2230]" />
          Discovered Town
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block w-2.5 h-2.5 bg-[#637891] border border-[#1b2230]" />
          Unvisited Town
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block w-2.5 h-2.5 bg-[#eab308] border border-[#1b2230]" />
          Badge Earned
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block w-2.5 h-2.5 rotate-45 bg-[#f5b836] border border-[#1b2230]" />
          Championship
        </span>
      </div>

      {/* Selected Location Detail Dossier */}
      <div className="gba-window p-3.5 flex flex-wrap justify-between items-start gap-3">
        <div className="space-y-1 min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="font-display text-xs sm:text-sm text-[#1e2736]">
              {selectedNode.name.toUpperCase()}
            </span>
            {selectedBadge && (
              <span className="font-display text-[10px] text-[#9c4c0c]">
                · BADGE #{selectedBadge.id}: {selectedBadge.name.toUpperCase()}
              </span>
            )}
          </div>
          <p className="text-xs text-[#44546b] leading-relaxed">{selectedNode.notes}</p>
          {selectedChampion && (
            <div className="text-[11px] text-[#2a4d7d] font-medium">
              Club Champion: {'displayName' in selectedChampion && selectedChampion.displayName
                ? selectedChampion.displayName
                : selectedChampion.name}{' '}
              {selectedBadgeEarned ? '· Defeated (Badge Earned)' : '· Undefeated'}
            </div>
          )}
        </div>

        <div className="text-right shrink-0 space-y-0.5">
          <div
            className={`font-display text-[10px] ${
              currentRegionNodeId === selectedNode.id
                ? 'text-[#1c732e]'
                : isNodeDiscovered(selectedNode)
                  ? 'text-[#2a4d7d]'
                  : 'text-[#6c7a8f]'
            }`}
          >
            {currentRegionNodeId === selectedNode.id
              ? '▶ YOU ARE HERE'
              : isNodeDiscovered(selectedNode)
                ? 'DISCOVERED'
                : 'UNDISCOVERED'}
          </div>
          {selectedBadge && (
            <div className="font-mono-nums text-[11px] text-[#5e4728]">
              {selectedBadgeEarned ? '★ BADGE EARNED' : '□ BADGE UNCLAIMED'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
