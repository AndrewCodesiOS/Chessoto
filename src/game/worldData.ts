import type { Direction, MapId, NpcData, WorldCollectible } from './types';

/**
 * Single-character tile legend used for clean, readable hand-crafted maps:
 * '.' grass
 * ',' dirt/sand path
 * 'c' checkered stone plaza
 * 'T' tall tree (solid)
 * 'w' water (solid)
 * 'b' wooden bridge (walkable)
 * 'f' wooden fence (solid)
 * 'F' wildflowers (walkable)
 * 'W' golden wheat crop (solid decorative)
 * 'P' pumpkin patch (solid decorative)
 * 'R' red terracotta roof tile (solid)
 * 'Q' slate-blue civic/lab roof tile (solid)
 * 'H' house wall (solid)
 * 'L' lab/academy slate wall (solid)
 * 'G' club green/stone wall (solid)
 * 'S' shop wall (solid)
 * 'D' door mat / doorway (walkable trigger)
 * 'K' stone knight statue (solid interactable)
 * 'B' Blunder Juice billboard / poster (solid interactable)
 * 'I' signpost (solid interactable)
 * 'r' rook gate pillar (solid)
 * '_' interior wood floor (walkable)
 * 'x' interior checkered club floor (walkable)
 * 'u' interior cozy rug (walkable)
 * '#' interior wall (solid)
 * 't' chess table / dining table (solid)
 * 'p' bedroom solo practice chess desk & chair (solid interactable)
 * 'k' wooden chess bookshelf (solid interactable)
 * 'o' indoor potted plant (solid decorative)
 * 'A' Fischer's fish tank aquarium (solid interactable)
 * 'V' TV set (solid interactable)
 * 'g' birthday gift box (solid interactable)
 * 'C' shop counter / shelf (solid)
 * 'M' bed (solid interactable)
 * 'U' staircase going UP to 2F (walkable trigger)
 * 'd' staircase going DOWN to 1F (walkable trigger)
 * 'E' exit mat (walkable trigger)
 */

export interface WarpZone {
  x: number;
  y: number;
  targetMap: MapId;
  targetX: number;
  targetY: number;
  targetFacing: Direction;
}

export interface WorldObjectInteraction {
  id: string;
  mapId: MapId;
  x: number;
  y: number;
  title: string;
  lines: string[];
  specialAction?:
    | 'birthday_gift'
    | 'fischer_tank'
    | 'tv_broadcast'
    | 'blunder_juice_ad'
    | 'practice_board'
    | 'tactics_puzzles'
    | 'endgame_puzzles';
  adVariant?: 'billboard' | 'tv' | 'club_poster' | 'cooler';
}

export interface GameMap {
  id: MapId;
  name: string;
  subtitle: string;
  isInterior: boolean;
  ambientTheme: 'home' | 'board_town' | 'route' | 'pawn_valley' | 'club' | 'shop';
  rows: string[];
  warps: WarpZone[];
  interactions: WorldObjectInteraction[];
}

export const SOLID_TILES = new Set([
  'T',
  'w',
  'f',
  'W',
  'P',
  'R',
  'Q',
  'H',
  'L',
  'G',
  'S',
  'K',
  'B',
  'I',
  'r',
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
  'l',
  'n',
  'i',
  '0',
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
]);

export const GAME_MAPS: Record<MapId, GameMap> = {
  home_bedroom: {
    id: 'home_bedroom',
    name: 'Your Bedroom',
    subtitle: 'Board Town · Upstairs',
    isInterior: true,
    ambientTheme: 'home',
    rows: [
      '###Oa##O#q##',
      '#Xk__v____d#',
      '#__________#',
      '#____uuuuu_#',
      '#MN__u_p_u_#',
      '#m___uuuuu_#',
      '#__________#',
      '#h________o#',
      '############',
    ],
    warps: [
      { x: 10, y: 1, targetMap: 'home_interior', targetX: 13, targetY: 2, targetFacing: 'down' },
    ],
    interactions: [
      {
        id: 'bedroom_practice_board',
        mapId: 'home_bedroom',
        x: 7,
        y: 4,
        title: 'Practice Chessboard',
        specialAction: 'practice_board',
        lines: [
          'Your walnut chessboard is all set up. Want to sit down and practice moves on your own?',
        ],
      },
      {
        id: 'bedroom_pc',
        mapId: 'home_bedroom',
        x: 1,
        y: 1,
        title: 'Your Computer',
        lines: [
          'You booted up your old desktop PC! There is a Chessoto League newsletter open on screen: "Tip: Press START anytime to review your Opening Library and drill new lines!"',
        ],
      },
      {
        id: 'bedroom_bookshelf_1',
        mapId: 'home_bedroom',
        x: 2,
        y: 1,
        title: 'Chess Study Shelf',
        lines: [
          'Packed with comic books, adventure novels, and your scribbled chess notes: "Control the center, develop Knights and Bishops early, and castle!"',
        ],
      },
      {
        id: 'bedroom_console_tv',
        mapId: 'home_bedroom',
        x: 5,
        y: 1,
        title: 'Retro Game Console',
        lines: [
          'Your trusty cartridge game console is plugged into the bedroom TV with two controllers tangled on the floor. Maybe one round after you win Badge #1!',
        ],
      },
      {
        id: 'bedroom_window_left',
        mapId: 'home_bedroom',
        x: 3,
        y: 0,
        title: 'Bedroom Window',
        lines: [
          'You peek through the curtains out over Board Town. The oak trees are swaying gently in the coastal breeze.',
        ],
      },
      {
        id: 'bedroom_poster',
        mapId: 'home_bedroom',
        x: 4,
        y: 0,
        title: 'Framed Chess Poster',
        lines: [
          'A framed poster of the Board Town coastal square and a golden Knight emblem—your favorite wall decoration.',
        ],
      },
      {
        id: 'bedroom_window_right',
        mapId: 'home_bedroom',
        x: 7,
        y: 0,
        title: 'Bedroom Window',
        lines: [
          'You can see Route 1 winding north toward Pawn Valley from up here!',
        ],
      },
      {
        id: 'bedroom_clock',
        mapId: 'home_bedroom',
        x: 9,
        y: 0,
        title: 'Wall Clock',
        lines: [
          'Tick-tock! The wooden wall clock above the stairs is right on time.',
        ],
      },
      {
        id: 'bedroom_bed_top',
        mapId: 'home_bedroom',
        x: 1,
        y: 4,
        title: 'Your Bed',
        lines: [
          'Your cozy bed with a checkered blanket trim. Way too excited to go back to sleep today—it\'s your 10th birthday!',
        ],
      },
      {
        id: 'bedroom_bed_bottom',
        mapId: 'home_bedroom',
        x: 1,
        y: 5,
        title: 'Your Bed',
        lines: [
          'Your cozy bed with a checkered blanket trim. Way too excited to go back to sleep today—it\'s your 10th birthday!',
        ],
      },
      {
        id: 'bedroom_nightstand',
        mapId: 'home_bedroom',
        x: 2,
        y: 4,
        title: 'Nightstand & Lamp',
        lines: [
          'Your warm bedside lamp and little red alarm clock. You beat the alarm by ten minutes this morning!',
        ],
      },
      {
        id: 'bedroom_toy_chest',
        mapId: 'home_bedroom',
        x: 1,
        y: 7,
        title: 'Toy & Game Chest',
        lines: [
          'Stuffed with wooden blocks, trading cards, a scuffed soccer ball, and a plush white pawn you\'ve had since you were five.',
        ],
      },
    ],
  },

  home_interior: {
    id: 'home_interior',
    name: 'Home',
    subtitle: 'Board Town · Living Room & Kitchen',
    isInterior: true,
    ambientTheme: 'home',
    rows: [
      '##O#a#q##O#a###',
      '#eYZ_k__V_A__U#',
      '#_____________#',
      '#_____uuuuu___#',
      '#_____us_gu___#',
      '#_t___uuuuu___#',
      '#_____u[=]u___#',
      '#_____uuuuu___#',
      '#_o_________o_#',
      '#______EE_____#',
      '###############',
    ],
    warps: [
      { x: 13, y: 1, targetMap: 'home_bedroom', targetX: 10, targetY: 2, targetFacing: 'down' },
      { x: 7, y: 9, targetMap: 'board_town', targetX: 5, targetY: 6, targetFacing: 'down' },
      { x: 8, y: 9, targetMap: 'board_town', targetX: 5, targetY: 6, targetFacing: 'down' },
    ],
    interactions: [
      {
        id: 'home_fridge',
        mapId: 'home_interior',
        x: 1,
        y: 1,
        title: 'Family Refrigerator',
        lines: [
          'Your childhood crayon drawing of a smiling Knight is pinned to the fridge door with magnets! Inside: cold orange juice and birthday cake leftovers.',
        ],
      },
      {
        id: 'home_stove',
        mapId: 'home_interior',
        x: 2,
        y: 1,
        title: 'Kitchen Stove',
        lines: [
          'A copper kettle is simmering softly on the stove—the whole kitchen smells like cinnamon pancakes!',
        ],
      },
      {
        id: 'home_sink',
        mapId: 'home_interior',
        x: 3,
        y: 1,
        title: 'Kitchen Sink',
        lines: [
          'Freshly washed breakfast mugs sit neatly beside a red gingham dish towel.',
        ],
      },
      {
        id: 'home_bookshelf',
        mapId: 'home_interior',
        x: 5,
        y: 1,
        title: 'Family Chess Library',
        lines: [
          'Volumes of classic Board Town tournament games sit neatly alongside Mom and Dad\'s old scorebooks.',
        ],
      },
      {
        id: 'home_tv',
        mapId: 'home_interior',
        x: 8,
        y: 1,
        title: 'Living Room TV',
        specialAction: 'tv_broadcast',
        adVariant: 'tv',
        lines: [
          '[TV] "Don\'t hang your Queen! Crack open an ice-cold BLUNDER JUICE—officially approved for every club and the Grandmaster Plateau Championship!"',
          '[TV] "Coming up next: Queen City Open highlights and a look at rising young players across Chessoto!"',
        ],
      },
      {
        id: 'fischer_tank',
        mapId: 'home_interior',
        x: 10,
        y: 1,
        title: "Fischer's Fish Tank",
        specialAction: 'fischer_tank',
        lines: [
          'Your pet goldfish Fischer swims in a brisk little L-shape across the tank.',
          'Blub! Fischer looks thrilled that you are finally turning ten today.',
        ],
      },
      {
        id: 'home_wall_art_1',
        mapId: 'home_interior',
        x: 4,
        y: 0,
        title: 'Framed Harbor Painting',
        lines: [
          'A warm oil painting of Board Town\'s red cottage roofs along the sunny southern bay.',
        ],
      },
      {
        id: 'home_wall_clock',
        mapId: 'home_interior',
        x: 6,
        y: 0,
        title: 'Grandfather Wall Clock',
        lines: [
          'Tick... tock... The brass pendulum swings steadily inside the polished mahogany case.',
        ],
      },
      {
        id: 'home_wall_window',
        mapId: 'home_interior',
        x: 9,
        y: 0,
        title: 'Living Room Window',
        lines: [
          'Warm light pours through the living room curtains onto the rug.',
        ],
      },
      {
        id: 'home_wall_art_2',
        mapId: 'home_interior',
        x: 11,
        y: 0,
        title: 'Framed Knight Portrait',
        lines: [
          'A stately framed print of a white Knight piece—Dad hung it in the foyer after his last Board Town Open.',
        ],
      },
      {
        id: 'home_coffee_table',
        mapId: 'home_interior',
        x: 7,
        y: 4,
        title: 'Coffee Table',
        lines: [
          'A warm mug of tea and the latest issue of Chessoto Weekly rest on the polished walnut coffee table.',
        ],
      },
      {
        id: 'birthday_gift_box',
        mapId: 'home_interior',
        x: 9,
        y: 4,
        title: 'Wrapped Birthday Gift',
        specialAction: 'birthday_gift',
        lines: [
          'A single ribbon-tied walnut box sits on the center rug with a card reading: "Happy 10th Birthday!"',
        ],
      },
      {
        id: 'home_couch_left',
        mapId: 'home_interior',
        x: 7,
        y: 6,
        title: 'Family Couch',
        lines: [
          'The comfy forest-green sofa where you and Dad watch Queen City Open broadcasts together.',
        ],
      },
      {
        id: 'home_couch_mid',
        mapId: 'home_interior',
        x: 8,
        y: 6,
        title: 'Family Couch',
        lines: [
          'Plush cushions and a soft mustard throw pillow—tempting, but adventure is waiting outside!',
        ],
      },
      {
        id: 'home_couch_right',
        mapId: 'home_interior',
        x: 9,
        y: 6,
        title: 'Family Couch',
        lines: [
          'The comfy forest-green sofa where you and Dad watch Queen City Open broadcasts together.',
        ],
      },
      {
        id: 'kitchen_chess_table',
        mapId: 'home_interior',
        x: 2,
        y: 5,
        title: 'Kitchen Chess Table',
        lines: [
          'Dad\'s polished walnut chess table. Talk to Mom or Dad anytime if you want a friendly home match!',
        ],
      },
    ],
  },

  board_town: {
    id: 'board_town',
    name: 'Board Town',
    subtitle: 'Quiet Coastal Chess Village',
    isInterior: false,
    ambientTheme: 'board_town',
    rows: [
      'TTTTTTTTT,,TTTTTTTTT',
      'TT.......,,.......TT',
      'T..RRRRR.,,..RRRRR.T',
      'T..RRRRR.,,..RRRRR.T',
      'T..HHHHH.,,..HHHHH.T',
      'T..HHDHH.,,..HHDHH.T',
      'T.i,,,,,,,,,,,,,,,iT',
      'T..I.l,ccccc,l.B...T',
      'T....,,c.K.c,,.....T',
      'T.F..l,ccccc,lQQQQQT',
      'T.fff,,,,,,,,,QQQQQT',
      'T.F.F....,,...LLLLLT',
      'T..F.....,,..lLLDLLT',
      'T..fff...,,...,,,..T',
      'T..F.F...,,,,,,,...T',
      'TT..n.l..,,I.l.n..TT',
      'TTTTwwwww||wwwwwTTTT',
      'TTTTwwwww||wwwwwTTTT',
    ],
    warps: [
      { x: 5, y: 5, targetMap: 'home_interior', targetX: 7, targetY: 8, targetFacing: 'up' },
      { x: 15, y: 5, targetMap: 'jons_house', targetX: 6, targetY: 7, targetFacing: 'up' },
      { x: 16, y: 12, targetMap: 'board_town_lab', targetX: 7, targetY: 9, targetFacing: 'up' },
      { x: 9, y: 0, targetMap: 'route_1', targetX: 9, targetY: 18, targetFacing: 'up' },
      { x: 10, y: 0, targetMap: 'route_1', targetX: 10, targetY: 18, targetFacing: 'up' },
    ],
    interactions: [
      {
        id: 'home_mailbox',
        mapId: 'board_town',
        x: 2,
        y: 6,
        title: 'Family Mailbox',
        lines: [
          'A freshly painted blue-and-cream mailbox with your family name on the side. Inside is a birthday postcard from Prof. Rook!',
        ],
      },
      {
        id: 'jons_mailbox',
        mapId: 'board_town',
        x: 18,
        y: 6,
        title: "Jon's Mailbox",
        lines: [
          '"ELENA & JON\'S RESIDENCE — Caro-Kann Quarterly magazine subscriptions delivered here!"',
        ],
      },
      {
        id: 'board_town_sign',
        mapId: 'board_town',
        x: 3,
        y: 7,
        title: 'Board Town Welcome Sign',
        lines: [
          'BOARD TOWN — "Shades of Your Chess Journey Await!"',
          'North Road -> Route 1 (Opening Meadow) & Pawn Valley (Badge #1).',
        ],
      },
      {
        id: 'board_town_knight',
        mapId: 'board_town',
        x: 9,
        y: 8,
        title: 'Stone Knight Monument',
        lines: [
          'A carved marble Knight overlooks the checkered square of Board Town.',
          'The brass plaque reads: "In honor of the Board Town legends who carried our village name to Grandmaster Plateau."',
        ],
      },
      {
        id: 'board_town_billboard',
        mapId: 'board_town',
        x: 15,
        y: 7,
        title: 'Blunder Juice Billboard',
        specialAction: 'blunder_juice_ad',
        adVariant: 'billboard',
        lines: [
          '"BLUNDER JUICE — The Citrus Kick to Wake Up Your Game!"',
          '"100% Legal in Every Club Match & Championship. Sip smart, play sharp!"',
        ],
      },
      {
        id: 'board_town_pier_sign',
        mapId: 'board_town',
        x: 11,
        y: 15,
        title: 'Board Town Pier Lookout',
        lines: [
          'Walk out onto the wooden pier to feel the sea breeze! Far across the southern strait lies Check Island (Badge #8).',
        ],
      },
      {
        id: 'board_town_bench_west',
        mapId: 'board_town',
        x: 4,
        y: 15,
        title: 'Seaside Bench',
        lines: [
          'A quiet oak bench overlooking the southern bay. Locals often sit here at dusk watching the streetlamps reflect on the waves.',
        ],
      },
      {
        id: 'board_town_bench_east',
        mapId: 'board_town',
        x: 15,
        y: 15,
        title: 'Harbor Bench',
        lines: [
          'Someone carved a tiny algebraic notation doodle into the armrest: "1.e4 e5 2.Nf3 Nc6 3.Bc4!"',
        ],
      },
    ],
  },

  jons_house: {
    id: 'jons_house',
    name: "Jon's Family House",
    subtitle: 'Board Town · Rival Home',
    isInterior: true,
    ambientTheme: 'home',
    rows: [
      '##O#2#q##O#a#',
      '#eYZ_y_V_6k_#',
      '#___________#',
      '#_____uuuuu_#',
      '#_t___u_s_u_#',
      '#_____uuuuu_#',
      '#_o___u[=]u_#',
      '#___________#',
      '#_____EE____#',
      '#############',
    ],
    warps: [
      { x: 6, y: 8, targetMap: 'board_town', targetX: 15, targetY: 6, targetFacing: 'down' },
      { x: 7, y: 8, targetMap: 'board_town', targetX: 15, targetY: 6, targetFacing: 'down' },
    ],
    interactions: [
      {
        id: 'jons_fridge',
        mapId: 'jons_house',
        x: 1,
        y: 1,
        title: 'Family Refrigerator',
        lines: [
          'Pinned with a bold blue magnet: "Jon\'s Daily Checklist — 1) Review Caro-Kann Advance, 2) Beat neighbor to Pawn Valley!"',
        ],
      },
      {
        id: 'jons_stove',
        mapId: 'jons_house',
        x: 2,
        y: 1,
        title: 'Kitchen Stove',
        lines: [
          'A kettle of cinnamon tea sits warm on the stove. The whole kitchen smells inviting.',
        ],
      },
      {
        id: 'jons_sink',
        mapId: 'jons_house',
        x: 3,
        y: 1,
        title: 'Kitchen Sink',
        lines: [
          'Two chess-knight mugs sit neatly drying on the rack.',
        ],
      },
      {
        id: 'jons_wall_map',
        mapId: 'jons_house',
        x: 4,
        y: 0,
        title: 'Chessoto Wall Map',
        lines: [
          'Jon pinned blue string connecting Board Town, Pawn Valley, Knight Harbor, Bishop Bay, and Grandmaster Plateau!',
        ],
      },
      {
        id: 'jons_trophies',
        mapId: 'jons_house',
        x: 5,
        y: 1,
        title: 'Championship Trophy Case',
        lines: [
          'Gleaming silver and gold chess trophies won by Jon\'s mom, Elena, during her regional championship run!',
        ],
      },
      {
        id: 'jons_clock',
        mapId: 'jons_house',
        x: 6,
        y: 0,
        title: 'Hallway Wall Clock',
        lines: [
          'Tick... tock... The brass pendulum keeps tournament-grade tempo.',
        ],
      },
      {
        id: 'jons_tv',
        mapId: 'jons_house',
        x: 7,
        y: 1,
        title: 'Living Room TV',
        specialAction: 'tv_broadcast',
        adVariant: 'tv',
        lines: [
          '[TV] "Sip smart, spot forks! BLUNDER JUICE — Official Citrus Kick of the Chessoto League!"',
        ],
      },
      {
        id: 'jons_study_desk',
        mapId: 'jons_house',
        x: 9,
        y: 1,
        title: "Jon's Caro-Kann Study Desk",
        lines: [
          'An obsidian study desk covered in highlighted opening trees: "1.e4 c6 2.d4 d5 — Never let White\'s center run wild!"',
        ],
      },
      {
        id: 'jons_books_1',
        mapId: 'jons_house',
        x: 10,
        y: 1,
        title: "Jon's Opening Shelf",
        lines: [
          'Every single binder is labeled "THE CARO-KANN DEFENSE" with color-coded sticky notes for Advance, Classical, and Exchange lines.',
        ],
      },
      {
        id: 'jons_portrait',
        mapId: 'jons_house',
        x: 11,
        y: 0,
        title: 'Framed Championship Portrait',
        lines: [
          'A proud framed photo of Elena lifting the Queen City Cup with little Jon waving from the front row.',
        ],
      },
      {
        id: 'jons_study_table',
        mapId: 'jons_house',
        x: 2,
        y: 4,
        title: "Jon's Caro-Kann Analysis Board",
        lines: [
          'The pieces are frozen mid-analysis right after 1.e4 c6 2.d4 d5. A sticky note reads: "See you on Route 1! — Jon"',
        ],
      },
      {
        id: 'jons_coffee_table',
        mapId: 'jons_house',
        x: 8,
        y: 4,
        title: 'Living Room Coffee Table',
        lines: [
          'A copy of Chessoto Weekly lies open to an article titled "Five Ways to Break Solid Pawn Structures."',
        ],
      },
      {
        id: 'jons_couch_l',
        mapId: 'jons_house',
        x: 7,
        y: 6,
        title: 'Family Sofa',
        lines: [
          'A plush sofa facing the TV where Jon and Elena watch weekend Queen City broadcasts.',
        ],
      },
      {
        id: 'jons_couch_c',
        mapId: 'jons_house',
        x: 8,
        y: 6,
        title: 'Family Sofa',
        lines: [
          'A plush sofa facing the TV where Jon and Elena watch weekend Queen City broadcasts.',
        ],
      },
      {
        id: 'jons_couch_r',
        mapId: 'jons_house',
        x: 9,
        y: 6,
        title: 'Family Sofa',
        lines: [
          'A plush sofa facing the TV where Jon and Elena watch weekend Queen City broadcasts.',
        ],
      },
    ],
  },

  board_town_lab: {
    id: 'board_town_lab',
    name: "Prof. Rook's Study Hall",
    subtitle: 'Board Town · Chess Federation Lab',
    isInterior: true,
    ambientTheme: 'club',
    rows: [
      '##Oa###2q###aO##',
      '#kk_y_X__V_y_kk#',
      '#__xxxxxxxxxx__#',
      '#__xxxxxxxxxx__#',
      '#__x3_xxxxjjj__#',
      '#__xxxxxxxxxx__#',
      '#_o_xxxxxxxx_o_#',
      '#__xn_xxxx_nx__#',
      '#__xxxxxxxxxx__#',
      '#______________#',
      '#______EE______#',
      '################',
    ],
    warps: [
      { x: 7, y: 10, targetMap: 'board_town', targetX: 16, targetY: 13, targetFacing: 'down' },
      { x: 8, y: 10, targetMap: 'board_town', targetX: 16, targetY: 13, targetFacing: 'down' },
    ],
    interactions: [
      {
        id: 'lab_books_left',
        mapId: 'board_town_lab',
        x: 1,
        y: 1,
        title: 'Federation Archives',
        lines: [
          'Hundreds of leather-bound Chessoto tournament ledgers dating back fifty years.',
        ],
      },
      {
        id: 'lab_books_left_2',
        mapId: 'board_town_lab',
        x: 2,
        y: 1,
        title: 'Endgame Encyclopedia',
        lines: [
          '"Rule of the Square, Opposition, and Ladder Mates — the keys to turning an advantage into clean checkmate!"',
        ],
      },
      {
        id: 'lab_art_left',
        mapId: 'board_town_lab',
        x: 3,
        y: 0,
        title: 'Historic Board Town Painting',
        lines: [
          'A gilded oil painting of the very first Chessoto Federation congress held in Board Town.',
        ],
      },
      {
        id: 'lab_trophy_1',
        mapId: 'board_town_lab',
        x: 4,
        y: 1,
        title: 'Grandmaster Plateau Plaque',
        lines: [
          'Displays replicas of all 8 Regional Badges: Harvest Pawn, Timber Rook, Spoke Knight, Crown Queen, Diagonal, Midnight Gambit, Fortress, and Grandmaster Seal!',
        ],
      },
      {
        id: 'lab_pc',
        mapId: 'board_town_lab',
        x: 6,
        y: 1,
        title: 'Federation Analysis PC',
        lines: [
          'A beige workstation humming quietly as it catalogs classic games from across Chessoto.',
        ],
      },
      {
        id: 'lab_wall_map',
        mapId: 'board_town_lab',
        x: 7,
        y: 0,
        title: 'Official Chessoto Region Chart',
        lines: [
          'A detailed federation wall map tracing all nine towns from coastal Board Town up to Grandmaster Plateau.',
        ],
      },
      {
        id: 'lab_clock',
        mapId: 'board_town_lab',
        x: 8,
        y: 0,
        title: 'Study Hall Pendulum Clock',
        lines: [
          'An antique mahogany clock that chimes softly on the hour.',
        ],
      },
      {
        id: 'lab_monitor',
        mapId: 'board_town_lab',
        x: 9,
        y: 1,
        title: 'Chessoto Regional Terminal',
        lines: [
          '[TERMINAL] Live Regional Standings synced across Board Town and Pawn Valley!',
        ],
      },
      {
        id: 'lab_trophy_2',
        mapId: 'board_town_lab',
        x: 11,
        y: 1,
        title: 'Hall of Fame Display',
        lines: [
          'An ancient brass chess clock rests under glass—its plaque mentions the whispered myth of a 9,001-rated recluse named Master Vega.',
        ],
      },
      {
        id: 'lab_art_right',
        mapId: 'board_town_lab',
        x: 12,
        y: 0,
        title: 'Royal Knight Tapestry',
        lines: [
          'A framed federation crest bearing a golden Knight leaping across dark and light squares.',
        ],
      },
      {
        id: 'lab_books_right_1',
        mapId: 'board_town_lab',
        x: 13,
        y: 1,
        title: 'Opening Theory Volumes',
        lines: [
          'Neat rows of Sicilian, French, Caro-Kann, Italian, London, and Queen\'s Gambit reference manuals.',
        ],
      },
      {
        id: 'lab_books_right_2',
        mapId: 'board_town_lab',
        x: 14,
        y: 1,
        title: 'Research Notes',
        lines: [
          '"Note to challengers: Try the golden Endgame Puzzle Station right here in the Study Hall to sharpen your checkmates!"',
        ],
      },
      {
        id: 'lab_puzzle_station',
        mapId: 'board_town_lab',
        x: 4,
        y: 4,
        title: "Prof. Rook's Endgame & Strategy Station",
        specialAction: 'endgame_puzzles',
        lines: [
          'A polished analysis desk with Prof. Rook\'s curated Endgame & Strategy Puzzles laid out on the board!',
          'Solve puzzles here to sharpen your calculation, earn pocket money, and boost your Rating.',
        ],
      },
      {
        id: 'lab_set_1',
        mapId: 'board_town_lab',
        x: 10,
        y: 4,
        title: 'Classical Ivory Showcase Set',
        lines: [
          'A glass-domed display table holding the Classical Ivory Set — favored by balanced positional players.',
        ],
      },
      {
        id: 'lab_set_2',
        mapId: 'board_town_lab',
        x: 11,
        y: 4,
        title: 'Caro-Kann Obsidian Showcase Set',
        lines: [
          'A glass-domed display table holding the Obsidian Defense Set — rock-solid and resilient under pressure.',
        ],
      },
      {
        id: 'lab_set_3',
        mapId: 'board_town_lab',
        x: 12,
        y: 4,
        title: 'Royal Gambit Gold Showcase Set',
        lines: [
          'A glass-domed display table holding the Royal Gambit Set — built for daring sacrifices and sharp attacks!',
        ],
      },
    ],
  },

  route_1: {
    id: 'route_1',
    name: 'Route 1 · Opening Meadow',
    subtitle: 'North Country Road · Board Town <-> Pawn Valley',
    isInterior: false,
    ambientTheme: 'route',
    rows: [
      'TTTTTTTTT,,TTTTTTTTT',
      'TT..F...l,,l..F...TT',
      'T........,,........T',
      'T..ffff..,,..ffff..T',
      'T........,,....F...T',
      'T....,,,,,,,I......T',
      'T....,,....F.ww....T',
      'T.F..,,..n...ww..F.T',
      'T....,,..ff..ww....T',
      'T....,,.....lbb....T',
      'T....,,,,,,,.ww..F.T',
      'T..F......,,.ww....T',
      'T..ffff...,,.ww....T',
      'T.........,,...F...T',
      'T....F....,,l.fff..T',
      'T......,,,,,.......T',
      'T......,,....B.....T',
      'T..F...,,,,..n.....T',
      'TT......l,,l...F..TT',
      'TTTTTTTTT,,TTTTTTTTT',
    ],
    warps: [
      { x: 9, y: 19, targetMap: 'board_town', targetX: 9, targetY: 1, targetFacing: 'down' },
      { x: 10, y: 19, targetMap: 'board_town', targetX: 10, targetY: 1, targetFacing: 'down' },
      { x: 9, y: 0, targetMap: 'pawn_valley', targetX: 11, targetY: 16, targetFacing: 'up' },
      { x: 10, y: 0, targetMap: 'pawn_valley', targetX: 12, targetY: 16, targetFacing: 'up' },
    ],
    interactions: [
      {
        id: 'route_1_sign',
        mapId: 'route_1',
        x: 12,
        y: 5,
        title: 'Route 1 Trail Marker',
        lines: [
          '↑ North: Pawn Valley (Badge #1 Chess Club, Tactics School & Barnaby\'s General Store)',
          '↓ South: Board Town',
        ],
      },
      {
        id: 'route_1_bench_brook',
        mapId: 'route_1',
        x: 9,
        y: 7,
        title: 'Brookside Rest Bench',
        lines: [
          'You pause by the wooden bench and listen to the brook bubbling beneath the east footbridge.',
        ],
      },
      {
        id: 'route_1_billboard',
        mapId: 'route_1',
        x: 13,
        y: 16,
        title: 'Meadow Tips Signboard',
        lines: [
          'Tip from the Chess Federation: Cross the east brook footbridge and check the north clearings for forgotten chess books and lucky rings!',
        ],
      },
      {
        id: 'route_1_bench_south',
        mapId: 'route_1',
        x: 13,
        y: 17,
        title: 'Traveler Bench',
        lines: [
          'A sunny rest spot along Opening Meadow. Great place to review your Opening Library before walking north!',
        ],
      },
    ],
  },

  pawn_valley: {
    id: 'pawn_valley',
    name: 'Pawn Valley',
    subtitle: 'Eternally Green Town · Badge #1',
    isInterior: false,
    ambientTheme: 'pawn_valley',
    rows: [
      'TTTTTTTTTTTIIITTTTTTTTTT',
      'TT.WWWW....,,..QQQQQQ.TT',
      'T..WWWW....,,..QQQQQQ..T',
      'T..ffff....,,..GGGGGG..T',
      'T..........,,..GGGDGG..T',
      'T..RRRR...l,,..rccccr..T',
      'T..HHHH....,,,,,cccc,l.T',
      'T.lHHDH....,,....,,....T',
      'T...,,,,,,I,,,,,.RRRRR.T',
      'I,,,.......,,....RRRRR.T',
      'T...fff....,,....SSSSS.T',
      'T...PPP.nB.,,....SSDSS.T',
      'T...www.l..,,....,,,,,.T',
      'T...www....,,,,,,,,,,l.T',
      'T...fff....,,......F...T',
      'T.....F....,,....WWWW..T',
      'TT........l,,l...WWWW.TT',
      'TTTTTTTTTTT,,TTTTTTTTTTT',
    ],
    warps: [
      { x: 11, y: 17, targetMap: 'route_1', targetX: 9, targetY: 1, targetFacing: 'down' },
      { x: 12, y: 17, targetMap: 'route_1', targetX: 10, targetY: 1, targetFacing: 'down' },
      { x: 18, y: 4, targetMap: 'pawn_valley_club', targetX: 7, targetY: 9, targetFacing: 'up' },
      { x: 19, y: 11, targetMap: 'pawn_valley_shop', targetX: 6, targetY: 7, targetFacing: 'up' },
      { x: 5, y: 7, targetMap: 'pawn_valley_school', targetX: 6, targetY: 7, targetFacing: 'up' },
    ],
    interactions: [
      {
        id: 'pawn_valley_sign',
        mapId: 'pawn_valley',
        x: 10,
        y: 8,
        title: 'Pawn Valley Directory',
        lines: [
          'PAWN VALLEY — "The Eternally Green Chess Town."',
          'Northeast Hall: Harvest Pawn Chess Club (Badge #1, Coaching & Reviews).',
          'East Shop: Barnaby\'s General Store · West Hall: Pawn Valley Tactics School & Puzzle Lab.',
        ],
      },
      {
        id: 'pawn_valley_bench',
        mapId: 'pawn_valley',
        x: 8,
        y: 11,
        title: 'Pondside Park Bench',
        lines: [
          'A weathered cedar bench beside the pumpkin patch and duck pond. You can hear gentle clicks of chess clocks drifting from the club.',
        ],
      },
      {
        id: 'pawn_valley_billboard',
        mapId: 'pawn_valley',
        x: 9,
        y: 11,
        title: 'Harvest Open Poster',
        lines: [
          '"PAWN VALLEY HARVEST OPEN — Challenge Champion Marigold inside the Northeast Chess Club anytime, day or night!"',
        ],
      },
      {
        id: 'pawn_valley_north_gate_1',
        mapId: 'pawn_valley',
        x: 11,
        y: 0,
        title: 'Route 2 North Gate',
        lines: [
          '↑ NORTH: Route 2 & Rook Ridge (Badge #2). The trail north opens in the next Chessoto chapter!',
        ],
      },
      {
        id: 'pawn_valley_north_gate_2',
        mapId: 'pawn_valley',
        x: 12,
        y: 0,
        title: 'Route 2 North Gate',
        lines: [
          '↑ NORTH: Route 2 & Rook Ridge (Badge #2). The trail north opens in the next Chessoto chapter!',
        ],
      },
      {
        id: 'pawn_valley_north_gate_3',
        mapId: 'pawn_valley',
        x: 13,
        y: 0,
        title: 'Route 2 North Gate',
        lines: [
          '↑ NORTH: Route 2 & Rook Ridge (Badge #2). The trail north opens in the next Chessoto chapter!',
        ],
      },
      {
        id: 'pawn_valley_west_gate',
        mapId: 'pawn_valley',
        x: 0,
        y: 9,
        title: 'Championship Road Gate',
        lines: [
          '← WEST: Route 22 & Grandmaster Plateau! Only challengers holding all 8 Regional Badges may enter.',
        ],
      },
    ],
  },

  pawn_valley_club: {
    id: 'pawn_valley_club',
    name: 'Pawn Valley Chess Club',
    subtitle: 'Badge #1 Club · Champion Marigold',
    isInterior: true,
    ambientTheme: 'club',
    rows: [
      '##O#4##q##4#aO##',
      '#B_y___x___y__B#',
      '#__xxxxxtxxx___#',
      '#__xxxxxxxxxx__#',
      '#_t_xxxxxxxx_t_#',
      '#__xxxxxxxxxx__#',
      '#_n_xxx3xxxx_n_#',
      '#__xxxxxxxxxx__#',
      '#_t_x_n__n_x_t_#',
      '#_o__________o_#',
      '#______EE______#',
      '################',
    ],
    warps: [
      { x: 7, y: 10, targetMap: 'pawn_valley', targetX: 18, targetY: 5, targetFacing: 'down' },
      { x: 8, y: 10, targetMap: 'pawn_valley', targetX: 18, targetY: 5, targetFacing: 'down' },
    ],
    interactions: [
      {
        id: 'club_poster_1',
        mapId: 'pawn_valley_club',
        x: 1,
        y: 1,
        title: 'Club Notice Board',
        lines: [
          'Pawn Valley Chess Club Services:',
          '• Daily Rating Coaching with Coach Arthur (1 lesson per town per day).',
          '• Unlimited Post-Game Reviews — bring any completed game for full move-by-move analysis!',
        ],
      },
      {
        id: 'club_trophy_left',
        mapId: 'pawn_valley_club',
        x: 3,
        y: 1,
        title: 'Harvest Open Trophy Case',
        lines: [
          'Holds the gleaming golden Harvest Pawn Cup, awarded each autumn to Pawn Valley\'s strongest tactician.',
        ],
      },
      {
        id: 'club_banner_left',
        mapId: 'pawn_valley_club',
        x: 4,
        y: 0,
        title: 'Harvest Pawn Club Banner',
        lines: [
          'An emerald-and-gold crest stitched with the club motto: "Respect every pawn—tomorrow it may become a Queen."',
        ],
      },
      {
        id: 'club_clock',
        mapId: 'pawn_valley_club',
        x: 7,
        y: 0,
        title: 'Tournament Hall Clock',
        lines: [
          'Keeps crisp time for all official Harvest Pawn Badge challenges, day or night.',
        ],
      },
      {
        id: 'club_banner_right',
        mapId: 'pawn_valley_club',
        x: 10,
        y: 0,
        title: 'Harvest Pawn Club Banner',
        lines: [
          'Lists past winners of the Harvest Pawn Badge—there\'s an open slot waiting for your name!',
        ],
      },
      {
        id: 'club_trophy_right',
        mapId: 'pawn_valley_club',
        x: 11,
        y: 1,
        title: 'Regional League Display',
        lines: [
          'Commemorative wooden pawns carved from Pawn Valley\'s oldest oak tree.',
        ],
      },
      {
        id: 'club_art_right',
        mapId: 'pawn_valley_club',
        x: 12,
        y: 0,
        title: 'Champions Gallery Frame',
        lines: [
          'A framed painting of Champion Marigold shaking hands after winning the Harvest Open.',
        ],
      },
      {
        id: 'club_poster_2',
        mapId: 'pawn_valley_club',
        x: 14,
        y: 1,
        title: 'Blunder Juice Sponsor Poster',
        specialAction: 'blunder_juice_ad',
        adVariant: 'club_poster',
        lines: [
          '"Official Beverage of Pawn Valley Chess Club — Drink Blunder Juice before any club or championship match!"',
        ],
      },
      {
        id: 'club_champ_table',
        mapId: 'pawn_valley_club',
        x: 8,
        y: 2,
        title: 'Championship Match Board',
        lines: [
          'Hand-carved rosewood tournament pieces sit ready for Champion Marigold\'s next Harvest Pawn Badge challenger.',
        ],
      },
      {
        id: 'club_puzzle_station',
        mapId: 'pawn_valley_club',
        x: 7,
        y: 6,
        title: 'Club Warm-Up Puzzle Table',
        specialAction: 'tactics_puzzles',
        lines: [
          'A tournament warm-up board stacked with sharp tactics puzzles to wake up your vision before challenging Champion Marigold!',
        ],
      },
    ],
  },

  pawn_valley_shop: {
    id: 'pawn_valley_shop',
    name: "Barnaby's General Store",
    subtitle: 'Pawn Valley · Chess Supplies & Gear',
    isInterior: true,
    ambientTheme: 'shop',
    rows: [
      '##Oa#q#a#O###',
      '#11_0_0_0_11#',
      '#___________#',
      '#___CCCCC___#',
      '#___________#',
      '#_1_______1_#',
      '#_1__uuu__1_#',
      '#_o__uuu__o_#',
      '#____EE_____#',
      '#############',
    ],
    warps: [
      { x: 5, y: 8, targetMap: 'pawn_valley', targetX: 19, targetY: 12, targetFacing: 'down' },
      { x: 6, y: 8, targetMap: 'pawn_valley', targetX: 19, targetY: 12, targetFacing: 'down' },
    ],
    interactions: [
      {
        id: 'shop_shelf_nw',
        mapId: 'pawn_valley_shop',
        x: 1,
        y: 1,
        title: 'Opening Folios Shelf',
        lines: [
          'Freshly bound Opening Folios! Buy one from Barnaby to unlock new pages inside your Opening Library.',
        ],
      },
      {
        id: 'shop_shelf_nw2',
        mapId: 'pawn_valley_shop',
        x: 2,
        y: 1,
        title: 'Bracelets & Gear Rack',
        lines: [
          'Display boxes of White and Black Color Bracelets—guaranteed legal in every official Chessoto match!',
        ],
      },
      {
        id: 'shop_art_left',
        mapId: 'pawn_valley_shop',
        x: 3,
        y: 0,
        title: 'Blunder Juice Wall Ad',
        specialAction: 'blunder_juice_ad',
        adVariant: 'cooler',
        lines: [
          '"NEW! Citrus Gambit Blunder Juice — Stocked Ice Cold Daily at Barnaby\'s!"',
        ],
      },
      {
        id: 'shop_cooler_1',
        mapId: 'pawn_valley_shop',
        x: 4,
        y: 1,
        title: 'Blunder Juice Cooler · Citrus',
        specialAction: 'blunder_juice_ad',
        adVariant: 'cooler',
        lines: [
          'Rows of frosty Citrus Gambit cans hum inside the glass cooler! Talk to Barnaby at the counter to buy supplies.',
        ],
      },
      {
        id: 'shop_clock',
        mapId: 'pawn_valley_shop',
        x: 5,
        y: 0,
        title: 'General Store Wall Clock',
        lines: [
          'Barnaby keeps the store open around the clock for traveling chess players!',
        ],
      },
      {
        id: 'shop_cooler_2',
        mapId: 'pawn_valley_shop',
        x: 6,
        y: 1,
        title: 'Blunder Juice Cooler · Berry Fork',
        specialAction: 'blunder_juice_ad',
        adVariant: 'cooler',
        lines: [
          'Chilled Berry Fork Blunder Juice cans lined up neatly behind condensation-kissed glass.',
        ],
      },
      {
        id: 'shop_art_right',
        mapId: 'pawn_valley_shop',
        x: 7,
        y: 0,
        title: 'Pawn Valley Merchant Plaque',
        lines: [
          '"Barnaby\'s General Store — Serving Board Town & Pawn Valley Challengers for 20 Years."',
        ],
      },
      {
        id: 'shop_cooler_3',
        mapId: 'pawn_valley_shop',
        x: 8,
        y: 1,
        title: 'Blunder Juice Cooler · Classic Mint',
        specialAction: 'blunder_juice_ad',
        adVariant: 'cooler',
        lines: [
          'Classic Mint Blunder Juice! Refreshing, crisp, and 100% sanctioned at Grandmaster Plateau.',
        ],
      },
      {
        id: 'shop_window_ne',
        mapId: 'pawn_valley_shop',
        x: 9,
        y: 0,
        title: 'Storefront Window',
        lines: [
          'Warm sunlight streams across Barnaby\'s neat aisles of chess books and gleaming clocks.',
        ],
      },
      {
        id: 'shop_shelf_ne',
        mapId: 'pawn_valley_shop',
        x: 10,
        y: 1,
        title: 'Travel Chess Sets',
        lines: [
          'Magnetic pocket boards, wooden pawns, and velvet drawstring piece bags.',
        ],
      },
      {
        id: 'shop_shelf_ne2',
        mapId: 'pawn_valley_shop',
        x: 11,
        y: 1,
        title: 'Collector Display',
        lines: [
          'Barnaby pays top coin for rare Lucky Rings and collectibles found out on the routes!',
        ],
      },
      {
        id: 'shop_aisle_left',
        mapId: 'pawn_valley_shop',
        x: 2,
        y: 5,
        title: 'Bargain Chess Books',
        lines: [
          'Handy scoresheets, wooden pencils, and beginner strategy pamphlets.',
        ],
      },
      {
        id: 'shop_aisle_right',
        mapId: 'pawn_valley_shop',
        x: 10,
        y: 5,
        title: 'Tournament Clocks Display',
        lines: [
          'Analog wind-up chess clocks with satisfying brass buttons on top.',
        ],
      },
    ],
  },

  pawn_valley_school: {
    id: 'pawn_valley_school',
    name: 'Pawn Valley Tactics School',
    subtitle: 'Pawn Valley · Chess Fundamentals Hall',
    isInterior: true,
    ambientTheme: 'home',
    rows: [
      '##O#zzzz#q#O##',
      '#k_5_______Xk#',
      '#____________#',
      '#___uuuuuu___#',
      '#_t_uu3uuu_t_#',
      '#___uuuuuu___#',
      '#_t________t_#',
      '#_o________o_#',
      '#_____EE_____#',
      '##############',
    ],
    warps: [
      { x: 6, y: 8, targetMap: 'pawn_valley', targetX: 5, targetY: 8, targetFacing: 'down' },
      { x: 7, y: 8, targetMap: 'pawn_valley', targetX: 5, targetY: 8, targetFacing: 'down' },
    ],
    interactions: [
      {
        id: 'school_books_1',
        mapId: 'pawn_valley_school',
        x: 1,
        y: 1,
        title: 'Beginner Puzzle Books',
        lines: [
          'Stacks of "1001 Mate-in-One Puzzles" with chalk dust along the covers.',
        ],
      },
      {
        id: 'school_lectern',
        mapId: 'pawn_valley_school',
        x: 3,
        y: 1,
        title: "Instructor Nora's Lectern",
        lines: [
          'Nora\'s lesson plan is open: "Step 1: Look for Checks. Step 2: Look for Captures. Step 3: Look for Threats!"',
        ],
      },
      {
        id: 'school_board_1',
        mapId: 'pawn_valley_school',
        x: 4,
        y: 0,
        title: 'Tactics Chalkboard · Forks',
        lines: [
          '[CHALKBOARD] LESSON 1 — THE FORK: Attack two valuable enemy pieces at once! Knights are sneaky fork masters.',
        ],
      },
      {
        id: 'school_board_2',
        mapId: 'pawn_valley_school',
        x: 5,
        y: 0,
        title: 'Tactics Chalkboard · Pins',
        lines: [
          '[CHALKBOARD] LESSON 2 — THE PIN: Freeze an enemy piece in front of their King or Queen with a Bishop, Rook, or Queen!',
        ],
      },
      {
        id: 'school_board_3',
        mapId: 'pawn_valley_school',
        x: 6,
        y: 0,
        title: 'Tactics Chalkboard · Checkmate vs Stalemate',
        lines: [
          '[CHALKBOARD] LESSON 3 — AVOID STALEMATE: When winning by a Queen, give check or leave the enemy King a legal square until checkmate!',
        ],
      },
      {
        id: 'school_board_4',
        mapId: 'pawn_valley_school',
        x: 7,
        y: 0,
        title: 'Tactics Chalkboard · Castling',
        lines: [
          '[CHALKBOARD] LESSON 4 — CASTLE EARLY: Tuck your King safely behind pawns and activate your Rook in one smooth move!',
        ],
      },
      {
        id: 'school_clock',
        mapId: 'pawn_valley_school',
        x: 9,
        y: 0,
        title: 'Classroom Wall Clock',
        lines: [
          'A quiet pendulum clock ticking steadily over the classroom.',
        ],
      },
      {
        id: 'school_pc',
        mapId: 'pawn_valley_school',
        x: 11,
        y: 1,
        title: 'Tactics Drill Computer',
        specialAction: 'tactics_puzzles',
        lines: [
          'The classroom PC is loaded with Instructor Nora\'s Interactive Tactics Puzzles! Ready to solve a few?',
        ],
      },
      {
        id: 'school_books_2',
        mapId: 'pawn_valley_school',
        x: 12,
        y: 1,
        title: 'Class Roster',
        lines: [
          'Student notes show Champion Marigold used to teach weekend pawn-endgame classes right here!',
        ],
      },
      {
        id: 'school_puzzle_station',
        mapId: 'pawn_valley_school',
        x: 6,
        y: 4,
        title: 'Classroom Tactics Puzzle Station',
        specialAction: 'tactics_puzzles',
        lines: [
          'A glowing puzzle desk set up with Forks, Pins, Skewers, and Checkmate-in-1 challenges!',
          'Solve puzzles to earn bonus pocket money and sharpen your tactical eye.',
        ],
      },
    ],
  },
};

export const WORLD_NPCS: NpcData[] = [
  // FAMILY HOME (LIVING ROOM & KITCHEN)
  {
    id: 'mom',
    name: 'Mom',
    title: 'Board Town · Home Champion',
    mapId: 'home_interior',
    x: 4,
    y: 4,
    facing: 'right',
    wanderRadius: 1,
    sprite: 'mom',
    isChessPlayer: true,
    baseRating: 110,
    openingStyle: 'classical',
    rewardMoney: 50,
    lossPenalty: 0,
    dialogue: {
      greeting: [
        'Happy 10th birthday, sweetheart! Don\'t forget to open your birthday present on the rug and say hi to Fischer.',
        'Want to play a quick birthday game with Mom before you head outside?',
      ],
      nightGreeting: [
        'Still up on your birthday? Pawn Valley\'s Chess Club stays open late—want a cozy warm-up game with Mom first?',
      ],
      afterWin: [
        'Oh, wonderful checkmate! You really did inherit your Dad\'s tactical spark. Here is some extra pocket money for the road!',
      ],
      afterLoss: [
        'Haha, Mom still remembers a trick or two! You can always practice upstairs in your room or play me again whenever you like.',
      ],
    },
  },
  {
    id: 'dad',
    name: 'Dad',
    title: 'Retired Chess Legend',
    mapId: 'home_interior',
    x: 3,
    y: 5,
    facing: 'left',
    wanderRadius: 1,
    sprite: 'dad',
    isChessPlayer: true,
    isTutorial: true,
    baseRating: 120,
    openingStyle: 'classical',
    rewardMoney: 60,
    lossPenalty: 0,
    dialogue: {
      greeting: [
        'Happy tenth birthday, kiddo! Every great chess journey starts right here at the kitchen table.',
        'Before we play our warm-up match—do you already know how all the chess pieces move, or want me to walk you through each piece first?',
      ],
      afterWin: [
        'Brilliant game! You\'ve got real board vision. Take this pocket money and head north up Route 1 toward Pawn Valley when you\'re ready!',
      ],
      afterLoss: [
        'Great effort! Remember, every loss is just a free lesson. Sit at your chessboard upstairs anytime you want to test out moves!',
      ],
    },
  },

  // BOARD TOWN
  {
    id: 'board_town_greeter',
    name: 'Toby',
    title: 'Board Town Neighbor',
    mapId: 'board_town',
    x: 12,
    y: 7,
    facing: 'left',
    wanderRadius: 2,
    sprite: 'villager_m',
    isChessPlayer: true,
    baseRating: 115,
    openingStyle: 'classical',
    rewardMoney: 75,
    lossPenalty: 15,
    dialogue: {
      greeting: [
        'Hey birthday kid! Heard you\'re setting off north up Route 1 to collect all eight regional badges!',
        'Did you hear the rumor about a retired grandmaster whose Rating is over 9,000? Nobody knows if it\'s real, haha. Care for a quick match?',
      ],
      nightGreeting: [
        'The streetlamps on the checkered plaza look extra cozy tonight, huh? Still up for a casual match?',
      ],
      afterWin: [
        'Whoa, sharp moves! You\'re definitely ready for Route 1 and Pawn Valley.',
      ],
      afterLoss: [
        'Good game! Don\'t worry—losing costs way less than winning earns, and you can rematch me anytime.',
      ],
    },
  },
  {
    id: 'board_town_elsa',
    name: 'Elsa',
    title: 'Chess Radio Fan',
    mapId: 'board_town',
    x: 6,
    y: 11,
    facing: 'right',
    wanderRadius: 2,
    sprite: 'villager_f',
    isChessPlayer: true,
    baseRating: 130,
    openingStyle: 'solid',
    rewardMoney: 80,
    lossPenalty: 15,
    dialogue: {
      greeting: [
        'I listen to the Queen City Chess Radio every morning! Press START anytime to check your Player Card, Town Map, Bag, or Manual Save.',
        'I\'ve been studying solid openings from the broadcast—care to test your skills against me?',
      ],
      nightGreeting: [
        'They say over in Dusk Hollow there\'s a secret speakeasy chess club that only opens between 8 PM and 4 AM. Want a late-night game right here?',
      ],
      afterWin: [
        'Bravo! That felt like a Queen City broadcast game! Keep climbing the regional ladder!',
      ],
      afterLoss: [
        'Aha, those radio lessons paid off! Come back for a rematch anytime you pass through Board Town.',
      ],
    },
  },

  // ROUTE 1
  {
    id: 'hiker_milo',
    name: 'Milo',
    title: 'Trail Tactician',
    mapId: 'route_1',
    x: 8,
    y: 13,
    facing: 'down',
    wanderRadius: 2,
    sprite: 'milo',
    isChessPlayer: true,
    baseRating: 145,
    openingStyle: 'aggressive',
    rewardMoney: 90,
    lossPenalty: 18,
    dialogue: {
      greeting: [
        'Nothing beats fresh meadow air and a folding chessboard on the road north to Pawn Valley!',
        'I always keep a can of Blunder Juice in my pack. Want a friendly rated match right here on Route 1?',
      ],
      afterWin: [
        'Haha, clean tactics! Cross the east brook bridge and check the northern grass—folks sometimes drop valuable chess gear out here.',
      ],
      afterLoss: [
        'Tough fight! Shake it off and visit Coach Arthur in Pawn Valley if you want a Post-Game Review.',
      ],
    },
  },
  {
    id: 'jon_rival',
    name: 'Jon',
    title: 'Rival · Caro-Kann Devotee',
    mapId: 'route_1',
    x: 8,
    y: 4,
    facing: 'down',
    wanderRadius: 1,
    sprite: 'jon',
    isChessPlayer: true,
    isRival: true,
    baseRating: 100, // GDD §7.1: Jon starts at 100 Rating!
    openingStyle: 'caro_kann', // GDD §7.2: Jon plays the Caro-Kann Defense as Black!
    rewardMoney: 120,
    lossPenalty: 20,
    dialogue: {
      greeting: [
        'Hey! You\'re finally heading north from Board Town too? I\'m Jon—we\'re both starting at the bottom of the ladder.',
        'My mom was a chess champion, so I\'ve been studying the Caro-Kann Defense nonstop. Let\'s play our first rival match right now!',
      ],
      afterWin: [
        'No way—you broke through my Caro-Kann! Don\'t get comfortable though. I\'m heading past Pawn Valley soon, and next time we meet in Knight Harbor, I\'ll be way stronger!',
      ],
      afterLoss: [
        'Ha! The Caro-Kann holds strong! Keep practicing on your bedroom board or in Pawn Valley—I want you at full strength at Grandmaster Plateau!',
      ],
    },
  },

  // PAWN VALLEY OVERWORLD
  {
    id: 'farmer_clara',
    name: 'Clara',
    title: 'Pawn Valley Grower',
    mapId: 'pawn_valley',
    x: 8,
    y: 6,
    facing: 'down',
    wanderRadius: 2,
    sprite: 'farmer',
    isChessPlayer: true,
    baseRating: 170,
    openingStyle: 'solid',
    rewardMoney: 105,
    lossPenalty: 20,
    dialogue: {
      greeting: [
        'Welcome to Pawn Valley! Here we tend our wheat in the morning and study pawn endgames by afternoon.',
        'Want a warm-up game before you step inside the Northeast Chess Club?',
      ],
      nightGreeting: [
        'Evening! The pumpkins are tucked in for the night, and the Chess Club lamps are glowing bright. Care for a game?',
      ],
      afterWin: [
        'What patience! You\'ve got a real shot at beating Champion Marigold inside the club.',
      ],
      afterLoss: [
        'My pawn chain held firm! Pop over to Barnaby\'s General Store on the east side for a Blunder Juice if you want an extra safety net.',
      ],
    },
  },
  {
    id: 'kid_sammy',
    name: 'Sammy',
    title: 'Blunder Juice Superfan',
    mapId: 'pawn_valley',
    x: 15,
    y: 13,
    facing: 'up',
    wanderRadius: 2,
    sprite: 'kid',
    isChessPlayer: true,
    baseRating: 125,
    openingStyle: 'aggressive',
    rewardMoney: 75,
    lossPenalty: 15,
    dialogue: {
      greeting: [
        'Did you know Blunder Juice is totally legal even at Grandmaster Plateau?! Barnaby sells White & Black Bracelets right behind me too!',
        'I just drank a Citrus Gambit—wanna play a fast, scrappy chess match right now?!',
      ],
      afterWin: [
        'Whoa, you crushed my attack! Maybe I need TWO cans of Blunder Juice next time, haha!',
      ],
      afterLoss: [
        'Yes!! Citrus Gambit power!! Come rematch me whenever you want!',
      ],
    },
  },

  // PAWN VALLEY CHESS CLUB
  {
    id: 'club_member_pip',
    name: 'Pip',
    title: 'Pawn Valley Club Regular',
    mapId: 'pawn_valley_club',
    x: 3,
    y: 5,
    facing: 'right',
    wanderRadius: 2,
    sprite: 'kid',
    isChessPlayer: true,
    baseRating: 185,
    openingStyle: 'classical',
    rewardMoney: 110,
    lossPenalty: 22,
    dialogue: {
      greeting: [
        'Welcome to the Pawn Valley Chess Club! Everyone here is warming up for the seasonal ladder.',
        'Want to test your openings against me before challenging Champion Marigold?',
      ],
      afterWin: [
        'Nice checkmate! Talk to Coach Arthur on the right if you want a move-by-move review of our game.',
      ],
      afterLoss: [
        'Gotcha! Remember, you can get a Post-Game Review from Coach Arthur as many times as you like.',
      ],
    },
  },
  {
    id: 'coach_arthur',
    name: 'Coach Arthur',
    title: 'Club Coach & Analyst',
    mapId: 'pawn_valley_club',
    x: 12,
    y: 4,
    facing: 'left',
    sprite: 'coach_arthur',
    isChessPlayer: true,
    isCoach: true,
    baseRating: 235,
    openingStyle: 'solid',
    rewardMoney: 165,
    lossPenalty: 30,
    dialogue: {
      greeting: [
        'Good day, young player! I\'m Coach Arthur. I offer Daily Tactical Coaching (+Rating), Unlimited Post-Game Reviews, AND I\'m always happy to sit down for a rated sparring match myself!',
      ],
      afterWin: [
        'Extraordinary! You actually bested your own coach over the board! Every lesson is paying off.',
      ],
      afterLoss: [
        'A fine instructive game! Open a Post-Game Review with me anytime and we will inspect every move together.',
      ],
    },
  },
  {
    id: 'champion_marigold',
    name: 'Champion Marigold',
    title: 'Pawn Valley Town Champion',
    mapId: 'pawn_valley_club',
    x: 7,
    y: 2,
    facing: 'down',
    sprite: 'champion_marigold',
    isChessPlayer: true,
    isChampion: true,
    badgeId: 1,
    baseRating: 200, // GDD §5.2 provisional baseline Badge 1 champion Rating: 200 (scales with difficulty!)
    openingStyle: 'solid',
    rewardMoney: 350,
    lossPenalty: 60,
    dialogue: {
      greeting: [
        'Welcome, challenger! I\'m Marigold, Champion of Pawn Valley. Every great chess player starts by respecting the humble pawn.',
        'Whether it\'s sunny noon or starry midnight, my board is always set. Ready to play for the Harvest Pawn Badge?',
      ],
      afterWin: [
        'Magnificent! You played with heart and clarity. I proudly present you with the Harvest Pawn Badge—your first step toward Grandmaster Plateau!',
      ],
      afterLoss: [
        'Well fought! Never be discouraged by a loss—visit Coach Arthur to review our game, try the club puzzle table, and challenge me again whenever you\'re ready!',
      ],
    },
  },

  // PAWN VALLEY SHOP
  {
    id: 'shopkeeper_barnaby',
    name: 'Barnaby',
    title: 'General Store Owner',
    mapId: 'pawn_valley_shop',
    x: 6,
    y: 4,
    facing: 'down',
    sprite: 'shopkeeper',
    isChessPlayer: true,
    isShopkeeper: true,
    baseRating: 155,
    openingStyle: 'classical',
    rewardMoney: 95,
    lossPenalty: 20,
    dialogue: {
      greeting: [
        'Welcome to Barnaby\'s General Store! Fresh Blunder Juice on ice, tournament Bracelets, and top coin for rare collectibles—plus I keep a travel board behind the counter if you want a quick game!',
      ],
      afterWin: [
        'Well played! You cleaned my clock faster than a holiday rush on Blunder Juice! Here\'s your purse!',
      ],
      afterLoss: [
        'Haha, running a chess store sharpens the eye! Browse the shelves or challenge me again anytime.',
      ],
    },
  },

  // JON'S HOUSE (BOARD TOWN)
  {
    id: 'jons_mom',
    name: 'Elena',
    title: "Jon's Mom · Former Champ",
    mapId: 'jons_house',
    x: 3,
    y: 4,
    facing: 'right',
    wanderRadius: 1,
    sprite: 'elena',
    isChessPlayer: true,
    baseRating: 165,
    openingStyle: 'caro_kann',
    rewardMoney: 115,
    lossPenalty: 15,
    dialogue: {
      greeting: [
        'Happy birthday, neighbor! Jon rushed north up Route 1 ten minutes ago muttering about his Caro-Kann preparation!',
        'I taught Jon everything he knows about the Caro-Kann Defense—would you like a warm-up match against me first?',
      ],
      afterWin: [
        'What a brilliant attack! Jon is going to be shocked when he sees how strongly you play!',
      ],
      afterLoss: [
        'The Caro-Kann takes patience to crack! Come back for another practice game anytime you like.',
      ],
    },
  },

  // PROF. ROOK'S STUDY HALL (BOARD TOWN LAB)
  {
    id: 'prof_rook',
    name: 'Prof. Rook',
    title: 'Chessoto Federation Head',
    mapId: 'board_town_lab',
    x: 7,
    y: 2,
    facing: 'down',
    wanderRadius: 1,
    sprite: 'prof_rook',
    isChessPlayer: true,
    baseRating: 195,
    openingStyle: 'classical',
    rewardMoney: 150,
    lossPenalty: 25,
    dialogue: {
      greeting: [
        'Ah, welcome to the Board Town Study Hall! Every match you play across Chessoto helps me catalogue the region\'s greatest chess games for our Grand Archive!',
        'Try our Endgame Puzzle Station on the left, inspect the showcase sets on the right—and if you feel bold, care to play a game for the Archive against an old professor?',
      ],
      afterWin: [
        'Remarkable! You play with the poise of a future Grandmaster Plateau contender! Head north to Pawn Valley with pride.',
      ],
      afterLoss: [
        'Splendid fight! Remember: develop every piece toward the center and keep your King safe. Rematch me anytime!',
      ],
    },
  },
  {
    id: 'lab_aide_leo',
    name: 'Aide Leo',
    title: 'Federation Researcher',
    mapId: 'board_town_lab',
    x: 3,
    y: 6,
    facing: 'right',
    wanderRadius: 2,
    sprite: 'lab_aide',
    isChessPlayer: true,
    baseRating: 135,
    openingStyle: 'solid',
    rewardMoney: 85,
    lossPenalty: 15,
    dialogue: {
      greeting: [
        'I help Prof. Rook archive thousands of classic games from across Chessoto! Every town on the regional map has its own club style.',
        'Want to play a quick study match right here in the Study Hall?',
      ],
      afterWin: [
        'Whoa, I\'m logging that game straight into our archive! Sharp finish!',
      ],
      afterLoss: [
        'Great match! Try the golden Endgame Puzzle Station behind me if you want a quick refresher.',
      ],
    },
  },

  // PAWN VALLEY TACTICS SCHOOL
  {
    id: 'school_nora',
    name: 'Instructor Nora',
    title: 'Pawn Valley Tactics Teacher',
    mapId: 'pawn_valley_school',
    x: 5,
    y: 2,
    facing: 'down',
    wanderRadius: 1,
    sprite: 'instructor_nora',
    isChessPlayer: true,
    baseRating: 175,
    openingStyle: 'solid',
    rewardMoney: 115,
    lossPenalty: 20,
    dialogue: {
      greeting: [
        'Welcome to the Pawn Valley Tactics School! Read the chalkboard behind me or step up to the center Puzzle Station for playable Forks, Pins, and Mate-in-1 drills!',
        'Ready to put those tactics to the test in a classroom match against me?',
      ],
      afterWin: [
        'A+ performance! With tactics like that, Champion Marigold is in for a real battle!',
      ],
      afterLoss: [
        'Good try! Look for checks, captures, and threats on every turn—come back for a rematch anytime!',
      ],
    },
  },
  {
    id: 'school_benny',
    name: 'Benny',
    title: 'Tactics Student',
    mapId: 'pawn_valley_school',
    x: 3,
    y: 6,
    facing: 'left',
    wanderRadius: 1,
    sprite: 'kid',
    isChessPlayer: true,
    baseRating: 115,
    openingStyle: 'aggressive',
    rewardMoney: 70,
    lossPenalty: 10,
    dialogue: {
      greeting: [
        'I\'m studying knight forks so I can finally beat Pip at the Chess Club!',
        'Hey—wanna play a practice match with me between lessons?',
      ],
      afterWin: [
        'Aw man, you spotted my knight fork! Thanks for the awesome game!',
      ],
      afterLoss: [
        'Woohoo! The chalkboard lessons actually worked!! Rematch me whenever you want!',
      ],
    },
  },
];

export const WORLD_COLLECTIBLES: WorldCollectible[] = [
  // =========================================================================
  // LOOSE OPENING PAGES (10 scattered pages — completes all 24 Library pages!)
  // =========================================================================
  {
    id: 'page_caro_p3',
    mapId: 'jons_house',
    x: 11,
    y: 2,
    itemId: 'opening_page',
    quantity: 1,
    label: 'Scattered Page · Caro-Kann Defense',
    openingPageId: 'caro_p3',
  },
  {
    id: 'page_qg_p3',
    mapId: 'board_town_lab',
    x: 13,
    y: 5,
    itemId: 'opening_page',
    quantity: 1,
    label: "Scattered Page · Queen's Gambit",
    openingPageId: 'qg_p3',
  },
  {
    id: 'page_sicilian_p2',
    mapId: 'board_town',
    x: 10,
    y: 17,
    itemId: 'opening_page',
    quantity: 1,
    label: 'Scattered Page · Sicilian Defense',
    openingPageId: 'sicilian_p2',
  },
  {
    id: 'page_sicilian_p3',
    mapId: 'pawn_valley_school',
    x: 9,
    y: 6,
    itemId: 'opening_page',
    quantity: 1,
    label: 'Scattered Page · Sicilian Defense',
    openingPageId: 'sicilian_p3',
  },
  {
    id: 'page_french_p2',
    mapId: 'board_town',
    x: 2,
    y: 13,
    itemId: 'opening_page',
    quantity: 1,
    label: 'Scattered Page · French Defense',
    openingPageId: 'french_p2',
  },
  {
    id: 'page_french_p3',
    mapId: 'pawn_valley',
    x: 2,
    y: 15,
    itemId: 'opening_page',
    quantity: 1,
    label: 'Scattered Page · French Defense',
    openingPageId: 'french_p3',
  },
  {
    id: 'page_ruy_p2',
    mapId: 'route_1',
    x: 3,
    y: 2,
    itemId: 'opening_page',
    quantity: 1,
    label: 'Scattered Page · Ruy Lopez',
    openingPageId: 'ruy_p2',
  },
  {
    id: 'page_ruy_p3',
    mapId: 'pawn_valley_club',
    x: 13,
    y: 2,
    itemId: 'opening_page',
    quantity: 1,
    label: 'Scattered Page · Ruy Lopez',
    openingPageId: 'ruy_p3',
  },
  {
    id: 'page_kid_p2',
    mapId: 'route_1',
    x: 17,
    y: 13,
    itemId: 'opening_page',
    quantity: 1,
    label: "Scattered Page · King's Indian Defense",
    openingPageId: 'kid_p2',
  },
  {
    id: 'page_kid_p3',
    mapId: 'pawn_valley',
    x: 10,
    y: 1,
    itemId: 'opening_page',
    quantity: 1,
    label: "Scattered Page · King's Indian Defense",
    openingPageId: 'kid_p3',
  },

  // =========================================================================
  // CHESS STUDY BOOKS (Portable Puzzle, Tactics & Endgame Books!)
  // =========================================================================
  {
    id: 'world_tactics_book',
    mapId: 'pawn_valley_school',
    x: 4,
    y: 6,
    itemId: 'tactics_book',
    quantity: 1,
    label: 'Tactics Handbook',
  },
  {
    id: 'world_puzzle_book',
    mapId: 'route_1',
    x: 15,
    y: 2,
    itemId: 'puzzle_book',
    quantity: 1,
    label: 'Pocket Puzzle Book',
  },
  {
    id: 'world_endgame_book',
    mapId: 'board_town_lab',
    x: 2,
    y: 8,
    itemId: 'endgame_book',
    quantity: 1,
    label: 'Endgame Manual',
  },

  // =========================================================================
  // WORLD TREASURES & ITEMS
  // =========================================================================
  {
    id: 'route1_lucky_ring',
    mapId: 'route_1',
    x: 17,
    y: 8,
    itemId: 'lucky_ring',
    quantity: 1,
    label: 'Lucky Ring',
  },
  {
    id: 'pawn_valley_free_juice',
    mapId: 'pawn_valley',
    x: 21,
    y: 14,
    itemId: 'blunder_juice',
    quantity: 1,
    label: 'Blunder Juice',
  },
];

/**
 * Extra regional characters populating the Player Phone's local Regional Leaderboard
 * so the wider Kanto-inspired Chessoto region feels alive even in this Vertical Slice.
 */
export const REGIONAL_LEADERBOARD_ROSTER: Array<{
  id: string;
  name: string;
  displayName?: string;
  title: string;
  town: string;
  baseRating: number;
  fixedRating?: boolean;
}> = [
  { id: 'reg_t3_champ', name: 'Rowan', title: 'Rook Ridge Champion (Badge 2)', town: 'Rook Ridge', baseRating: 250 },
  { id: 'reg_t4_champ', name: 'spokes_champ', displayName: 'Evelyn', title: 'Knight Harbor Champion (Badge 3)', town: 'Knight Harbor', baseRating: 350 },
  { id: 'reg_queen_champ', name: 'Victoria', title: 'Queen City Champion (Badge 4)', town: 'Queen City', baseRating: 400 },
  { id: 'reg_t6_champ', name: 'Marina', title: 'Bishop Bay Champion (Badge 5)', town: 'Bishop Bay', baseRating: 500 },
  { id: 'reg_night_champ', name: 'Nocturne', title: 'Night Club Champion (Badge 6)', town: 'Dusk Hollow (8PM–4AM)', baseRating: 600 },
  { id: 'reg_t8_champ', name: 'Gideon', title: 'Castle Grove Champion (Badge 7)', town: 'Castle Grove', baseRating: 800 },
  { id: 'reg_t9_champ', name: 'Aurelia', title: 'Check Island Champion (Badge 8)', town: 'Check Island', baseRating: 1000 },
];

export interface RegionMapNode {
  id: string;
  name: string;
  kind: 'town' | 'route' | 'championship';
  xPercent: number;
  yPercent: number;
  badgeNumber?: number;
  mapId?: MapId;
  notes: string;
  connections: string[];
}

/**
 * Kanto-aligned Chessoto Regional Map:
 * Southwest coast Board Town (Pallet) -> North via Route 1 -> Pawn Valley (Viridian)
 * -> North to Rook Ridge (Pewter) -> East to Knight Harbor (Cerulean) -> South to Queen City (Saffron)
 * -> South to Bishop Bay (Vermilion), East to Dusk Hollow (Lavender), Southwest loop to Castle Grove (Fuchsia/Celadon)
 * -> Sea crossing to Check Island (Cinnabar) -> Northwest gate from Pawn Valley up to Grandmaster Plateau (Indigo Plateau)!
 */
export const REGIONAL_MAP_NODES: RegionMapNode[] = [
  {
    id: 'board_town',
    name: 'Board Town',
    kind: 'town',
    xPercent: 26,
    yPercent: 72,
    mapId: 'board_town',
    notes: 'Starting village · Your 2-story Home, Bedroom Practice Board & Chess Study Hall',
    connections: ['route_1', 'check_island'],
  },
  {
    id: 'route_1',
    name: 'Route 1 · Opening Meadow',
    kind: 'route',
    xPercent: 26,
    yPercent: 61,
    mapId: 'route_1',
    notes: 'Northbound country road · Milo, Rival Jon & hidden collectibles',
    connections: ['board_town', 'pawn_valley'],
  },
  {
    id: 'pawn_valley',
    name: 'Pawn Valley',
    kind: 'town',
    xPercent: 26,
    yPercent: 49,
    badgeNumber: 1,
    mapId: 'pawn_valley',
    notes: 'Badge #1 · Harvest Pawn Club, Barnaby\'s Store & Championship West Gate',
    connections: ['route_1', 'rook_ridge', 'championship'],
  },
  {
    id: 'rook_ridge',
    name: 'Rook Ridge',
    kind: 'town',
    xPercent: 26,
    yPercent: 28,
    badgeNumber: 2,
    notes: 'Badge #2 · Mountain Stone Club (Planned Expansion)',
    connections: ['pawn_valley', 'knight_harbor'],
  },
  {
    id: 'knight_harbor',
    name: 'Knight Harbor',
    kind: 'town',
    xPercent: 60,
    yPercent: 28,
    badgeNumber: 3,
    notes: 'Badge #3 · Northern Canal Town, Bike Shop & Jon Encounter',
    connections: ['rook_ridge', 'queen_city', 'dusk_hollow'],
  },
  {
    id: 'queen_city',
    name: 'Queen City',
    kind: 'town',
    xPercent: 60,
    yPercent: 46,
    badgeNumber: 4,
    notes: 'Badge #4 · Central Chess Metropolis & Radio Tower',
    connections: ['knight_harbor', 'bishop_bay', 'dusk_hollow', 'castle_grove'],
  },
  {
    id: 'bishop_bay',
    name: 'Bishop Bay',
    kind: 'town',
    xPercent: 60,
    yPercent: 65,
    badgeNumber: 5,
    notes: 'Badge #5 · Harbor Port Club & Jon Encounter',
    connections: ['queen_city', 'castle_grove'],
  },
  {
    id: 'dusk_hollow',
    name: 'Dusk Hollow',
    kind: 'town',
    xPercent: 80,
    yPercent: 46,
    badgeNumber: 6,
    notes: 'Badge #6 · Eastern Town · Secret Night Club (8PM–4AM)',
    connections: ['knight_harbor', 'queen_city', 'castle_grove'],
  },
  {
    id: 'castle_grove',
    name: 'Castle Grove',
    kind: 'town',
    xPercent: 52,
    yPercent: 82,
    badgeNumber: 7,
    notes: 'Badge #7 · Southern Sanctuary Club & Jon Encounter',
    connections: ['queen_city', 'bishop_bay', 'dusk_hollow', 'check_island'],
  },
  {
    id: 'check_island',
    name: 'Check Island',
    kind: 'town',
    xPercent: 26,
    yPercent: 88,
    badgeNumber: 8,
    notes: 'Badge #8 · Southern Island Fortress · Final Qualification Club',
    connections: ['board_town', 'castle_grove'],
  },
  {
    id: 'championship',
    name: 'Grandmaster Plateau',
    kind: 'championship',
    xPercent: 12,
    yPercent: 26,
    notes: 'Northwest Peak · Requires All 8 Badges · Regional Championship!',
    connections: ['pawn_valley'],
  },
];
