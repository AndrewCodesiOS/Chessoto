import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Move, type PieceSymbol, type Square } from 'chess.js';
import type { CompletedGameRecord, InventoryEntry, ItemId, NpcData } from '../game/types';
import {
  chooseOpponentMove,
  evaluateMoveForBlunder,
  getCoachHint,
  type CoachHintResult,
} from '../game/chessEngine';
import { calculateRatingChange } from '../game/rating';
import { ChessotoItemArt } from './ChessotoArt';
import { sound } from '../game/audio';
import { ChessPieceSvg } from './ChessPieceSvg';

interface BlunderRejectAnim {
  stage: 'moving' | 'landed' | 'retracting';
  from: Square;
  to: Square;
  pieceType: PieceSymbol;
  pieceColor: 'w' | 'b';
  playedSan: string;
}

const PIECE_NAMES: Record<PieceSymbol, string> = {
  p: 'Pawn',
  n: 'Knight',
  b: 'Bishop',
  r: 'Rook',
  q: 'Queen',
  k: 'King',
};

const PIECE_VALUES: Record<PieceSymbol, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 100,
};

const TUT_FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;

function sqToRC(sq: string): { r: number; c: number } {
  return { r: 8 - Number(sq[1]), c: TUT_FILES.indexOf(sq[0] as (typeof TUT_FILES)[number]) };
}

function rcToSq(r: number, c: number): Square | null {
  if (r < 0 || r > 7 || c < 0 || c > 7) return null;
  return `${TUT_FILES[c]}${8 - r}` as Square;
}

/**
 * Pure board scanner returning all squares attacked by `attackerColor`,
 * plus the specific squares attacked from each piece square.
 */
function scanBoardAttacks(chess: Chess, attackerColor: 'w' | 'b'): {
  allAttacked: Set<Square>;
  byOrigin: Map<Square, Set<Square>>;
} {
  const board = chess.board();
  const allAttacked = new Set<Square>();
  const byOrigin = new Map<Square, Set<Square>>();

  const add = (origin: Square, r: number, c: number) => {
    const target = rcToSq(r, c);
    if (!target) return;
    allAttacked.add(target);
    let set = byOrigin.get(origin);
    if (!set) {
      set = new Set<Square>();
      byOrigin.set(origin, set);
    }
    set.add(target);
  };

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const cell = board[r][c];
      if (!cell || cell.color !== attackerColor) continue;
      const origin = cell.square;

      if (cell.type === 'p') {
        const dr = attackerColor === 'w' ? -1 : 1;
        add(origin, r + dr, c - 1);
        add(origin, r + dr, c + 1);
      } else if (cell.type === 'n') {
        const jumps = [
          [-2, -1], [-2, 1], [-1, -2], [-1, 2],
          [1, -2], [1, 2], [2, -1], [2, 1],
        ];
        for (const [dr, dc] of jumps) add(origin, r + dr, c + dc);
      } else if (cell.type === 'k') {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (dr !== 0 || dc !== 0) add(origin, r + dr, c + dc);
          }
        }
      } else {
        const dirs: [number, number][] = [];
        if (cell.type === 'b' || cell.type === 'q') {
          dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
        }
        if (cell.type === 'r' || cell.type === 'q') {
          dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
        }
        for (const [dr, dc] of dirs) {
          let nr = r + dr;
          let nc = c + dc;
          while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
            add(origin, nr, nc);
            if (board[nr][nc] !== null) break;
            nr += dr;
            nc += dc;
          }
        }
      }
    }
  }

  return { allAttacked, byOrigin };
}

function buildDadPlayerMoveFeedback(moved: Move, chessAfter: Chess, plyCount: number): string {
  const pieceName = PIECE_NAMES[moved.piece];
  const oppMoves = chessAfter.moves({ verbose: true });
  const canDadCaptureMoved = oppMoves.some((m) => m.to === moved.to);
  const whiteAttacks = scanBoardAttacks(chessAfter, 'w').allAttacked;
  const isMovedDefended = whiteAttacks.has(moved.to);

  if (moved.san === 'O-O' || moved.san === 'O-O-O') {
    return `Dad: "Awesome castling (${moved.san})! Your King is tucked safely behind Pawns and your Rook stepped right into the game."`;
  }
  if (moved.promotion) {
    const promoName = PIECE_NAMES[moved.promotion as PieceSymbol] ?? 'Queen';
    return `Dad: "Whoa—Pawn Promotion to a ${promoName}! Pushing a Pawn all the way to the 8th rank is a huge game-changer!"`;
  }
  if (chessAfter.inCheck()) {
    if (canDadCaptureMoved && !isMovedDefended && PIECE_VALUES[moved.piece] >= 3) {
      return `Dad: "Check with ${moved.san}! Tip: always check if your ${pieceName} on ${moved.to} has a defender backing it up before giving check."`;
    }
    return `Dad: "Check with ${moved.san}! Attacking my King forces me to stop my plan and defend right away."`;
  }
  if (moved.captured) {
    const capName = PIECE_NAMES[moved.captured];
    const capVal = PIECE_VALUES[moved.captured];
    const myVal = PIECE_VALUES[moved.piece];
    if (capVal > myVal) {
      return `Dad: "Great find (${moved.san})! Capturing my ${capName} with a ${pieceName} wins valuable material!"`;
    }
    if (canDadCaptureMoved && !isMovedDefended && myVal > capVal) {
      return `Dad: "You captured my ${capName} (${moved.san})—careful though, I can recapture your ${pieceName} on ${moved.to}!"`;
    }
    return `Dad: "Nice capture (${moved.san})! Taking my ${capName} weakens my army—now watch if I can recapture."`;
  }
  if (
    canDadCaptureMoved &&
    !isMovedDefended &&
    PIECE_VALUES[moved.piece] >= 3
  ) {
    return `Dad: "Heads up on ${moved.san}—your ${pieceName} landed on ${moved.to} where I can reach it without a defender! Always scan enemy lines first."`;
  }
  if (
    moved.piece === 'p' &&
    plyCount <= 10 &&
    ['e4', 'd4', 'c4', 'e3', 'd3'].includes(moved.to)
  ) {
    return `Dad: "Smart center push (${moved.san})! Controlling the middle squares gives your Bishops and Knights open roads to develop."`;
  }
  if (moved.piece === 'n' && plyCount <= 14 && moved.from[1] === '1') {
    return `Dad: "Great development (${moved.san})! Bringing Knights toward the center early helps control key squares—and gets you closer to castling."`;
  }
  if (moved.piece === 'b' && plyCount <= 14 && moved.from[1] === '1') {
    return `Dad: "Nice Bishop move (${moved.san})! Developing your Bishop opens a long diagonal and clears the back row so you can castle."`;
  }
  if (moved.piece === 'q' && plyCount <= 8) {
    return `Dad: "Bold early Queen move (${moved.san})! Just be careful—bringing your Queen out early lets smaller pieces chase her around."`;
  }
  if (moved.piece === 'k' && plyCount <= 16) {
    return `Dad: "Careful moving your King early (${moved.san})—once the King moves, you can't castle later. Keep him sheltered!"`;
  }
  if (moved.piece === 'r' && ['d', 'e', 'c', 'f'].includes(moved.to[0])) {
    return `Dad: "Strong Rook move (${moved.san})! Rooks love central and open files where Pawns aren't blocking their laser beams."`;
  }
  if (moved.piece === 'p' && Number(moved.to[1]) >= 6) {
    return `Dad: "Go, Pawn, go (${moved.san})! Getting close to the 8th rank—if it reaches the end, it promotes into a Queen!"`;
  }
  return `Dad: "Solid move (${moved.san})—I see what you're setting up with your ${pieceName}! Let me think..."`;
}

function buildDadOpponentMoveExplanation(
  moved: Move,
  chessAfter: Chess,
  plyCount: number,
  playerColor: 'w' | 'b'
): string {
  const movedName = PIECE_NAMES[moved.piece];
  const movedVal = PIECE_VALUES[moved.piece];
  const playerMoves = chessAfter.moves({ verbose: true });
  const dadColor: 'w' | 'b' = playerColor === 'w' ? 'b' : 'w';

  // 1. Check: explain the 3 ways out of check clearly
  if (chessAfter.inCheck()) {
    return `Dad played ${moved.san} — Check! Your King is attacked. Remember the 3 escapes: Move your King to safety, Block the line, or Capture my ${movedName} on ${moved.to}!`;
  }

  const dadAttacks = scanBoardAttacks(chessAfter, dadColor);
  const playerAttacks = scanBoardAttacks(chessAfter, playerColor);

  // 2. Dad captured a piece: explain recapture / defense
  if (moved.captured) {
    const capName = PIECE_NAMES[moved.captured];
    const canRecapture = playerMoves.some((m) => m.to === moved.to);
    if (canRecapture) {
      return `Dad played ${moved.san}, capturing your ${capName}! Look closely at ${moved.to}—you can recapture my ${movedName} to keep the trade even!`;
    }
    return `Dad played ${moved.san} and won your ${capName}! Before each move, scan which of your pieces are undefended so you don't lose them for free.`;
  }

  // 3. Dad castled
  if (moved.san === 'O-O' || moved.san === 'O-O-O') {
    const playerCanCastle = playerMoves.some((m) => m.san === 'O-O' || m.san === 'O-O-O');
    if (playerCanCastle) {
      return `Dad castled (${moved.san}) to protect my King and activate my Rook. Good news—your path to Castle is clear too! Tap your King and move 2 squares toward your Rook.`;
    }
    return `Dad castled (${moved.san})! That hides my King safely behind Pawns and brings my Rook into the fight. Try clearing pieces to castle yours too!`;
  }

  // 4. Scan if Dad's newly moved piece now directly threatens a valuable player piece
  const newlyAttackedSquares = dadAttacks.byOrigin.get(moved.to) ?? new Set<Square>();
  let biggestThreat: { sq: Square; type: PieceSymbol; defended: boolean } | null = null;
  for (const sq of newlyAttackedSquares) {
    const target = chessAfter.get(sq);
    if (!target || target.color !== playerColor || target.type === 'k') continue;
    const defended = playerAttacks.allAttacked.has(sq);
    const worthWarning =
      (!defended && PIECE_VALUES[target.type] >= 1) ||
      PIECE_VALUES[target.type] > movedVal;
    if (!worthWarning) continue;
    if (
      !biggestThreat ||
      PIECE_VALUES[target.type] > PIECE_VALUES[biggestThreat.type] ||
      (PIECE_VALUES[target.type] === PIECE_VALUES[biggestThreat.type] && !defended && biggestThreat.defended)
    ) {
      biggestThreat = { sq, type: target.type, defended };
    }
  }

  if (biggestThreat) {
    const tName = PIECE_NAMES[biggestThreat.type];
    if (!biggestThreat.defended) {
      return `Dad played ${moved.san} — heads up! My ${movedName} is now attacking your undefended ${tName} on ${biggestThreat.sq}. Move it to safety, defend it, or capture my ${movedName}!`;
    }
    return `Dad played ${moved.san} — watch out! My ${movedName} is chasing your higher-value ${tName} on ${biggestThreat.sq}. Consider moving it out of danger!`;
  }

  // 5. Did Dad leave his newly moved piece unguarded where the player can win it?
  const captureOnMoved = playerMoves.find((m) => m.to === moved.to);
  if (captureOnMoved) {
    const dadDefendsMoved = dadAttacks.allAttacked.has(moved.to);
    const capturerVal = PIECE_VALUES[captureOnMoved.piece];
    if ((!dadDefendsMoved && movedVal >= 3) || movedVal > capturerVal) {
      return `Dad played ${moved.san} — psst, check ${moved.to}! I left my ${movedName} vulnerable. Always scan for free captures after your opponent moves!`;
    }
  }

  // 6. Opening guidance (first 12 plies)
  const playerCanCastle = playerMoves.some((m) => m.san === 'O-O' || m.san === 'O-O-O');
  if (playerCanCastle && plyCount >= 6 && plyCount <= 16) {
    return `Dad played ${moved.san}. Nice job clearing the back row—you can Castle right now! Move your King 2 squares toward your Rook to keep him safe.`;
  }
  if (plyCount <= 10) {
    if (moved.piece === 'p' && ['e5', 'd5', 'c5', 'e6', 'd6'].includes(moved.to)) {
      return `Dad played ${moved.san} to claim center space and open lines for my pieces. On your turn, keep developing Knights and Bishops toward the center!`;
    }
    if (moved.piece === 'n') {
      return `Dad played ${moved.san} to jump my Knight into the action. Notice how Knights control lots of center squares—try developing one of your Knights or Bishops too!`;
    }
    if (moved.piece === 'b') {
      return `Dad played ${moved.san}, activating my Bishop on a long diagonal. Keep developing new pieces instead of moving the same piece twice!`;
    }
  }

  // 7. Piece-specific middlegame/endgame explanations + practical tips
  const tips = [
    'Before moving, run the 3-step check: Checks, Captures, and Threats!',
    'Try to keep every piece guarded by a Pawn or teammate so nothing hangs for free.',
    'Look for a "fork"—one piece attacking two of mine at the same time!',
    'Bring your Rooks to open files where no Pawns block their path.',
    'If you are ahead in pieces, trading equal pieces makes the endgame easier to win!',
  ];
  const tip = tips[Math.floor(plyCount / 2) % tips.length];

  if (moved.piece === 'r') {
    return `Dad slid my Rook to ${moved.to} (${moved.san}) to control that line. ${tip}`;
  }
  if (moved.piece === 'q') {
    return `Dad moved my Queen to ${moved.to} (${moved.san})—watch all straight and diagonal lines she sees! ${tip}`;
  }
  if (moved.piece === 'p') {
    return `Dad pushed a Pawn (${moved.san}) to gain space and guard nearby squares. ${tip}`;
  }
  if (moved.piece === 'k') {
    return `Dad stepped my King (${moved.san}) to a safer square. ${tip}`;
  }
  return `Dad played ${moved.san} to reposition my ${movedName}. ${tip}`;
}

interface PieceLessonConfig {
  id: PieceSymbol;
  name: string;
  valueLabel: string;
  summary: string;
  tryPrompt: string;
  startSq: Square;
  setup: Record<string, { type: PieceSymbol; color: 'w' | 'b' }>;
}

const PIECE_LESSONS: PieceLessonConfig[] = [
  {
    id: 'p',
    name: 'PAWN',
    valueLabel: '1 PT · FRONT LINE',
    summary:
      'Pawns march straight forward 1 square—or 2 squares on their very first move. They capture 1 square DIAGONALLY forward, and promote to a Queen if they reach the top rank!',
    tryPrompt: 'Tap a glowing square to march forward 1 or 2 squares, or capture diagonally!',
    startSq: 'e2',
    setup: {
      e2: { type: 'p', color: 'w' },
      d3: { type: 'p', color: 'b' },
      f5: { type: 'p', color: 'b' },
    },
  },
  {
    id: 'n',
    name: 'KNIGHT',
    valueLabel: '3 PTS · THE JUMPER',
    summary:
      'Knights leap in an L-shape: 2 squares one way, then 1 square sideways. The Knight is the ONLY piece that can jump right over other pieces!',
    tryPrompt: 'Notice your Pawns blocking every side—tap any glowing L-shape square to hop right over them!',
    startSq: 'd4',
    setup: {
      d4: { type: 'n', color: 'w' },
      d5: { type: 'p', color: 'w' },
      d3: { type: 'p', color: 'w' },
      c4: { type: 'p', color: 'w' },
      e4: { type: 'p', color: 'w' },
      f5: { type: 'p', color: 'b' },
      c6: { type: 'p', color: 'b' },
    },
  },
  {
    id: 'b',
    name: 'BISHOP',
    valueLabel: '3 PTS · DIAGONALS',
    summary:
      'Bishops glide diagonally as far as the lane is clear. Each Bishop stays on its own square color all game, and stops if blocked by a friendly piece.',
    tryPrompt: 'Slide your Bishop along the open diagonals to capture the Black Pawns!',
    startSq: 'd4',
    setup: {
      d4: { type: 'b', color: 'w' },
      f2: { type: 'p', color: 'w' },
      g7: { type: 'p', color: 'b' },
      b6: { type: 'p', color: 'b' },
    },
  },
  {
    id: 'r',
    name: 'ROOK',
    valueLabel: '5 PTS · STRAIGHT LINES',
    summary:
      'Rooks zoom straight up, down, left, or right across any number of open squares. They are powerhouses on open lanes and crucial for Castling!',
    tryPrompt: 'Charge your Rook straight up or sideways to capture the Black Pawns!',
    startSq: 'd4',
    setup: {
      d4: { type: 'r', color: 'w' },
      b4: { type: 'p', color: 'w' },
      d7: { type: 'p', color: 'b' },
      h4: { type: 'p', color: 'b' },
    },
  },
  {
    id: 'q',
    name: 'QUEEN',
    valueLabel: '9 PTS · ALL 8 DIRECTIONS',
    summary:
      'The Queen combines the Rook AND the Bishop—she slides straight OR diagonally in every direction! Guard her well, because she is your strongest attacker.',
    tryPrompt: 'Sweep the Queen straight or diagonally to capture all three targets!',
    startSq: 'd4',
    setup: {
      d4: { type: 'q', color: 'w' },
      d7: { type: 'p', color: 'b' },
      g7: { type: 'p', color: 'b' },
      a4: { type: 'p', color: 'b' },
    },
  },
  {
    id: 'k',
    name: 'KING & CASTLING',
    valueLabel: 'PRICELESS · PROTECT!',
    summary:
      'The King steps 1 square in any direction and can NEVER step into danger. Once per game, move 2 squares toward your Rook (tap g1) to CASTLE! Trap the enemy King with no escape to win by Checkmate!',
    tryPrompt: 'Step 1 square in any direction—or tap the golden g1 square to try Castling!',
    startSq: 'e1',
    setup: {
      e1: { type: 'k', color: 'w' },
      h1: { type: 'r', color: 'w' },
      d2: { type: 'p', color: 'b' },
    },
  },
];

function computeLessonLegalMoves(
  pieceType: PieceSymbol,
  fromSq: Square,
  board: Record<string, { type: PieceSymbol; color: 'w' | 'b' }>,
  hasMoved: boolean
): Map<Square, { capture: boolean; castle?: boolean }> {
  const map = new Map<Square, { capture: boolean; castle?: boolean }>();
  const { r, c } = sqToRC(fromSq);

  if (pieceType === 'p') {
    const oneUp = rcToSq(r - 1, c);
    if (oneUp && !board[oneUp]) {
      map.set(oneUp, { capture: false });
      const twoUp = rcToSq(r - 2, c);
      if (!hasMoved && r === 6 && twoUp && !board[twoUp]) {
        map.set(twoUp, { capture: false });
      }
    }
    for (const dc of [-1, 1]) {
      const diag = rcToSq(r - 1, c + dc);
      if (diag && board[diag]?.color === 'b') {
        map.set(diag, { capture: true });
      }
    }
  } else if (pieceType === 'n') {
    const jumps = [
      [-2, -1], [-2, 1], [-1, -2], [-1, 2],
      [1, -2], [1, 2], [2, -1], [2, 1],
    ];
    for (const [dr, dc] of jumps) {
      const sq = rcToSq(r + dr, c + dc);
      if (!sq) continue;
      const occ = board[sq];
      if (!occ) map.set(sq, { capture: false });
      else if (occ.color === 'b') map.set(sq, { capture: true });
    }
  } else if (pieceType === 'k') {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const sq = rcToSq(r + dr, c + dc);
        if (!sq) continue;
        const occ = board[sq];
        if (!occ) map.set(sq, { capture: false });
        else if (occ.color === 'b') map.set(sq, { capture: true });
      }
    }
    if (
      !hasMoved &&
      fromSq === 'e1' &&
      board['h1']?.type === 'r' &&
      board['h1']?.color === 'w' &&
      !board['f1'] &&
      !board['g1']
    ) {
      map.set('g1', { capture: false, castle: true });
    }
  } else {
    const dirs: [number, number][] = [];
    if (pieceType === 'b' || pieceType === 'q') {
      dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
    }
    if (pieceType === 'r' || pieceType === 'q') {
      dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
    }
    for (const [dr, dc] of dirs) {
      let nr = r + dr;
      let nc = c + dc;
      while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
        const sq = rcToSq(nr, nc)!;
        const occ = board[sq];
        if (!occ) {
          map.set(sq, { capture: false });
        } else {
          if (occ.color === 'b') map.set(sq, { capture: true });
          break;
        }
        nr += dr;
        nc += dc;
      }
    }
  }

  return map;
}

interface PieceTutorialPanelProps {
  mode: 'pregame' | 'midgame';
  onStartGame?: () => void;
  onBackToPrep?: () => void;
  onCloseMidgame?: () => void;
}

const PieceTutorialPanel: React.FC<PieceTutorialPanelProps> = ({
  mode,
  onStartGame,
  onBackToPrep,
  onCloseMidgame,
}) => {
  const [lessonIdx, setLessonIdx] = useState(0);
  const lesson = PIECE_LESSONS[lessonIdx];

  const [demoBoard, setDemoBoard] = useState<Record<string, { type: PieceSymbol; color: 'w' | 'b' }>>(
    () => ({ ...PIECE_LESSONS[0].setup })
  );
  const [activeSq, setActiveSq] = useState<Square>(PIECE_LESSONS[0].startSq);
  const [activeType, setActiveType] = useState<PieceSymbol>(PIECE_LESSONS[0].id);
  const [hasMoved, setHasMoved] = useState(false);
  const [demoLastMove, setDemoLastMove] = useState<{ from: string; to: string } | null>(null);
  const [dadNote, setDadNote] = useState<string>(PIECE_LESSONS[0].tryPrompt);

  const loadLesson = (idx: number) => {
    const next = PIECE_LESSONS[idx];
    setLessonIdx(idx);
    setDemoBoard({ ...next.setup });
    setActiveSq(next.startSq);
    setActiveType(next.id);
    setHasMoved(false);
    setDemoLastMove(null);
    setDadNote(next.tryPrompt);
  };

  const legalMoves = useMemo(
    () => computeLessonLegalMoves(activeType, activeSq, demoBoard, hasMoved),
    [activeType, activeSq, demoBoard, hasMoved]
  );

  const handleDemoClick = (sq: Square) => {
    const moveInfo = legalMoves.get(sq);
    if (!moveInfo) return;

    const nextBoard = { ...demoBoard };
    delete nextBoard[activeSq];

    let nextType: PieceSymbol = activeType;
    let feedback = `Dad: "Nice! That's how the ${PIECE_NAMES[activeType]} moves—try another glowing square or press NEXT!"`;

    if (moveInfo.castle) {
      nextBoard['g1'] = { type: 'k', color: 'w' };
      delete nextBoard['h1'];
      nextBoard['f1'] = { type: 'r', color: 'w' };
      sound.playChessMove();
      feedback =
        'Dad: "CASTLED! Your King jumped 2 squares to g1 and your Rook hopped over to f1—one of the best safety moves in chess!"';
    } else if (activeType === 'p' && sq[1] === '8') {
      nextType = 'q';
      nextBoard[sq] = { type: 'q', color: 'w' };
      sound.playPickup();
      feedback =
        'Dad: "PROMOTION! Your Pawn reached the 8th rank and became a mighty Queen! Try sliding her around!"';
    } else {
      nextBoard[sq] = { type: activeType, color: 'w' };
      if (moveInfo.capture) {
        sound.playChessCapture();
        const remainingTargets = Object.values(nextBoard).filter((p) => p.color === 'b').length;
        if (remainingTargets === 0) {
          feedback = `Dad: "Awesome capture! You cleared all the targets with the ${PIECE_NAMES[activeType]}! Ready for the next piece?"`;
        } else if (activeType === 'p') {
          feedback =
            'Dad: "Bullseye! Pawns always capture 1 square diagonally forward—never straight ahead!"';
        } else if (activeType === 'n') {
          feedback =
            'Dad: "Boing! Your Knight hopped right over the Pawns in an L-shape to snag that target!"';
        } else {
          feedback = `Dad: "Clean capture with the ${PIECE_NAMES[activeType]}! ${remainingTargets} target${remainingTargets === 1 ? '' : 's'} left on the board."`;
        }
      } else {
        sound.playChessMove();
        if (activeType === 'p' && activeSq[1] === '2' && sq[1] === '4') {
          feedback =
            'Dad: "Double step! Pawns can leap 2 squares on their very first move—now look diagonally at f5!"';
        } else if (activeType === 'n') {
          feedback =
            'Dad: "Clean L-shaped jump! Notice how Knights always land on the opposite square color."';
        }
      }
    }

    setDemoBoard(nextBoard);
    setActiveSq(sq);
    setActiveType(nextType);
    setHasMoved(true);
    setDemoLastMove({ from: activeSq, to: sq });
    setDadNote(feedback);
  };

  return (
    <div className="p-1.5 sm:p-2.5 bg-[#234532] flex-1 min-h-0 flex flex-col md:grid md:grid-cols-[minmax(0,1fr)_264px] gap-1.5 sm:gap-2.5 items-center overflow-hidden">
      {/* Interactive Practice Board */}
      <div className="flex flex-col items-center justify-center w-full shrink-0 gap-1">
        {/* Compact 6-Piece Tab Bar */}
        <div className="w-full max-w-[min(92vw,42dvh)] md:max-w-[min(410px,74dvh)] grid grid-cols-6 gap-1">
          {PIECE_LESSONS.map((item, idx) => {
            const active = idx === lessonIdx;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  sound.playDialogueBlip();
                  loadLesson(idx);
                }}
                className={`py-0.5 px-1 flex flex-col items-center justify-center cursor-pointer ${
                  active ? 'rpg-btn-primary' : 'rpg-btn'
                }`}
                title={item.name}
              >
                <div className="w-5 h-5 sm:w-6 sm:h-6">
                  <ChessPieceSvg type={item.id} color="w" />
                </div>
                <span className="font-display text-[8px] leading-none mt-0.5 truncate max-w-full">
                  {item.id === 'k' ? 'KING' : item.name}
                </span>
              </button>
            );
          })}
        </div>

        <div className="w-full max-w-[min(92vw,42dvh)] md:max-w-[min(410px,74dvh)] rpg-wood-panel p-1.5 box-border">
          <div className="relative w-full aspect-square border-2 border-[#1c1109] bg-[#1c1109] overflow-hidden box-border">
            <div className="grid grid-cols-8 grid-rows-8 w-full h-full">
              {RANKS.map((rank, rIdx) =>
                FILES.map((file, fIdx) => {
                  const sq = `${file}${rank}` as Square;
                  const isLight = (rIdx + fIdx) % 2 === 0;
                  const piece = demoBoard[sq];
                  const isActive = sq === activeSq;
                  const isLast = demoLastMove && (demoLastMove.from === sq || demoLastMove.to === sq);
                  const moveInfo = legalMoves.get(sq);

                  let bgClass = isLight ? 'bg-[#efe2c4]' : 'bg-[#4f7a53]';
                  if (isLast) bgClass = isLight ? 'bg-[#f4df89]' : 'bg-[#8ea547]';
                  if (moveInfo?.castle) bgClass = 'bg-[#e6b83c]';
                  if (isActive) bgClass = 'bg-[#e3ae3b]';

                  return (
                    <button
                      key={sq}
                      type="button"
                      onClick={() => handleDemoClick(sq)}
                      className={`relative min-w-0 min-h-0 w-full h-full p-0 m-0 border-0 block overflow-hidden focus:outline-none ${bgClass} ${
                        moveInfo ? 'cursor-pointer' : 'cursor-default'
                      }`}
                      aria-label={`Practice square ${sq}`}
                    >
                      {fIdx === 0 && (
                        <span
                          className={`absolute top-0.5 left-1 font-mono-nums text-[9px] sm:text-[10px] leading-none pointer-events-none select-none z-10 ${
                            isLight ? 'text-[#4f7a53]' : 'text-[#efe2c4]'
                          }`}
                        >
                          {rank}
                        </span>
                      )}
                      {rIdx === 7 && (
                        <span
                          className={`absolute bottom-0.5 right-1 font-mono-nums text-[9px] sm:text-[10px] leading-none pointer-events-none select-none z-10 ${
                            isLight ? 'text-[#4f7a53]' : 'text-[#efe2c4]'
                          }`}
                        >
                          {file}
                        </span>
                      )}

                      {piece && (
                        <div className="absolute inset-[7%] pointer-events-none flex items-center justify-center">
                          <ChessPieceSvg type={piece.type} color={piece.color} />
                        </div>
                      )}

                      {moveInfo && !moveInfo.capture && !moveInfo.castle && (
                        <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 bg-black/40 pointer-events-none" />
                      )}
                      {moveInfo && moveInfo.capture && (
                        <span className="absolute inset-1 border-[3px] border-[#b91c1c]/80 pointer-events-none" />
                      )}
                      {moveInfo?.castle && (
                        <span className="absolute inset-0.5 border-2 border-[#fff3b0] flex items-center justify-center font-display text-[7px] text-[#2b1a0e] pointer-events-none">
                          O-O
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Right / Bottom Dad's Lesson Ledger */}
      <div className="w-full flex-1 md:flex-none flex flex-col gap-1.5 sm:gap-2 md:h-full md:max-h-[min(450px,80dvh)] min-h-0">
        <div className="rpg-parchment p-2.5 space-y-1.5 flex-1 min-h-0 overflow-y-auto flex flex-col">
          <div className="flex items-center justify-between gap-2 border-b-2 border-[#c9a66b] pb-1 shrink-0">
            <div>
              <div className="font-display text-xs sm:text-sm text-[#2b1a0e] leading-tight">
                {lessonIdx + 1}/6 · {lesson.name}
              </div>
              <div className="font-mono-nums text-xs font-bold text-[#7c5222] leading-tight">
                {lesson.valueLabel}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                sound.playDialogueBlip();
                loadLesson(lessonIdx);
              }}
              className="rpg-btn px-2 py-0.5 font-display text-[9px] cursor-pointer shrink-0"
            >
              RESET
            </button>
          </div>

          <p className="text-xs sm:text-[13px] text-[#2b1a0e] leading-snug">{lesson.summary}</p>

          <div className="p-2 bg-[#efe4c6] border-2 border-[#b58b4c] text-xs text-[#3b2511] leading-snug">
            {dadNote}
          </div>

          <div className="mt-auto pt-1.5 space-y-1.5 shrink-0">
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                disabled={lessonIdx === 0}
                onClick={() => {
                  sound.playDialogueBlip();
                  loadLesson(lessonIdx - 1);
                }}
                className="rpg-btn py-1.5 font-display text-[10px] cursor-pointer disabled:opacity-45"
              >
                ◀ PREV PIECE
              </button>
              <button
                type="button"
                disabled={lessonIdx === PIECE_LESSONS.length - 1}
                onClick={() => {
                  sound.playDialogueBlip();
                  loadLesson(lessonIdx + 1);
                }}
                className="rpg-btn-primary py-1.5 font-display text-[10px] cursor-pointer disabled:opacity-45"
              >
                NEXT PIECE ▶
              </button>
            </div>

            {mode === 'pregame' ? (
              <div className="flex gap-1.5">
                {onBackToPrep && (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playDialogueBlip();
                      onBackToPrep();
                    }}
                    className="rpg-btn px-2.5 py-2 font-display text-[10px] cursor-pointer shrink-0"
                  >
                    ITEMS
                  </button>
                )}
                <button
                  type="button"
                  onClick={onStartGame}
                  className="flex-1 rpg-btn-green py-2 font-display text-[11px] sm:text-xs cursor-pointer"
                >
                  ▶ START GAME WITH DAD
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  sound.playDialogueBlip();
                  onCloseMidgame?.();
                }}
                className="w-full rpg-btn-green py-2 font-display text-xs cursor-pointer"
              >
                ▶ BACK TO MATCH
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

function getOpponentStartChatter(opponent: NpcData, playerColor: 'w' | 'b'): string {
  if (opponent.isTutorial) {
    return 'Dad: "You play White, so you move first! Tap any White piece to see its legal squares. Tip: start by pushing a center Pawn (e2→e4 or d2→d4) or bringing out a Knight!"';
  }
  if (opponent.id === 'mom_board_town') {
    return 'Mom: "Take your time, sweetheart! Good chess starts with calm breathing and watching the whole board."';
  }
  if (opponent.isRival) {
    return playerColor === 'w'
      ? 'Jon: "You have White! Try 1. e4 and see how you handle my Caro-Kann Defense!"'
      : 'Jon: "I\'ve got White this time. Ready to test your opening prep?"';
  }
  if (opponent.id === 'prof_rook') {
    return 'Prof. Rook: "Let us see how your opening principles hold up in a real laboratory match!"';
  }
  if (opponent.id === 'instructor_nora') {
    return 'Instructor Nora: "Remember our school rule—checks, captures, and threats on every single turn!"';
  }
  if (opponent.id === 'shopkeeper_barnaby') {
    return 'Barnaby: "Settle in! Nothing beats a crisp game over the shop counter."';
  }
  if (opponent.id === 'coach_arthur') {
    return 'Coach Arthur: "Play with a plan—control the center, castle early, and watch every loose piece."';
  }
  if (opponent.isChampion) {
    return `${opponent.name}: "For the Harvest Pawn Badge! Show me your sharpest game."`;
  }
  return `${opponent.name}: "Good luck—let's have a fine match!"`;
}

function getOpponentMoveBanter(
  opponent: NpcData,
  san: string,
  captured: boolean,
  inCheck: boolean,
  plyCount: number
): string {
  if (opponent.openingStyle === 'caro_kann' && san === 'c6' && plyCount <= 2) {
    return 'Jon: "1...c6! Solid as stone—that\'s the Caro-Kann Defense!"';
  }
  if (opponent.openingStyle === 'caro_kann' && san === 'd5' && plyCount <= 4) {
    return 'Jon: "And 2...d5 to challenge your center right away!"';
  }
  if (
    opponent.openingStyle === 'caro_kann' &&
    plyCount === 6 &&
    (san === 'Bf5' || san === 'cxd5' || san === 'dxe4')
  ) {
    return `Jon: "${san}! Classic Caro-Kann theory—your move!"`;
  }
  if (san === 'O-O' || san === 'O-O-O') {
    if (opponent.id === 'instructor_nora') {
      return `Instructor Nora castled (${san}) — "King tucked away safely! Don't forget yours."`;
    }
    if (opponent.id === 'prof_rook') {
      return `Prof. Rook castled (${san}) — "King safety first, then the Rooks enter the fray!"`;
    }
    return `${opponent.name} castled (${san}) to shelter their King. Your turn!`;
  }
  if (inCheck) {
    if (opponent.id === 'leader_marigold') {
      return `Marigold played ${san} — "Check! Let's see how you defend under pressure."`;
    }
    if (opponent.id === 'jon_rival') {
      return `Jon played ${san} — "Check! Careful now!"`;
    }
    return `${opponent.name} played ${san} — Check! Protect your King.`;
  }
  if (captured) {
    if (opponent.isTutorial) {
      return `Dad played ${san} and captured a piece—see if you can recapture or counterattack!`;
    }
    if (opponent.id === 'instructor_nora') {
      return `Instructor Nora played ${san} — "Spotted a loose piece! Look if you can recapture."`;
    }
    if (opponent.id === 'leader_marigold') {
      return `Marigold played ${san} — "A sharp exchange! Show me your reply."`;
    }
    return `${opponent.name} captured with ${san}. Your turn!`;
  }
  return `${opponent.name} played ${san}. Your turn!`;
}

interface ChessMatchModalProps {
  opponent: NpcData;
  opponentRating: number;
  playerName: string;
  playerRating: number;
  inventory: InventoryEntry[];
  startInPieceTutorial?: boolean;
  onConsumeItem: (itemId: ItemId) => void;
  onFinishMatch: (outcome: {
    result: 'win' | 'loss' | 'draw';
    ratingDelta: number;
    moneyDelta: number;
    badgeEarned?: number;
    record: CompletedGameRecord;
  }) => void;
  onCancel: () => void;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

export const ChessMatchModal: React.FC<ChessMatchModalProps> = ({
  opponent,
  opponentRating,
  playerName,
  playerRating,
  inventory,
  startInPieceTutorial = false,
  onConsumeItem,
  onFinishMatch,
  onCancel,
}) => {
  const [phase, setPhase] = useState<'prep' | 'piece_tutorial' | 'playing' | 'summary'>(
    opponent.isTutorial && startInPieceTutorial ? 'piece_tutorial' : 'prep'
  );
  const [showPieceGuide, setShowPieceGuide] = useState(false);
  // Pre-match checkbox only; active match uses strictly 0 or 1 charge
  const [useBlunderJuice, setUseBlunderJuice] = useState(false);
  const [blunderJuiceCharges, setBlunderJuiceCharges] = useState<number>(0);
  const [blunderJuiceSpent, setBlunderJuiceSpent] = useState<boolean>(false);
  const [selectedColorPref, setSelectedColorPref] = useState<'random' | 'w' | 'b'>(
    opponent.isTutorial ? 'w' : 'random'
  );
  const [playerColor, setPlayerColor] = useState<'w' | 'b'>('w');

  const chessRef = useRef<Chess>(new Chess());
  const movesSanRef = useRef<string[]>([]);
  const fensHistoryRef = useRef<string[]>([chessRef.current.fen()]);
  const blunderTimersRef = useRef<number[]>([]);

  const [fen, setFen] = useState<string>(chessRef.current.fen());
  const [fensHistory, setFensHistory] = useState<string[]>([chessRef.current.fen()]);
  const [movesSan, setMovesSan] = useState<string[]>([]);
  const [selectedSq, setSelectedSq] = useState<Square | null>(null);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{ from: Square; to: Square } | null>(null);
  const [blunderRejectAnim, setBlunderRejectAnim] = useState<BlunderRejectAnim | null>(null);
  const [botThinking, setBotThinking] = useState(false);
  const [tableChatter, setTableChatter] = useState<string>('');
  const [coachHint, setCoachHint] = useState<CoachHintResult | null>(null);
  const [matchResult, setMatchResult] = useState<{
    result: 'win' | 'loss' | 'draw';
    outcomeTag: 'CHECKMATE' | 'STALEMATE' | 'DRAW' | 'RESIGNED';
    reason: string;
    ratingDelta: number;
    moneyDelta: number;
    badgeEarned?: number;
    record: CompletedGameRecord;
  } | null>(null);

  const clearBlunderTimers = () => {
    for (const id of blunderTimersRef.current) {
      window.clearTimeout(id);
    }
    blunderTimersRef.current = [];
  };

  useEffect(() => {
    return () => clearBlunderTimers();
  }, []);

  const countItem = (id: ItemId) => inventory.find((e) => e.itemId === id)?.quantity ?? 0;
  const blunderJuiceQty = countItem('blunder_juice');
  const whiteBraceletQty = countItem('white_bracelet');
  const blackBraceletQty = countItem('black_bracelet');
  const hasChessBook =
    countItem('tactics_book') > 0 ||
    countItem('puzzle_book') > 0 ||
    countItem('endgame_book') > 0 ||
    countItem('chess_book') > 0;
  const hasLuckyRing = countItem('lucky_ring') > 0;

  const boardChess = useMemo(() => new Chess(fen), [fen]);
  const isPlayerTurn =
    phase === 'playing' &&
    boardChess.turn() === playerColor &&
    !botThinking &&
    !blunderRejectAnim;

  const legalTargets = useMemo(() => {
    if (!selectedSq || !isPlayerTurn) return new Map<string, boolean>();
    const moves = boardChess.moves({ square: selectedSq, verbose: true });
    const map = new Map<string, boolean>();
    for (const m of moves) {
      map.set(m.to, Boolean(m.captured));
    }
    return map;
  }, [selectedSq, boardChess, isPlayerTurn]);

  const startMatch = () => {
    clearBlunderTimers();
    let assignedColor: 'w' | 'b' = 'w';
    if (opponent.isTutorial) {
      assignedColor = 'w';
    } else if (selectedColorPref === 'w' && whiteBraceletQty > 0) {
      onConsumeItem('white_bracelet');
      assignedColor = 'w';
    } else if (selectedColorPref === 'b' && blackBraceletQty > 0) {
      onConsumeItem('black_bracelet');
      assignedColor = 'b';
    } else if (opponent.openingStyle === 'caro_kann') {
      // Give the player White by default against Jon so he reliably showcases his signature Caro-Kann Defense!
      assignedColor = 'w';
    } else {
      assignedColor = Math.random() < 0.5 ? 'w' : 'b';
    }

    const armedJuice = useBlunderJuice && blunderJuiceQty > 0;
    if (armedJuice) {
      onConsumeItem('blunder_juice');
    }
    setUseBlunderJuice(false);
    setBlunderJuiceCharges(armedJuice ? 1 : 0);
    setBlunderJuiceSpent(false);

    chessRef.current = new Chess();
    const initialFen = chessRef.current.fen();
    movesSanRef.current = [];
    fensHistoryRef.current = [initialFen];

    setPlayerColor(assignedColor);
    setFen(initialFen);
    setFensHistory([initialFen]);
    setMovesSan([]);
    setLastMove(null);
    setSelectedSq(null);
    setBlunderRejectAnim(null);
    setCoachHint(null);
    setMatchResult(null);
    setShowPieceGuide(false);
    setPhase('playing');

    setTableChatter(getOpponentStartChatter(opponent, assignedColor));
    sound.playChessMove();
  };

  const concludeGame = (
    finalChess: Chess,
    finalMoves: string[],
    finalFens: string[],
    resigned = false
  ) => {
    let result: 'win' | 'loss' | 'draw' = 'draw';
    let outcomeTag: 'CHECKMATE' | 'STALEMATE' | 'DRAW' | 'RESIGNED' = 'DRAW';
    let reason = 'Draw by rule.';
    let finalChatter = `${opponent.name}: "That ends in a draw!"`;

    if (resigned) {
      result = 'loss';
      outcomeTag = 'RESIGNED';
      reason = 'You resigned the match.';
      finalChatter = `${opponent.name}: "Good game! Come back for a rematch anytime."`;
    } else if (finalChess.isCheckmate()) {
      outcomeTag = 'CHECKMATE';
      const winnerColor = finalChess.turn() === 'w' ? 'b' : 'w';
      result = winnerColor === playerColor ? 'win' : 'loss';
      reason =
        result === 'win'
          ? `Checkmate! You trapped ${opponent.name}'s King.`
          : `Checkmate — ${opponent.name} trapped your King.`;
      finalChatter =
        result === 'win'
          ? `${opponent.name}: "Checkmate! Well played—I had no escape!"`
          : `${opponent.name}: "Checkmate! Good match—let's play again soon."`;
    } else if (finalChess.isStalemate()) {
      result = 'draw';
      outcomeTag = 'STALEMATE';
      const stalematedSide = finalChess.turn() === playerColor ? 'You have' : `${opponent.name} has`;
      reason = `Stalemate — ${stalematedSide} no legal moves, and the King is not in check.`;
      finalChatter = `${opponent.name}: "Stalemate! Not in check, but no legal moves left—so it's a draw."`;
    } else if (finalChess.isInsufficientMaterial()) {
      result = 'draw';
      outcomeTag = 'DRAW';
      reason = 'Draw by insufficient material — neither side can force checkmate.';
      finalChatter = `${opponent.name}: "Not enough pieces left to checkmate—draw!"`;
    } else if (finalChess.isThreefoldRepetition()) {
      result = 'draw';
      outcomeTag = 'DRAW';
      reason = 'Draw by threefold repetition — the same board position occurred three times.';
      finalChatter = `${opponent.name}: "Same position three times—that's a repetition draw!"`;
    } else if (finalChess.isDrawByFiftyMoves()) {
      result = 'draw';
      outcomeTag = 'DRAW';
      reason = 'Draw by the 50-move rule without a capture or pawn move.';
      finalChatter = `${opponent.name}: "Fifty quiet moves in a row—that's a draw!"`;
    }

    const ratingDelta = calculateRatingChange(playerRating, opponentRating, result, hasChessBook);
    const winReward = opponent.rewardMoney ?? 100;
    const lossFee = opponent.lossPenalty ?? 20;
    const moneyDelta =
      result === 'win' ? winReward : result === 'loss' ? -lossFee : Math.round(winReward * 0.25);

    const record: CompletedGameRecord = {
      id: `game_${Date.now()}`,
      opponentId: opponent.id,
      opponentName: opponent.name,
      opponentRating,
      playerColor,
      result,
      pgn: finalChess.pgn(),
      movesSan: finalMoves,
      fens: finalFens,
      playedAt: new Date().toISOString(),
      ratingDelta,
      reviewed: false,
    };

    if (result === 'win') sound.playVictory();
    else if (result === 'loss') sound.playLoss();
    else sound.playPickup();

    setTableChatter(finalChatter);
    setMatchResult({
      result,
      outcomeTag,
      reason,
      ratingDelta,
      moneyDelta,
      badgeEarned: result === 'win' ? opponent.badgeId : undefined,
      record,
    });
    setPhase('summary');
  };

  useEffect(() => {
    if (phase !== 'playing') return;
    if (blunderRejectAnim) return;
    const current = chessRef.current;
    if (current.isGameOver()) return;
    if (current.turn() === playerColor) return;

    setBotThinking(true);
    const delayMs = 460 + Math.floor(Math.random() * 240);
    const timer = window.setTimeout(() => {
      const choice = chooseOpponentMove(current.fen(), opponentRating, {
        openingStyle: opponent.openingStyle,
        luckyRingEquipped: hasLuckyRing,
        isTutorial: opponent.isTutorial,
        movesSan: movesSanRef.current,
      });

      if (!choice) {
        setBotThinking(false);
        return;
      }

      const moved = current.move(choice.move);
      const nextFen = current.fen();
      const nextMoves = [...movesSanRef.current, moved.san];
      const nextFens = [...fensHistoryRef.current, nextFen];
      movesSanRef.current = nextMoves;
      fensHistoryRef.current = nextFens;

      setFen(nextFen);
      setMovesSan(nextMoves);
      setFensHistory(nextFens);
      setLastMove({ from: moved.from, to: moved.to });
      setBotThinking(false);

      if (current.isGameOver()) {
        concludeGame(current, nextMoves, nextFens, false);
        return;
      }

      if (current.inCheck()) sound.playCheck();
      else if (moved.captured) sound.playChessCapture();
      else sound.playChessMove();

      if (choice.luckySlipTriggered) {
        setTableChatter(
          `Your Lucky Ring glinted! ${opponent.name} played ${moved.san} with a moment of hesitation.`
        );
      } else if (opponent.isTutorial) {
        setTableChatter(
          buildDadOpponentMoveExplanation(moved, current, nextMoves.length, playerColor)
        );
      } else {
        setTableChatter(
          getOpponentMoveBanter(
            opponent,
            moved.san,
            Boolean(moved.captured),
            current.inCheck(),
            nextMoves.length
          )
        );
      }
    }, delayMs);

    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fen, phase, playerColor, blunderRejectAnim]);

  const commitPlayerMove = (from: Square, to: Square, promotion?: string) => {
    const current = chessRef.current;
    const fenBefore = current.fen();

    // Blunder Juice only triggers if drunk pre-match AND strictly once per match (charges === 1)
    if (blunderJuiceCharges > 0) {
      const check = evaluateMoveForBlunder(fenBefore, from, to, promotion);
      if (check.isBlunder) {
        const movingPiece = current.get(from);
        if (movingPiece) {
          clearBlunderTimers();
          // Immediately spend the 1x match charge whether player plays a new move or retries the same move
          setBlunderJuiceCharges(0);
          setBlunderJuiceSpent(true);
          setSelectedSq(null);
          setPendingPromotion(null);
          setCoachHint(null);

          sound.playChessMove();
          setTableChatter('Wait... your Blunder Juice is fizzing!');
          setBlunderRejectAnim({
            stage: 'moving',
            from,
            to,
            pieceType: movingPiece.type,
            pieceColor: movingPiece.color,
            playedSan: check.playedSan,
          });

          const t1 = window.setTimeout(() => {
            setBlunderRejectAnim((prev) => (prev ? { ...prev, stage: 'landed' } : null));
          }, 25);

          const t2 = window.setTimeout(() => {
            sound.playBlunderWarning();
            setTableChatter(check.reason);
            setBlunderRejectAnim((prev) => (prev ? { ...prev, stage: 'retracting' } : null));
          }, 420);

          const t3 = window.setTimeout(() => {
            setBlunderRejectAnim(null);
            setTableChatter(
              `⚡ Blunder Juice rejected ${check.playedSan} — that's not good! (1× Juice used)`
            );
          }, 940);

          blunderTimersRef.current = [t1, t2, t3];
          return;
        }
      }
    }

    const moved = current.move({ from, to, promotion: promotion ?? 'q' });
    if (!moved) return;

    const nextFen = current.fen();
    const nextMoves = [...movesSanRef.current, moved.san];
    const nextFens = [...fensHistoryRef.current, nextFen];
    movesSanRef.current = nextMoves;
    fensHistoryRef.current = nextFens;

    setFen(nextFen);
    setMovesSan(nextMoves);
    setFensHistory(nextFens);
    setLastMove({ from: moved.from, to: moved.to });
    setSelectedSq(null);
    setPendingPromotion(null);
    setCoachHint(null);

    if (current.isGameOver()) {
      concludeGame(current, nextMoves, nextFens, false);
      return;
    }

    if (current.inCheck()) sound.playCheck();
    else if (moved.captured) sound.playChessCapture();
    else sound.playChessMove();

    if (opponent.isTutorial) {
      setTableChatter(buildDadPlayerMoveFeedback(moved, current, nextMoves.length));
    } else if (moved.san === 'O-O' || moved.san === 'O-O-O') {
      setTableChatter(`You castled (${moved.san}) — King safely tucked away!`);
    } else if (current.inCheck()) {
      setTableChatter(`You played ${moved.san} — Check!`);
    } else {
      setTableChatter(`You played ${moved.san}.`);
    }
  };

  const handleSquareClick = (sq: Square) => {
    if (!isPlayerTurn || pendingPromotion) return;

    const piece = boardChess.get(sq);
    if (selectedSq) {
      if (selectedSq === sq) {
        setSelectedSq(null);
        return;
      }
      if (legalTargets.has(sq)) {
        const movingPiece = boardChess.get(selectedSq);
        const isPromoRank =
          (playerColor === 'w' && sq[1] === '8') || (playerColor === 'b' && sq[1] === '1');
        if (movingPiece?.type === 'p' && isPromoRank) {
          setPendingPromotion({ from: selectedSq, to: sq });
          return;
        }
        commitPlayerMove(selectedSq, sq);
        return;
      }
    }

    if (piece && piece.color === playerColor) setSelectedSq(sq);
    else setSelectedSq(null);
  };

  const displayRanks = playerColor === 'w' ? RANKS : [...RANKS].reverse();
  const displayFiles = playerColor === 'w' ? FILES : [...FILES].reverse();

  // Visual coordinates for the animated Blunder Juice rejected piece
  const flyingPiecePos = useMemo(() => {
    if (!blunderRejectAnim) return null;
    const fromCol = displayFiles.indexOf(blunderRejectAnim.from[0]);
    const fromRow = displayRanks.indexOf(blunderRejectAnim.from[1]);
    const toCol = displayFiles.indexOf(blunderRejectAnim.to[0]);
    const toRow = displayRanks.indexOf(blunderRejectAnim.to[1]);
    const atDest = blunderRejectAnim.stage === 'landed';
    return {
      col: atDest ? toCol : fromCol,
      row: atDest ? toRow : fromRow,
      isRetracting: blunderRejectAnim.stage === 'retracting',
      isLanded: blunderRejectAnim.stage === 'landed',
    };
  }, [blunderRejectAnim, displayFiles, displayRanks]);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-1 sm:p-2 overflow-hidden">
      <div className="w-full max-w-[760px] max-h-[97dvh] rpg-win95-panel overflow-hidden flex flex-col">
        {/* Classic Navy Header Bar */}
        <div className="flex items-center justify-between px-2.5 py-1 bg-[#1e3c6b] text-[#f8f3e3] border-b-2 border-[#1e1b16] shrink-0">
          <div className="font-display text-[11px] sm:text-xs truncate">
            {phase === 'piece_tutorial' || showPieceGuide
              ? 'PIECE MOVEMENT LESSON — DAD'
              : `CHESS MATCH — ${opponent.name.toUpperCase()} (RTG ${opponentRating})`}
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {phase === 'playing' && !showPieceGuide && boardChess.inCheck() && (
              <span className="bg-[#c92a2a] text-white border border-white/50 px-2 py-0.5 font-display text-[10px]">
                CHECK!
              </span>
            )}
            {phase === 'summary' && matchResult && (
              <span className="bg-[#d99b26] text-[#1f1408] border border-[#1f1408] px-2 py-0.5 font-display text-[10px]">
                {matchResult.outcomeTag}
              </span>
            )}
            {(phase === 'prep' || phase === 'piece_tutorial') && (
              <button
                onClick={onCancel}
                className="rpg-btn px-2.5 py-0.5 font-display text-[10px] cursor-pointer"
              >
                LEAVE
              </button>
            )}
            {phase === 'playing' && opponent.isTutorial && (
              <button
                type="button"
                onClick={() => {
                  sound.playDialogueBlip();
                  setShowPieceGuide((v) => !v);
                }}
                className={`px-2 py-0.5 font-display text-[10px] cursor-pointer ${
                  showPieceGuide ? 'rpg-btn-primary' : 'rpg-btn'
                }`}
              >
                {showPieceGuide ? 'BOARD' : 'PIECES'}
              </button>
            )}
            {phase === 'playing' && !showPieceGuide && (
              <button
                onClick={() =>
                  concludeGame(chessRef.current, movesSanRef.current, fensHistoryRef.current, true)
                }
                className="rpg-btn px-2.5 py-0.5 font-display text-[10px] cursor-pointer"
              >
                RESIGN
              </button>
            )}
          </div>
        </div>

        {/* INTERACTIVE PIECE MOVEMENT TUTORIAL (PRE-GAME) */}
        {phase === 'piece_tutorial' && (
          <PieceTutorialPanel
            mode="pregame"
            onStartGame={startMatch}
            onBackToPrep={() => setPhase('prep')}
          />
        )}

        {/* INTERACTIVE PIECE GUIDE OVERLAY (MID-GAME WITH DAD) */}
        {phase === 'playing' && showPieceGuide && (
          <PieceTutorialPanel
            mode="midgame"
            onCloseMidgame={() => setShowPieceGuide(false)}
          />
        )}

        {/* PHASE 1: PRE-MATCH PREPARATION LEDGER */}
        {phase === 'prep' && (
          <div className="p-3 sm:p-4 grid grid-cols-1 md:grid-cols-2 gap-3.5 bg-[#d6d0be] overflow-y-auto">
            <div className="rpg-parchment p-3.5 space-y-3">
              <div className="border-b-2 border-[#c9a66b] pb-1.5">
                <h2 className="font-display text-xs sm:text-sm font-bold text-[#2b1a0e]">
                  MATCH SHEET
                </h2>
                <p className="text-xs text-[#573d22] mt-0.5">
                  {opponent.isChampion
                    ? 'Official Harvest Pawn Badge Challenge'
                    : opponent.isTutorial
                      ? 'Board Town Home Tutorial'
                      : 'Rated Regional Match'}
                </p>
              </div>

              <div className="space-y-1 text-sm font-mono-nums text-[#2b1a0e]">
                <div className="flex justify-between border-b border-[#d9c49c] pb-0.5">
                  <span>OPPONENT</span>
                  <span className="font-bold">
                    {opponent.name} (RTG {opponentRating})
                  </span>
                </div>
                <div className="flex justify-between border-b border-[#d9c49c] pb-0.5">
                  <span>YOUR RATING</span>
                  <span className="font-bold">{playerRating}</span>
                </div>
                <div className="flex justify-between border-b border-[#d9c49c] pb-0.5">
                  <span>WIN PURSE</span>
                  <span className="font-bold text-[#256630]">+${opponent.rewardMoney ?? 100}</span>
                </div>
                <div className="flex justify-between border-b border-[#d9c49c] pb-0.5">
                  <span>LOSS FEE</span>
                  <span>
                    {opponent.lossPenalty ? `-$${opponent.lossPenalty}` : '$0 (FRIENDLY)'}
                  </span>
                </div>
                {hasChessBook && (
                  <div className="flex justify-between text-[#256630]">
                    <span>STUDY BOOK BONUS</span>
                    <span>+1 RTG ON WIN</span>
                  </div>
                )}
                {hasLuckyRing && (
                  <div className="flex justify-between text-[#8c5210]">
                    <span>LUCKY RING</span>
                    <span>ACTIVE (1% SLIP)</span>
                  </div>
                )}
              </div>

              {opponent.isTutorial ? (
                <div className="space-y-2">
                  <div className="p-2 bg-[#efe4c6] border-2 border-[#b58b4c] text-xs text-[#3b2511] leading-snug">
                    Dad: &ldquo;Do you already know how all the chess pieces move, or want me to
                    walk you through each piece first?&rdquo;
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playDialogueBlip();
                      setPhase('piece_tutorial');
                    }}
                    className="w-full rpg-btn-primary py-2 font-display text-xs cursor-pointer"
                  >
                    ▶ TEACH ME THE PIECES FIRST
                  </button>
                  <button
                    onClick={startMatch}
                    className="w-full rpg-btn-green py-2.5 font-display text-xs sm:text-sm cursor-pointer"
                  >
                    ▶ I KNOW THEM — START MATCH
                  </button>
                </div>
              ) : (
                <button
                  onClick={startMatch}
                  className="w-full rpg-btn-green py-2.5 font-display text-xs sm:text-sm cursor-pointer"
                >
                  ▶ BEGIN MATCH
                </button>
              )}
            </div>

            <div className="rpg-parchment p-3.5 space-y-3">
              <div className="border-b-2 border-[#c9a66b] pb-1.5">
                <h3 className="font-display text-xs sm:text-sm font-bold text-[#2b1a0e]">
                  LEGAL MATCH ITEMS
                </h3>
                <p className="text-xs text-[#614426] mt-0.5">
                  Optional pre-match items—leave unchecked to play pure chess.
                </p>
              </div>

              {/* Blunder Juice Item Row with Pixel Sprite */}
              <button
                type="button"
                disabled={blunderJuiceQty === 0}
                onClick={() => {
                  sound.playDialogueBlip();
                  setUseBlunderJuice((v) => !v);
                }}
                className={`w-full text-left p-2 cursor-pointer flex items-center gap-2.5 ${
                  useBlunderJuice ? 'rpg-btn-primary' : 'rpg-btn'
                }`}
              >
                <div className="w-10 h-10 shrink-0 border-2 border-[#2b3548] bg-[#f8f3e3] p-1 flex items-center justify-center">
                  <ChessotoItemArt itemId="blunder_juice" className="w-full h-full" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between font-display text-[11px]">
                    <span>{useBlunderJuice ? '[X]' : '[ ]'} BLUNDER JUICE</span>
                    <span className="font-mono-nums text-sm">×{blunderJuiceQty}</span>
                  </div>
                  <p className="text-xs mt-0.5 text-[#3a2614] leading-tight">
                    Auto-rejects 1 major blunder per match—once used, it&apos;s spent.
                  </p>
                </div>
              </button>

              {!opponent.isTutorial && (
                <div className="space-y-1.5">
                  <div className="font-display text-[11px] text-[#4a3019]">COLOR BRACELET</div>
                  <div className="space-y-1">
                    <button
                      type="button"
                      onClick={() => setSelectedColorPref('random')}
                      className={`w-full px-2.5 py-1.5 text-left font-display text-[11px] cursor-pointer ${
                        selectedColorPref === 'random' ? 'rpg-btn-green' : 'rpg-btn'
                      }`}
                    >
                      {selectedColorPref === 'random' ? '▶ ' : '  '}
                      {opponent.openingStyle === 'caro_kann'
                        ? 'DEFAULT (WHITE VS CARO-KANN)'
                        : 'COIN FLIP (DEFAULT)'}
                    </button>
                    <button
                      type="button"
                      disabled={whiteBraceletQty === 0}
                      onClick={() => setSelectedColorPref('w')}
                      className={`w-full px-2 py-1 text-left font-display text-[11px] cursor-pointer flex items-center justify-between gap-2 ${
                        selectedColorPref === 'w' ? 'rpg-btn-green' : 'rpg-btn'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span className="w-6 h-6 border border-[#2b3548] bg-[#f8f3e3] p-0.5 inline-flex items-center justify-center">
                          <ChessotoItemArt itemId="white_bracelet" className="w-full h-full" />
                        </span>
                        <span>{selectedColorPref === 'w' ? '▶ ' : ''}WHITE BRACELET</span>
                      </span>
                      <span>({whiteBraceletQty})</span>
                    </button>
                    <button
                      type="button"
                      disabled={blackBraceletQty === 0}
                      onClick={() => setSelectedColorPref('b')}
                      className={`w-full px-2 py-1 text-left font-display text-[11px] cursor-pointer flex items-center justify-between gap-2 ${
                        selectedColorPref === 'b' ? 'rpg-btn-green' : 'rpg-btn'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span className="w-6 h-6 border border-[#2b3548] bg-[#f8f3e3] p-0.5 inline-flex items-center justify-center">
                          <ChessotoItemArt itemId="black_bracelet" className="w-full h-full" />
                        </span>
                        <span>{selectedColorPref === 'b' ? '▶ ' : ''}BLACK BRACELET</span>
                      </span>
                      <span>({blackBraceletQty})</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* PHASE 2 & 3: 9:16 PORTRAIT + LANDSCAPE ZERO-SCROLL CHESS TABLETOP */}
        {(phase === 'playing' || phase === 'summary') && !showPieceGuide && (
          <div className="p-1.5 sm:p-2.5 bg-[#234532] flex-1 min-h-0 flex flex-col md:grid md:grid-cols-[minmax(0,1fr)_258px] gap-1.5 sm:gap-2.5 items-center overflow-hidden">
            {/* Board Column */}
            <div className="flex flex-col items-center justify-center w-full shrink-0">
              <div
                className={`w-full ${
                  opponent.isTutorial
                    ? 'max-w-[min(92vw,44dvh)] md:max-w-[min(416px,78dvh)]'
                    : 'max-w-[min(94vw,50dvh)] md:max-w-[min(420px,78dvh)]'
                } rpg-wood-panel p-1.5 box-border ${
                  blunderRejectAnim?.stage === 'retracting' ? 'blunder-reject-shake' : ''
                }`}
              >
                <div className="relative w-full aspect-square border-2 border-[#1c1109] bg-[#1c1109] overflow-hidden box-border">
                  <div className="grid grid-cols-8 grid-rows-8 w-full h-full">
                    {displayRanks.map((rank, rIdx) =>
                      displayFiles.map((file, fIdx) => {
                        const sq = `${file}${rank}` as Square;
                        const isLight = (rIdx + fIdx) % 2 === 0;
                        const piece = boardChess.get(sq);
                        const isSelected = selectedSq === sq;
                        const isLast = lastMove && (lastMove.from === sq || lastMove.to === sq);
                        const isLegal = legalTargets.has(sq);
                        const isCapture = legalTargets.get(sq) === true;
                        const isHintSq =
                          Boolean(opponent.isCoach) &&
                          coachHint !== null &&
                          (coachHint.from === sq || coachHint.to === sq);
                        const isCheckedKing =
                          boardChess.inCheck() &&
                          piece?.type === 'k' &&
                          piece.color === boardChess.turn();
                        const isBlunderFrom = blunderRejectAnim?.from === sq;
                        const isBlunderTo =
                          blunderRejectAnim !== null &&
                          blunderRejectAnim.to === sq &&
                          (blunderRejectAnim.stage === 'landed' ||
                            blunderRejectAnim.stage === 'retracting');

                        let bgClass = isLight ? 'bg-[#efe2c4]' : 'bg-[#4f7a53]';
                        if (isLast) bgClass = isLight ? 'bg-[#f4df89]' : 'bg-[#8ea547]';
                        if (isHintSq) bgClass = isLight ? 'bg-[#6ed3c6]' : 'bg-[#2a9d8f]';
                        if (isSelected) bgClass = 'bg-[#e3ae3b]';
                        if (isCheckedKing) bgClass = 'bg-[#c93b3b]';
                        if (isBlunderTo) bgClass = 'bg-[#d9483b]';

                        // Hide origin piece while it is animated in the flying overlay; dim target square if landed
                        const hidePiece = isBlunderFrom;
                        const dimPiece =
                          blunderRejectAnim?.stage === 'landed' && blunderRejectAnim.to === sq;

                        return (
                          <button
                            key={sq}
                            type="button"
                            onClick={() => handleSquareClick(sq)}
                            className={`relative min-w-0 min-h-0 w-full h-full p-0 m-0 border-0 block overflow-hidden focus:outline-none ${bgClass} ${
                              isHintSq ? 'ring-2 ring-inset ring-[#fff4b8]' : ''
                            } ${isBlunderTo ? 'ring-2 ring-inset ring-[#ffe066]' : ''}`}
                            aria-label={`Square ${sq}`}
                          >
                            {fIdx === 0 && (
                              <span
                                className={`absolute top-0.5 left-1 font-mono-nums text-[10px] sm:text-[11px] leading-none pointer-events-none select-none z-10 ${
                                  isLight ? 'text-[#4f7a53]' : 'text-[#efe2c4]'
                                }`}
                              >
                                {rank}
                              </span>
                            )}
                            {rIdx === 7 && (
                              <span
                                className={`absolute bottom-0.5 right-1 font-mono-nums text-[10px] sm:text-[11px] leading-none pointer-events-none select-none z-10 ${
                                  isLight ? 'text-[#4f7a53]' : 'text-[#efe2c4]'
                                }`}
                              >
                                {file}
                              </span>
                            )}

                            {piece && !hidePiece && (
                              <div
                                className={`absolute inset-[7%] pointer-events-none flex items-center justify-center transition-opacity duration-150 ${
                                  dimPiece ? 'opacity-25' : 'opacity-100'
                                }`}
                              >
                                <ChessPieceSvg type={piece.type} color={piece.color} />
                              </div>
                            )}

                            {isLegal && !isCapture && (
                              <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 bg-black/35 pointer-events-none" />
                            )}
                            {isLegal && isCapture && (
                              <span className="absolute inset-1 border-[3px] border-black/35 pointer-events-none" />
                            )}
                          </button>
                        );
                      })
                    )}
                  </div>

                  {/* Animated Piece Moving & Auto-Rejecting Back on Blunder Juice */}
                  {blunderRejectAnim && flyingPiecePos && (
                    <div
                      className="pointer-events-none absolute z-20 p-[1%]"
                      style={{
                        width: '12.5%',
                        height: '12.5%',
                        left: `${flyingPiecePos.col * 12.5}%`,
                        top: `${flyingPiecePos.row * 12.5}%`,
                        transition: flyingPiecePos.isRetracting
                          ? 'left 340ms cubic-bezier(0.22, 1, 0.36, 1), top 340ms cubic-bezier(0.22, 1, 0.36, 1)'
                          : 'left 200ms ease-out, top 200ms ease-out',
                      }}
                    >
                      <div
                        className={`w-full h-full flex items-center justify-center ${
                          flyingPiecePos.isRetracting
                            ? 'drop-shadow-[0_0_8px_rgba(255,214,68,0.95)]'
                            : 'drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]'
                        }`}
                      >
                        <ChessPieceSvg
                          type={blunderRejectAnim.pieceType}
                          color={blunderRejectAnim.pieceColor}
                        />
                      </div>
                    </div>
                  )}

                  {/* Crisp Non-Spoilery Blunder Juice Rejection Toast Over Board */}
                  {blunderRejectAnim?.stage === 'retracting' && (
                    <div className="pointer-events-none absolute inset-x-3 top-3 z-30 flex justify-center">
                      <div className="blunder-banner-pop bg-[#2b140d]/95 border-[3px] border-[#f4c44e] px-3 py-2 flex items-center gap-2.5 shadow-[0_5px_0_rgba(0,0,0,0.5)]">
                        <div className="w-8 h-8 shrink-0 bg-[#f8f3e3] border-2 border-[#2b1a0e] p-0.5 flex items-center justify-center">
                          <ChessotoItemArt itemId="blunder_juice" className="w-full h-full" />
                        </div>
                        <div className="leading-tight">
                          <div className="font-display text-[11px] text-[#ffe066]">
                            ⚡ BLUNDER JUICE!
                          </div>
                          <div className="font-display text-[10px] text-[#ffd4c4]">
                            THAT&apos;S NOT GOOD!
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Pawn Promotion Selector */}
                  {pendingPromotion && (
                    <div className="absolute inset-0 bg-black/65 flex items-center justify-center p-4 z-30">
                      <div className="rpg-parchment p-3.5 text-center space-y-2.5">
                        <div className="font-display text-xs text-[#2b1a0e]">PROMOTE PAWN</div>
                        <div className="flex items-center gap-2">
                          {(['q', 'r', 'b', 'n'] as const).map((promo) => (
                            <button
                              key={promo}
                              onClick={() =>
                                commitPlayerMove(pendingPromotion.from, pendingPromotion.to, promo)
                              }
                              className="w-11 h-11 p-1 rpg-btn cursor-pointer"
                            >
                              <ChessPieceSvg type={promo} color={playerColor} />
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right / Bottom Tabletop Ledger Column (Fits 9:16 Portrait & Landscape Zero-Scroll) */}
            <div className="w-full flex-1 md:flex-none flex flex-col gap-1.5 sm:gap-2 md:h-full md:max-h-[min(432px,80dvh)] min-h-0">
              {/* Turn & Table Dialogue Box */}
              <div className="rpg-parchment p-2 space-y-1 shrink-0">
                <div className="flex items-center justify-between gap-1 font-display text-[10px] border-b-2 border-[#c9a66b] pb-1">
                  <span className="truncate">
                    {phase === 'summary' && matchResult
                      ? `GAME OVER · ${matchResult.outcomeTag}`
                      : blunderRejectAnim
                        ? 'BLUNDER JUICE!'
                        : botThinking
                          ? `${opponent.name.toUpperCase()} THINKING...`
                          : `${playerName.toUpperCase()}'S TURN (${playerColor === 'w' ? 'W' : 'B'})`}
                  </span>
                  {phase === 'playing' && blunderJuiceCharges > 0 && (
                    <span className="text-[#9e5308] shrink-0">JUICE 1×</span>
                  )}
                  {phase === 'playing' && blunderJuiceCharges === 0 && blunderJuiceSpent && (
                    <span className="text-[#786a52] shrink-0">JUICE USED</span>
                  )}
                </div>
                {tableChatter && (
                  <p
                    className={`text-xs sm:text-[13px] text-[#2b1a0e] leading-snug ${
                      opponent.isTutorial
                        ? 'max-h-[96px] overflow-y-auto md:max-h-none'
                        : 'line-clamp-2 md:line-clamp-none'
                    }`}
                  >
                    {tableChatter}
                  </p>
                )}

                {phase === 'playing' && opponent.isCoach && (
                  <div className="pt-1 border-t border-[#d8c196] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      disabled={!isPlayerTurn}
                      onClick={() => {
                        sound.playDialogueBlip();
                        const hint = getCoachHint(fen);
                        setCoachHint(hint);
                      }}
                      className="rpg-btn px-2 py-0.5 font-display text-[10px] cursor-pointer disabled:opacity-50"
                    >
                      💡 COACH HINT
                    </button>
                    {coachHint && (
                      <span className="font-mono-nums text-xs font-bold text-[#146b61]">
                        TRY {coachHint.san}
                      </span>
                    )}
                  </div>
                )}

                {coachHint && phase === 'playing' && opponent.isCoach && (
                  <div className="p-1.5 bg-[#e3f5f2] border-2 border-[#2b8a7e] text-[11px] sm:text-xs text-[#15453f] leading-tight">
                    <div className="font-display text-[9px] text-[#17695e] mb-0.5">
                      COACH TIP · {coachHint.concept}
                    </div>
                    {coachHint.tip}
                  </div>
                )}
              </div>

              {/* End-of-Match Summary */}
              {phase === 'summary' && matchResult && (
                <div className="rpg-parchment p-2.5 space-y-1.5 shrink-0">
                  <div className="flex items-center justify-between border-b-2 border-[#c9a66b] pb-1">
                    <span className="font-display text-xs font-bold text-[#2b1a0e]">
                      {matchResult.result === 'win'
                        ? 'VICTORY!'
                        : matchResult.result === 'loss'
                          ? 'DEFEAT'
                          : matchResult.outcomeTag === 'STALEMATE'
                            ? 'STALEMATE'
                            : 'DRAW'}
                    </span>
                    <span className="font-mono-nums text-lg font-bold text-[#8c4b0e]">
                      {matchResult.ratingDelta >= 0
                        ? `+${matchResult.ratingDelta}`
                        : matchResult.ratingDelta}{' '}
                      RTG
                    </span>
                  </div>
                  <p className="text-xs text-[#3d2815] leading-snug">{matchResult.reason}</p>
                  <div className="font-mono-nums text-sm flex items-center justify-between text-[#2b1a0e]">
                    <span>
                      RTG: <strong>{playerRating + matchResult.ratingDelta}</strong>
                    </span>
                    <span>
                      WALLET:{' '}
                      <strong>
                        {matchResult.moneyDelta >= 0
                          ? `+$${matchResult.moneyDelta}`
                          : `-$${Math.abs(matchResult.moneyDelta)}`}
                      </strong>
                    </span>
                  </div>
                  {matchResult.badgeEarned && (
                    <div className="p-1 bg-[#f5c76b] border-2 border-[#2b1a0e] font-display text-[10px] text-center">
                      ★ EARNED HARVEST PAWN BADGE! ★
                    </div>
                  )}
                  <button
                    onClick={() => onFinishMatch(matchResult)}
                    className="w-full rpg-btn-green py-1.5 font-display text-xs cursor-pointer"
                  >
                    ▶ RETURN TO WORLD
                  </button>
                </div>
              )}

              {/* Classic Paper Algebraic Scoresheet (Hidden on mobile summary so Return button never clips) */}
              <div
                className={`rpg-win95-inset p-1.5 sm:p-2 flex-1 min-h-[54px] flex-col ${
                  phase === 'summary' ? 'hidden md:flex' : 'flex'
                }`}
              >
                <div className="font-display text-[10px] text-[#4c3924] border-b border-[#b0a489] pb-1 mb-1 shrink-0">
                  SCORESHEET
                </div>
                <div className="overflow-y-auto flex-1 font-mono-nums text-base leading-tight space-y-0.5">
                  {movesSan.length === 0 ? (
                    <div className="text-[#786a52]">1. ...</div>
                  ) : (
                    Array.from({ length: Math.ceil(movesSan.length / 2) }).map((_, i) => (
                      <div
                        key={i}
                        className="grid grid-cols-[26px_1fr_1fr] gap-2 border-b border-[#dfd6be]"
                      >
                        <span className="text-[#786a52]">{i + 1}.</span>
                        <span className="text-[#1e160d]">{movesSan[i * 2] ?? ''}</span>
                        <span className="text-[#3d3020]">{movesSan[i * 2 + 1] ?? ''}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
