import { Chess, type Move } from 'chess.js';
import type { AnalyzedMove, MoveClassification } from './types';

// Standard centipawn piece values
const PIECE_VALUES: Record<string, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

// Piece-square tables from White's perspective (rank 8 at index 0 -> rank 1 at index 7)
const PST_PAWN = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [50, 50, 50, 50, 50, 50, 50, 50],
  [10, 10, 20, 30, 30, 20, 10, 10],
  [5, 5, 10, 27, 27, 10, 5, 5],
  [0, 0, 0, 24, 24, 0, 0, 0],
  [5, -5, -10, 0, 0, -10, -5, 5],
  [5, 10, 10, -20, -20, 10, 10, 5],
  [0, 0, 0, 0, 0, 0, 0, 0],
];

const PST_KNIGHT = [
  [-50, -40, -30, -30, -30, -30, -40, -50],
  [-40, -20, 0, 0, 0, 0, -20, -40],
  [-30, 0, 10, 15, 15, 10, 0, -30],
  [-30, 5, 15, 20, 20, 15, 5, -30],
  [-30, 0, 15, 20, 20, 15, 0, -30],
  [-30, 5, 10, 15, 15, 10, 5, -30],
  [-40, -20, 0, 5, 5, 0, -20, -40],
  [-50, -40, -30, -30, -30, -30, -40, -50],
];

const PST_BISHOP = [
  [-20, -10, -10, -10, -10, -10, -10, -20],
  [-10, 0, 0, 0, 0, 0, 0, -10],
  [-10, 0, 5, 10, 10, 5, 0, -10],
  [-10, 5, 5, 10, 10, 5, 5, -10],
  [-10, 0, 10, 10, 10, 10, 0, -10],
  [-10, 10, 10, 10, 10, 10, 10, -10],
  [-10, 5, 0, 0, 0, 0, 5, -10],
  [-20, -10, -10, -10, -10, -10, -10, -20],
];

const PST_ROOK = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [5, 10, 10, 10, 10, 10, 10, 5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [0, 0, 0, 5, 5, 0, 0, 0],
];

const PST_QUEEN = [
  [-20, -10, -10, -5, -5, -10, -10, -20],
  [-10, 0, 0, 0, 0, 0, 0, -10],
  [-10, 0, 5, 5, 5, 5, 0, -10],
  [-5, 0, 5, 5, 5, 5, 0, -5],
  [0, 0, 5, 5, 5, 5, 0, -5],
  [-10, 5, 5, 5, 5, 5, 0, -10],
  [-10, 0, 5, 0, 0, 0, 0, -10],
  [-20, -10, -10, -5, -5, -10, -10, -20],
];

const PST_KING_MID = [
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-20, -30, -30, -40, -40, -30, -30, -20],
  [-10, -20, -20, -20, -20, -20, -20, -10],
  [20, 20, 0, 0, 0, 0, 20, 20],
  [20, 30, 10, 0, 0, 10, 30, 20],
];

const PST_KING_END = [
  [-50, -30, -20, -15, -15, -20, -30, -50],
  [-30, -10, 10, 15, 15, 10, -10, -30],
  [-20, 10, 25, 30, 30, 25, 10, -20],
  [-15, 15, 30, 40, 40, 30, 15, -15],
  [-15, 15, 30, 40, 40, 30, 15, -15],
  [-20, 10, 25, 30, 30, 25, 10, -20],
  [-30, -10, 10, 15, 15, 10, -10, -30],
  [-50, -30, -20, -15, -15, -20, -30, -50],
];

function getPstBonus(
  type: string,
  row: number,
  col: number,
  color: 'w' | 'b',
  isEndgame: boolean
): number {
  const r = color === 'w' ? row : 7 - row;
  switch (type) {
    case 'p':
      return PST_PAWN[r][col];
    case 'n':
      return PST_KNIGHT[r][col];
    case 'b':
      return PST_BISHOP[r][col];
    case 'r':
      return PST_ROOK[r][col];
    case 'q':
      return PST_QUEEN[r][col];
    case 'k':
      return isEndgame ? PST_KING_END[r][col] : PST_KING_MID[r][col];
    default:
      return 0;
  }
}

/**
 * Static board evaluation in centipawns from White's perspective (+ = White better).
 */
export function evaluatePositionWhiteCp(chess: Chess): number {
  if (chess.isCheckmate()) {
    return chess.turn() === 'w' ? -15000 : 15000;
  }
  if (
    chess.isDraw() ||
    chess.isStalemate() ||
    chess.isThreefoldRepetition() ||
    chess.isInsufficientMaterial()
  ) {
    return 0;
  }

  const board = chess.board();
  let queensOnBoard = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c]?.type === 'q') queensOnBoard++;
    }
  }
  const isEndgame = queensOnBoard === 0;

  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece) continue;
      const val =
        (PIECE_VALUES[piece.type] ?? 0) + getPstBonus(piece.type, r, c, piece.color, isEndgame);
      score += piece.color === 'w' ? val : -val;
    }
  }
  return score;
}

function scoreMoveOrder(m: Move): number {
  let score = 0;
  if (m.captured) {
    score += 10 * (PIECE_VALUES[m.captured] ?? 100) - (PIECE_VALUES[m.piece] ?? 100);
  }
  if (m.promotion) score += 800;
  if (m.san.includes('+')) score += 60;
  return score;
}

function negamax(
  chess: Chess,
  depth: number,
  alpha: number,
  beta: number,
  colorSign: number
): number {
  if (chess.isCheckmate()) {
    return -15000 - depth * 50;
  }
  if (chess.isDraw() || chess.isStalemate() || chess.isInsufficientMaterial()) {
    return 0;
  }
  if (depth <= 0) {
    return colorSign * evaluatePositionWhiteCp(chess);
  }

  const moves = chess.moves({ verbose: true });
  moves.sort((a, b) => scoreMoveOrder(b) - scoreMoveOrder(a));

  let best = -Infinity;
  for (const m of moves) {
    chess.move(m);
    const val = -negamax(chess, depth - 1, -beta, -alpha, -colorSign);
    chess.undo();
    if (val > best) best = val;
    if (val > alpha) alpha = val;
    if (alpha >= beta) break;
  }
  return best;
}

export interface ScoredMove {
  move: Move;
  evalCp: number; // From side-to-move perspective
  causesStalemate: boolean;
}

/**
 * Ranks all legal moves for the current position using alpha-beta search.
 */
export function rankMoves(fen: string, depth: number): ScoredMove[] {
  const chess = new Chess(fen);
  const moves = chess.moves({ verbose: true });
  if (moves.length === 0) return [];

  moves.sort((a, b) => scoreMoveOrder(b) - scoreMoveOrder(a));
  const colorSign = chess.turn() === 'w' ? 1 : -1;

  const scored: ScoredMove[] = [];
  for (const m of moves) {
    chess.move(m);
    const causesStalemate = chess.isStalemate();
    const val = -negamax(chess, Math.max(0, depth - 1), -30000, 30000, -colorSign);
    chess.undo();
    scored.push({ move: m, evalCp: val, causesStalemate });
  }

  scored.sort((a, b) => b.evalCp - a.evalCp);
  return scored;
}

/**
 * Jon's Caro-Kann Defense opening book when playing Black (GDD §7.2).
 * Reads the explicit `movesSan` list so it works reliably with FEN-loaded states.
 */
function getCaroKannBookMove(chess: Chess, movesSan: string[]): Move | null {
  if (chess.turn() !== 'b') return null;
  const legal = chess.moves({ verbose: true });
  const findSan = (san: string) => legal.find((m) => m.san === san) ?? null;

  const ply = movesSan.length;

  // Move 1 for Black: play 1...c6 against 1.e4, 1.d4, 1.Nf3, 1.c4, 1.Nc3
  if (ply === 1) {
    const w1 = movesSan[0];
    if (w1 === 'e4' || w1 === 'd4' || w1 === 'Nf3' || w1 === 'c4' || w1 === 'Nc3') {
      return findSan('c6');
    }
    return findSan('c6');
  }

  // Move 2 for Black: strike the center with 2...d5!
  if (ply === 3 && movesSan[1] === 'c6') {
    return findSan('d5');
  }

  // Move 3 for Black: classic Caro-Kann responses after 1.e4 c6 2... d5
  if (ply === 5 && movesSan[1] === 'c6' && movesSan[3] === 'd5') {
    const w3 = movesSan[4];
    // Advance Variation (3. e5) -> 3...Bf5 (or 3...c5)
    if (w3 === 'e5') return findSan('Bf5') ?? findSan('c5');
    // Exchange Variation (3. exd5) -> 3...cxd5
    if (w3 === 'exd5') return findSan('cxd5');
    // Classical / Modern / Two Knights (3. Nc3 / 3. Nd2 / 3. f3) -> 3...dxe4
    if (w3 === 'Nc3' || w3 === 'Nd2' || w3 === 'f3') return findSan('dxe4');
    // If dxe4 is still available (White left e4 pawn en prise), capture it!
    return findSan('dxe4') ?? findSan('Bf5') ?? findSan('Bg4') ?? findSan('Nf6');
  }

  // Move 4 for Black: complete the Caro-Kann structure cleanly
  if (ply === 7 && movesSan[1] === 'c6' && movesSan[3] === 'd5') {
    const b3 = movesSan[5];
    const w4 = movesSan[6];
    if (b3 === 'dxe4' && w4 === 'Nxe4') {
      return findSan('Bf5') ?? findSan('Nd7');
    }
    if (b3 === 'Bf5') {
      return findSan('e6');
    }
    if (b3 === 'cxd5') {
      return findSan('Nc6') ?? findSan('Nf6');
    }
  }

  return null;
}

/**
 * Natural opening replies for non-Caro-Kann NPCs so early game feels like real chess.
 */
function getNaturalOpeningMove(
  chess: Chess,
  movesSan: string[],
  style?: 'caro_kann' | 'classical' | 'aggressive' | 'solid'
): Move | null {
  const legal = chess.moves({ verbose: true });
  const findSan = (san: string) => legal.find((m) => m.san === san) ?? null;
  const pickOne = (sans: string[]) => {
    const valid = sans.map(findSan).filter((m): m is Move => m !== null);
    if (valid.length === 0) return null;
    return valid[Math.floor(Math.random() * valid.length)];
  };

  if (movesSan.length === 0 && chess.turn() === 'w') {
    if (style === 'solid') return pickOne(['d4', 'e4', 'Nf3']);
    if (style === 'aggressive') return pickOne(['e4', 'd4']);
    return pickOne(['e4', 'd4']);
  }

  if (movesSan.length === 1 && chess.turn() === 'b') {
    const w1 = movesSan[0];
    if (w1 === 'e4') {
      if (style === 'solid') return pickOne(['e5', 'e6', 'd6']);
      if (style === 'aggressive') return pickOne(['c5', 'e5']);
      return pickOne(['e5', 'Nc6']);
    }
    if (w1 === 'd4') {
      return pickOne(['d5', 'Nf6']);
    }
  }

  if (movesSan.length === 2 && chess.turn() === 'w') {
    if (movesSan[0] === 'e4' && movesSan[1] === 'e5') {
      return pickOne(['Nf3', 'Bc4', 'Nc3']);
    }
    if (movesSan[0] === 'd4' && movesSan[1] === 'd5') {
      return pickOne(['c4', 'Nf3', 'Bf4']);
    }
  }

  return null;
}

/**
 * Mode C: Calibrated local opponent move generator.
 * Translates opponent Rating smoothly into realistic human-like chess strength.
 */
export function chooseOpponentMove(
  fen: string,
  opponentRating: number,
  options?: {
    openingStyle?: 'caro_kann' | 'classical' | 'aggressive' | 'solid';
    luckyRingEquipped?: boolean;
    isTutorial?: boolean;
    movesSan?: string[];
  }
): { move: Move; luckySlipTriggered: boolean } | null {
  const chess = new Chess(fen);
  const legal = chess.moves({ verbose: true });
  if (legal.length === 0) return null;

  const movesSan = options?.movesSan ?? [];

  // Jon plays the Caro-Kann Defense reliably whenever he has Black!
  if (options?.openingStyle === 'caro_kann') {
    const bookMove = getCaroKannBookMove(chess, movesSan);
    if (bookMove) {
      return { move: bookMove, luckySlipTriggered: false };
    }
  } else if (!options?.isTutorial && movesSan.length <= 2) {
    const openingMove = getNaturalOpeningMove(chess, movesSan, options?.openingStyle);
    if (openingMove) {
      return { move: openingMove, luckySlipTriggered: false };
    }
  }

  // Always search at least depth 2 so opponents see 1-ply recaptures and avoid wonky plays
  const depth = opponentRating >= 1450 ? 3 : 2;
  const rankedAll = rankMoves(fen, depth);
  if (rankedAll.length === 0) return null;

  // Never accidentally stalemate the player if winning and a non-stalemate move exists
  const bestEval = rankedAll[0].evalCp;
  const nonStalemate = rankedAll.filter((entry) => !entry.causesStalemate);
  const ranked = bestEval > 150 && nonStalemate.length > 0 ? nonStalemate : rankedAll;

  // Always play immediate checkmate if spotted!
  if (ranked[0].evalCp >= 14000) {
    return { move: ranked[0].move, luckySlipTriggered: false };
  }

  // Lucky Ring: 1% chance the opponent makes a noticeable slip (GDD §12.2)
  if (options?.luckyRingEquipped && ranked.length > 2 && Math.random() < 0.01) {
    const slipIdx = Math.min(ranked.length - 1, Math.max(2, Math.floor(ranked.length * 0.65)));
    return { move: ranked[slipIdx].move, luckySlipTriggered: true };
  }

  // Helper to choose a human-like move within a centipawn tolerance band
  const pickWithinTolerance = (maxCpLoss: number, maxCandidates: number): Move => {
    const top = ranked[0];
    const pool = ranked
      .filter((e) => top.evalCp - e.evalCp <= maxCpLoss)
      .slice(0, maxCandidates);
    if (pool.length <= 1) return top.move;
    return pool[Math.floor(Math.random() * pool.length)].move;
  };

  // Tutorial Dad plays gently so beginners can learn captures and checkmate naturally
  if (options?.isTutorial) {
    const gentlePool = ranked.filter((e) => e.evalCp > -12000).slice(0, 6);
    const pick =
      gentlePool.length > 0
        ? gentlePool[Math.floor(Math.random() * gentlePool.length)].move
        : ranked[0].move;
    return { move: pick, luckySlipTriggered: false };
  }

  // Strength calibration: lower Ratings make natural inaccuracies while still playing real chess
  if (opponentRating <= 220) {
    // 100-220: Friendly beginner — plays sensible moves with occasional 1-2 pawn inaccuracies
    const r = Math.random();
    if (r < 0.45) return { move: ranked[0].move, luckySlipTriggered: false };
    return { move: pickWithinTolerance(240, 5), luckySlipTriggered: false };
  }

  if (opponentRating <= 450) {
    // 225-450: Casual town club player
    const r = Math.random();
    if (r < 0.6) return { move: ranked[0].move, luckySlipTriggered: false };
    return { move: pickWithinTolerance(160, 4), luckySlipTriggered: false };
  }

  if (opponentRating <= 850) {
    // 455-850: Developing player — notices most tactics, minor inaccuracies
    const r = Math.random();
    if (r < 0.78) return { move: ranked[0].move, luckySlipTriggered: false };
    return { move: pickWithinTolerance(95, 3), luckySlipTriggered: false };
  }

  if (opponentRating <= 1350) {
    // 855-1350: Solid club player
    const r = Math.random();
    if (r < 0.9) return { move: ranked[0].move, luckySlipTriggered: false };
    return { move: pickWithinTolerance(45, 2), luckySlipTriggered: false };
  }

  // 1355+: Strong / Championship play — top engine choice
  return { move: ranked[0].move, luckySlipTriggered: false };
}

export interface BlunderCheckResult {
  isBlunder: boolean;
  cpDrop: number;
  bestMoveSan: string;
  playedSan: string;
  reason: string;
}

/**
 * Lightweight capture-only quiescence search so equal trades / recaptures
 * never look like blunders at the horizon of a 2-ply tactical check.
 */
function quiesceCaptures(
  chess: Chess,
  alpha: number,
  beta: number,
  colorSign: number,
  qDepth: number
): number {
  if (chess.isCheckmate()) {
    return -15000 - qDepth * 20;
  }
  if (chess.isDraw() || chess.isStalemate() || chess.isInsufficientMaterial()) {
    return 0;
  }

  const standPat = colorSign * evaluatePositionWhiteCp(chess);
  if (standPat >= beta) return beta;
  if (standPat > alpha) alpha = standPat;
  if (qDepth <= 0) return standPat;

  const captures = chess
    .moves({ verbose: true })
    .filter((m) => Boolean(m.captured) || Boolean(m.promotion));
  if (captures.length === 0) return standPat;

  captures.sort((a, b) => scoreMoveOrder(b) - scoreMoveOrder(a));

  let best = standPat;
  for (const m of captures) {
    chess.move(m);
    const val = -quiesceCaptures(chess, -beta, -alpha, -colorSign, qDepth - 1);
    chess.undo();
    if (val > best) best = val;
    if (val > alpha) alpha = val;
    if (alpha >= beta) break;
  }
  return best;
}

function negamaxWithQuiesce(
  chess: Chess,
  depth: number,
  alpha: number,
  beta: number,
  colorSign: number
): number {
  if (chess.isCheckmate()) {
    return -15000 - depth * 50;
  }
  if (chess.isDraw() || chess.isStalemate() || chess.isInsufficientMaterial()) {
    return 0;
  }
  if (depth <= 0) {
    return quiesceCaptures(chess, alpha, beta, colorSign, 2);
  }

  const moves = chess.moves({ verbose: true });
  moves.sort((a, b) => scoreMoveOrder(b) - scoreMoveOrder(a));

  let best = -Infinity;
  for (const m of moves) {
    chess.move(m);
    const val = -negamaxWithQuiesce(chess, depth - 1, -beta, -alpha, -colorSign);
    chess.undo();
    if (val > best) best = val;
    if (val > alpha) alpha = val;
    if (alpha >= beta) break;
  }
  return best;
}

/**
 * Mode A: Blunder Juice real-time evaluation (strictly severe blunders only).
 * Evaluates the played move first with capture quiescence (~15ms), exiting immediately
 * for normal moves, inaccuracies, misses, and minor mistakes. Only searches for a safe
 * alternative if the played move actually collapses the position. Never reveals bestMoveSan in `reason`.
 */
export function evaluateMoveForBlunder(
  fenBefore: string,
  moveFrom: string,
  moveTo: string,
  promotion?: string
): BlunderCheckResult {
  const chess = new Chess(fenBefore);
  const legal = chess.moves({ verbose: true });
  if (legal.length === 0) {
    return { isBlunder: false, cpDrop: 0, bestMoveSan: '', playedSan: '', reason: '' };
  }

  const playedMove = legal.find(
    (m) =>
      m.from === moveFrom &&
      m.to === moveTo &&
      (!promotion || m.promotion === promotion)
  );
  if (!playedMove) {
    return { isBlunder: false, cpDrop: 0, bestMoveSan: '', playedSan: '', reason: '' };
  }

  const colorSign = chess.turn() === 'w' ? 1 : -1;
  const staticBeforeSideCp = colorSign * evaluatePositionWhiteCp(chess);

  // 1. Evaluate the player's move accurately (1-ply opponent reply + 2-ply capture quiescence)
  chess.move(playedMove);
  const playedEvalCp = -negamaxWithQuiesce(chess, 1, -30000, 30000, -colorSign);
  chess.undo();

  const selfDrop = Math.max(0, staticBeforeSideCp - playedEvalCp);
  const looksLikeMateBlunder = playedEvalCp < -10000;
  const looksLikeSevereDrop =
    (selfDrop >= 290 && playedEvalCp <= -260) || selfDrop >= 460;

  // Fast path: if the player's own move didn't walk into mate or drop major material, exit immediately!
  if (!looksLikeMateBlunder && !looksLikeSevereDrop) {
    return {
      isBlunder: false,
      cpDrop: 0,
      bestMoveSan: '',
      playedSan: playedMove.san,
      reason: '',
    };
  }

  // 2. Confirm a clearly better alternative actually existed (so forced losses aren't flagged)
  legal.sort((a, b) => scoreMoveOrder(b) - scoreMoveOrder(a));

  let bestEvalCp = playedEvalCp;
  let bestSan = playedMove.san;

  for (const m of legal) {
    if (m.from === playedMove.from && m.to === playedMove.to && m.promotion === playedMove.promotion) {
      continue;
    }
    chess.move(m);
    const evalCp = -negamaxWithQuiesce(chess, 1, -30000, 30000, -colorSign);
    chess.undo();

    if (evalCp > bestEvalCp) {
      bestEvalCp = evalCp;
      bestSan = m.san;
    }

    // Early exit the instant we confirm a truly severe blunder vs. a much safer alternative
    const curDrop = Math.max(0, bestEvalCp - playedEvalCp);
    const confirmedMate = playedEvalCp < -10000 && bestEvalCp > -5000;
    const confirmedCollapse = curDrop >= 320 && selfDrop >= 290 && playedEvalCp <= -260;
    const confirmedThrownWin = bestEvalCp >= 400 && playedEvalCp <= -200 && selfDrop >= 320;
    const confirmedMassive = curDrop >= 460 && selfDrop >= 460;

    if (confirmedMate || confirmedCollapse || confirmedThrownWin || confirmedMassive) {
      return {
        isBlunder: true,
        cpDrop: curDrop,
        bestMoveSan: bestSan,
        playedSan: playedMove.san,
        reason: confirmedMate
          ? "Whoa—that's NOT good! Blunder Juice pulled your piece back!"
          : "Whoa—that's not good! Blunder Juice snapped your piece back!",
      };
    }
  }

  const cpDrop = Math.max(0, bestEvalCp - playedEvalCp);
  const isMateBlunder = playedEvalCp < -10000 && bestEvalCp > -5000;
  const isSevereCollapse = cpDrop >= 320 && selfDrop >= 290 && playedEvalCp <= -260;
  const isThrownWin = bestEvalCp >= 400 && playedEvalCp <= -200 && selfDrop >= 320;
  const isMassiveDrop = cpDrop >= 460 && selfDrop >= 460;
  const isBlunder = isMateBlunder || isSevereCollapse || isThrownWin || isMassiveDrop;

  return {
    isBlunder,
    cpDrop,
    bestMoveSan: bestSan,
    playedSan: playedMove.san,
    reason: isMateBlunder
      ? "Whoa—that's NOT good! Blunder Juice pulled your piece back!"
      : isBlunder
        ? "Whoa—that's not good! Blunder Juice snapped your piece back!"
        : '',
  };
}

function classifyCpLoss(cpLoss: number): MoveClassification {
  if (cpLoss <= 25) return 'best';
  if (cpLoss <= 80) return 'good';
  if (cpLoss <= 165) return 'inaccuracy';
  if (cpLoss <= 280) return 'mistake';
  return 'blunder';
}

function buildCoachNote(
  classification: MoveClassification,
  san: string,
  bestSan: string,
  isPlayerMove: boolean
): string {
  const actor = isPlayerMove ? 'You played' : 'Your opponent played';
  switch (classification) {
    case 'best':
      return isPlayerMove
        ? `Spot on! ${san} was right in line with the sharpest plan on the board.`
        : `${actor} ${san}, finding the strongest reply.`;
    case 'good':
      return isPlayerMove
        ? `Solid choice with ${san}. ${bestSan !== san ? `${bestSan} was also worth a look.` : ''}`
        : `${actor} ${san}—a steady, sensible move.`;
    case 'inaccuracy':
      return isPlayerMove
        ? `${san} gave away a tiny edge. Next time, check how ${bestSan} keeps your pieces more active.`
        : `${actor} ${san}, letting a small opportunity slip (${bestSan} was tighter).`;
    case 'mistake':
      return isPlayerMove
        ? `Tricky moment! ${san} ran into trouble—${bestSan} would have protected your position much better.`
        : `Aha! ${actor} ${san} was a real mistake; ${bestSan} was needed to hold steady.`;
    case 'blunder':
      return isPlayerMove
        ? `Critical turning point! ${san} left an opening your opponent could punish. ${bestSan} kept you firmly in the fight.`
        : `Big break! ${actor} ${san} dropped major ground—${bestSan} was much safer.`;
  }
}

/**
 * Mode B: Full Post-Game Review Analyzer (GDD §13.3 & §15.1).
 * Runs entirely offline using the shared local search engine.
 */
export function analyzeCompletedGame(
  movesSan: string[],
  fens: string[],
  playerColor: 'w' | 'b'
): AnalyzedMove[] {
  const analyzed: AnalyzedMove[] = [];

  for (let i = 0; i < movesSan.length; i++) {
    const fenBefore = fens[i];
    const fenAfter = fens[i + 1];
    if (!fenBefore || !fenAfter) break;

    const chessBefore = new Chess(fenBefore);
    const moverColor = chessBefore.turn();
    const ranked = rankMoves(fenBefore, 2);
    if (ranked.length === 0) break;

    const best = ranked[0];
    const played = ranked.find((r) => r.move.san === movesSan[i]) ?? best;
    const cpLoss = Math.max(0, best.evalCp - played.evalCp);
    const classification = classifyCpLoss(cpLoss);
    const isPlayerMove = moverColor === playerColor;
    const isCritical = classification === 'blunder' || (classification === 'mistake' && cpLoss >= 210);

    analyzed.push({
      ply: i + 1,
      moveNumber: Math.floor(i / 2) + 1,
      color: moverColor,
      san: movesSan[i],
      fenBefore,
      fenAfter,
      evalBeforeCp: best.evalCp,
      evalAfterCp: played.evalCp,
      cpLoss,
      bestMoveSan: best.move.san,
      bestMoveFrom: best.move.from,
      bestMoveTo: best.move.to,
      classification,
      coachNote: buildCoachNote(classification, movesSan[i], best.move.san, isPlayerMove),
      isCritical,
    });
  }

  return analyzed;
}

export interface CoachHintResult {
  from: string;
  to: string;
  san: string;
  concept: string;
  tip: string;
}

const PIECE_NAMES: Record<string, string> = {
  p: 'pawn',
  n: 'Knight',
  b: 'Bishop',
  r: 'Rook',
  q: 'Queen',
  k: 'King',
};

/**
 * On-demand Coach Hint for live matches: finds a strong move and explains the chess idea behind it.
 */
export function getCoachHint(fen: string): CoachHintResult | null {
  const ranked = rankMoves(fen, 2);
  if (ranked.length === 0) return null;

  const nonStalemate = ranked.filter((e) => !e.causesStalemate);
  const chosen = ranked[0].evalCp > 120 && nonStalemate.length > 0 ? nonStalemate[0] : ranked[0];
  const m = chosen.move;
  const pieceLabel = PIECE_NAMES[m.piece] ?? 'piece';

  let concept = 'ACTIVE PLAN';
  let tip = `Consider ${m.san} — it improves your ${pieceLabel}'s coordination and keeps your position strong.`;

  if (m.san.includes('#')) {
    concept = 'CHECKMATE!';
    tip = `${m.san} delivers checkmate on the spot! Look closely at the highlighted squares.`;
  } else if (m.promotion) {
    concept = 'PROMOTION';
    tip = `Advance and promote with ${m.san} to bring a powerful new piece onto the board!`;
  } else if (m.san === 'O-O' || m.san === 'O-O-O') {
    concept = 'KING SAFETY';
    tip = `Castling (${m.san}) tucks your King safely behind pawns and connects your Rooks!`;
  } else if (m.san.includes('+') && m.captured) {
    concept = 'FORCING CAPTURE';
    tip = `${m.san} captures with check — forcing your opponent to answer immediately!`;
  } else if (m.san.includes('+')) {
    concept = 'CHECK';
    tip = `${m.san} puts the enemy King in check and seizes the initiative.`;
  } else if (m.captured) {
    const capLabel = PIECE_NAMES[m.captured] ?? 'piece';
    concept = 'TACTICAL CAPTURE';
    tip = `${m.san} wins the enemy ${capLabel} cleanly — always scan for undefended targets!`;
  } else if (
    (m.piece === 'n' || m.piece === 'b') &&
    (m.from[1] === '1' || m.from[1] === '8')
  ) {
    concept = 'DEVELOPMENT';
    tip = `Develop your ${pieceLabel} with ${m.san} to fight for the center and activate your army.`;
  } else if (m.piece === 'p' && ['d4', 'e4', 'd5', 'e5', 'c4', 'c5'].includes(m.to)) {
    concept = 'CENTER CONTROL';
    tip = `Pushing ${m.san} stakes a strong claim in the center of the board.`;
  } else if (m.piece === 'r') {
    concept = 'ROOK ACTIVITY';
    tip = `Sliding your Rook with ${m.san} puts pressure down an important file or rank.`;
  }

  return {
    from: m.from,
    to: m.to,
    san: m.san,
    concept,
    tip,
  };
}

