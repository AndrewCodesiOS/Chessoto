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
 * 2000-level static board evaluation in centipawns from White's perspective (+ = White better).
 * Includes tapered King PST, Bishop pair, passed/doubled/isolated pawns, Rook open/semi-open
 * files & 7th rank, castled King pawn shield, and opening development discipline.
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
  let phase = 0; // 0 = pure endgame, 24 = full middlegame
  let wBishops = 0;
  let bBishops = 0;
  let wQueens = 0;
  let bQueens = 0;
  let wUndevelopedMinors = 0;
  let bUndevelopedMinors = 0;
  let wQueenMoved = false;
  let bQueenMoved = false;
  let wKingRow = 7;
  let wKingCol = 4;
  let bKingRow = 0;
  let bKingCol = 4;

  const wPawnCount = [0, 0, 0, 0, 0, 0, 0, 0];
  const bPawnCount = [0, 0, 0, 0, 0, 0, 0, 0];
  // Track most-advanced enemy pawn rank per file for O(1) passed pawn check
  // For White pawns (moving toward row 0), enemy Black pawns block if row < wPawnRow
  const bMinRowOnFile = [8, 8, 8, 8, 8, 8, 8, 8]; // lowest row (closest to rank 8)
  const wMaxRowOnFile = [-1, -1, -1, -1, -1, -1, -1, -1]; // highest row (closest to rank 1)
  const bMaxRowOnFile = [-1, -1, -1, -1, -1, -1, -1, -1];
  const wMinRowOnFile = [8, 8, 8, 8, 8, 8, 8, 8];

  const wPawnRows: Array<{ r: number; c: number }> = [];
  const bPawnRows: Array<{ r: number; c: number }> = [];
  const wRooks: Array<{ r: number; c: number }> = [];
  const bRooks: Array<{ r: number; c: number }> = [];

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece) continue;
      const t = piece.type;
      if (t === 'n') {
        phase += 1;
        if (piece.color === 'w' && r === 7 && (c === 1 || c === 6)) wUndevelopedMinors++;
        if (piece.color === 'b' && r === 0 && (c === 1 || c === 6)) bUndevelopedMinors++;
      } else if (t === 'b') {
        phase += 1;
        if (piece.color === 'w') {
          wBishops++;
          if (r === 7 && (c === 2 || c === 5)) wUndevelopedMinors++;
        } else {
          bBishops++;
          if (r === 0 && (c === 2 || c === 5)) bUndevelopedMinors++;
        }
      } else if (t === 'r') {
        phase += 2;
        if (piece.color === 'w') wRooks.push({ r, c });
        else bRooks.push({ r, c });
      } else if (t === 'q') {
        phase += 4;
        if (piece.color === 'w') {
          wQueens++;
          if (r !== 7 || c !== 3) wQueenMoved = true;
        } else {
          bQueens++;
          if (r !== 0 || c !== 3) bQueenMoved = true;
        }
      } else if (t === 'p') {
        if (piece.color === 'w') {
          wPawnCount[c]++;
          if (r < wMinRowOnFile[c]) wMinRowOnFile[c] = r;
          if (r > wMaxRowOnFile[c]) wMaxRowOnFile[c] = r;
          wPawnRows.push({ r, c });
        } else {
          bPawnCount[c]++;
          if (r < bMinRowOnFile[c]) bMinRowOnFile[c] = r;
          if (r > bMaxRowOnFile[c]) bMaxRowOnFile[c] = r;
          bPawnRows.push({ r, c });
        }
      } else if (t === 'k') {
        if (piece.color === 'w') {
          wKingRow = r;
          wKingCol = c;
        } else {
          bKingRow = r;
          bKingCol = c;
        }
      }
    }
  }

  const mgWeight = Math.min(24, phase) / 24;
  const egWeight = 1 - mgWeight;
  const isEndgame = phase <= 8;

  let score = 0;

  // 1. Material + Tapered Piece-Square Tables
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece) continue;
      let pst: number;
      if (piece.type === 'k') {
        const rr = piece.color === 'w' ? r : 7 - r;
        pst = Math.round(PST_KING_MID[rr][c] * mgWeight + PST_KING_END[rr][c] * egWeight);
      } else {
        pst = getPstBonus(piece.type, r, c, piece.color, isEndgame);
      }
      const val = (PIECE_VALUES[piece.type] ?? 0) + pst;
      score += piece.color === 'w' ? val : -val;
    }
  }

  // 2. Bishop Pair
  if (wBishops >= 2) score += 35;
  if (bBishops >= 2) score -= 35;

  // 3. Opening Discipline: Discourage premature Queen wandering while minors sleep
  if (wQueenMoved && wUndevelopedMinors >= 3) score -= 18;
  if (bQueenMoved && bUndevelopedMinors >= 3) score += 18;

  // 4. Pawn Structure: Doubled & Isolated Pawns
  for (let f = 0; f < 8; f++) {
    if (wPawnCount[f] > 1) score -= (wPawnCount[f] - 1) * 14;
    if (bPawnCount[f] > 1) score += (bPawnCount[f] - 1) * 14;

    if (wPawnCount[f] > 0) {
      const hasNeighbor =
        (f > 0 && wPawnCount[f - 1] > 0) || (f < 7 && wPawnCount[f + 1] > 0);
      if (!hasNeighbor) score -= 12 * wPawnCount[f];
    }
    if (bPawnCount[f] > 0) {
      const hasNeighbor =
        (f > 0 && bPawnCount[f - 1] > 0) || (f < 7 && bPawnCount[f + 1] > 0);
      if (!hasNeighbor) score += 12 * bPawnCount[f];
    }
  }

  // 5. Passed Pawns (scaled by advancement & endgame phase)
  const PASSED_BONUS = [0, 125, 78, 48, 28, 16, 10, 0]; // indexed by distance to promotion (row 1 = 7th rank)
  const egMult = 1 + egWeight * 0.45;
  for (const { r, c } of wPawnRows) {
    let blocked = false;
    for (let df = -1; df <= 1; df++) {
      const nf = c + df;
      if (nf >= 0 && nf <= 7 && bMinRowOnFile[nf] < r) {
        blocked = true;
        break;
      }
    }
    if (!blocked) {
      score += Math.round(PASSED_BONUS[r] * egMult);
    }
  }
  for (const { r, c } of bPawnRows) {
    let blocked = false;
    for (let df = -1; df <= 1; df++) {
      const nf = c + df;
      if (nf >= 0 && nf <= 7 && wMaxRowOnFile[nf] > r) {
        blocked = true;
        break;
      }
    }
    if (!blocked) {
      score -= Math.round(PASSED_BONUS[7 - r] * egMult);
    }
  }

  // 6. Rook Open / Semi-Open Files & 7th Rank
  for (const { r, c } of wRooks) {
    if (wPawnCount[c] === 0) {
      score += bPawnCount[c] === 0 ? 22 : 12;
    }
    if (r === 1) score += 24;
  }
  for (const { r, c } of bRooks) {
    if (bPawnCount[c] === 0) {
      score -= wPawnCount[c] === 0 ? 22 : 12;
    }
    if (r === 6) score -= 24;
  }

  // 7. Castled King Pawn Shield (middlegame safety)
  if (mgWeight > 0.25) {
    if (wKingRow === 7 && (wKingCol >= 5 || wKingCol <= 2)) {
      let shield = 0;
      for (let df = -1; df <= 1; df++) {
        const nf = wKingCol + df;
        if (nf < 0 || nf > 7) continue;
        if (board[6][nf]?.type === 'p' && board[6][nf]?.color === 'w') shield += 14;
        else if (board[5][nf]?.type === 'p' && board[5][nf]?.color === 'w') shield += 8;
        else if (bQueens > 0 && wPawnCount[nf] === 0) shield -= 16;
      }
      score += Math.round(shield * mgWeight);
    }
    if (bKingRow === 0 && (bKingCol >= 5 || bKingCol <= 2)) {
      let shield = 0;
      for (let df = -1; df <= 1; df++) {
        const nf = bKingCol + df;
        if (nf < 0 || nf > 7) continue;
        if (board[1][nf]?.type === 'p' && board[1][nf]?.color === 'b') shield += 14;
        else if (board[2][nf]?.type === 'p' && board[2][nf]?.color === 'b') shield += 8;
        else if (wQueens > 0 && bPawnCount[nf] === 0) shield -= 16;
      }
      score -= Math.round(shield * mgWeight);
    }
  }

  return score;
}

function scoreMoveOrder(m: Move, pvSan?: string): number {
  if (pvSan && m.san === pvSan) return 100000;
  let score = 0;
  if (m.captured) {
    score += 10000 + 10 * (PIECE_VALUES[m.captured] ?? 100) - (PIECE_VALUES[m.piece] ?? 100);
  }
  if (m.promotion) score += 9000 + (PIECE_VALUES[m.promotion] ?? 900);
  if (m.san.includes('+')) score += 450;
  if (m.san === 'O-O' || m.san === 'O-O-O') score += 300;
  return score;
}

/**
 * Full tactical quiescence search: resolves capture chains, promotions,
 * AND in-check evasions so horizon-effect spite checks (like hanging an
 * unprotected Rook to delay a threat) NEVER trick the search.
 */
function quiesceSearch(
  chess: Chess,
  alpha: number,
  beta: number,
  colorSign: number,
  qDepth: number,
  deadlineMs?: number
): number {
  if (chess.isCheckmate()) {
    return -15000 - qDepth * 20;
  }
  if (
    chess.isDraw() ||
    chess.isStalemate() ||
    chess.isInsufficientMaterial() ||
    chess.isThreefoldRepetition()
  ) {
    return 0;
  }

  const inCheck = chess.inCheck();

  if (!inCheck) {
    const standPat = colorSign * evaluatePositionWhiteCp(chess);
    if (standPat >= beta) return beta;
    if (standPat > alpha) alpha = standPat;
    if (qDepth <= 0) return standPat;
    if (deadlineMs && Date.now() >= deadlineMs) return standPat;

    const captures = chess
      .moves({ verbose: true })
      .filter((m) => Boolean(m.captured) || Boolean(m.promotion));
    if (captures.length === 0) return standPat;

    captures.sort((a, b) => scoreMoveOrder(b) - scoreMoveOrder(a));

    let best = standPat;
    for (const m of captures) {
      // Delta pruning: skip clearly hopeless captures when not promoting
      if (!m.promotion && m.captured) {
        const gain = PIECE_VALUES[m.captured] ?? 100;
        if (standPat + gain + 220 < alpha) continue;
      }

      chess.move(m);
      const val = -quiesceSearch(chess, -beta, -alpha, -colorSign, qDepth - 1, deadlineMs);
      chess.undo();

      if (val > best) best = val;
      if (val > alpha) alpha = val;
      if (alpha >= beta) break;
    }
    return best;
  }

  // Side to move IS in check: never stand-pat! Search legal evasions.
  if (qDepth <= 0 || (deadlineMs && Date.now() >= deadlineMs)) {
    return colorSign * evaluatePositionWhiteCp(chess);
  }

  const evasions = chess.moves({ verbose: true });
  if (evasions.length === 0) {
    return -15000 - qDepth * 20;
  }
  evasions.sort((a, b) => scoreMoveOrder(b) - scoreMoveOrder(a));

  let best = -Infinity;
  for (const m of evasions) {
    chess.move(m);
    const val = -quiesceSearch(chess, -beta, -alpha, -colorSign, qDepth - 1, deadlineMs);
    chess.undo();
    if (val > best) best = val;
    if (val > alpha) alpha = val;
    if (alpha >= beta) break;
  }
  return best;
}

function negamax(
  chess: Chess,
  depth: number,
  alpha: number,
  beta: number,
  colorSign: number,
  qDepth = 4
): number {
  if (chess.isCheckmate()) {
    return -15000 - depth * 50;
  }
  if (
    chess.isDraw() ||
    chess.isStalemate() ||
    chess.isInsufficientMaterial() ||
    chess.isThreefoldRepetition()
  ) {
    return 0;
  }
  if (depth <= 0) {
    return quiesceSearch(chess, alpha, beta, colorSign, qDepth);
  }

  const moves = chess.moves({ verbose: true });
  moves.sort((a, b) => scoreMoveOrder(b) - scoreMoveOrder(a));

  let best = -Infinity;
  for (const m of moves) {
    chess.move(m);
    const val = -negamax(chess, depth - 1, -beta, -alpha, -colorSign, qDepth);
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
 * Ranks all legal moves for the current position using quiescence-backed alpha-beta search.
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
    const val = -negamax(chess, Math.max(0, depth - 1), -30000, 30000, -colorSign, 4);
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

interface TTEntry {
  depth: number;
  score: number;
  flag: 'exact' | 'lower' | 'upper';
  bestSan?: string;
}

function getPositionKey(chess: Chess): string {
  const f = chess.fen();
  let spaces = 0;
  for (let i = 0; i < f.length; i++) {
    if (f.charCodeAt(i) === 32) {
      spaces++;
      if (spaces === 4) return f.slice(0, i);
    }
  }
  return f;
}

function coachNegamax(
  chess: Chess,
  depth: number,
  alpha: number,
  beta: number,
  colorSign: number,
  tt: Map<string, TTEntry>,
  deadlineMs: number,
  extensionsLeft: number,
  aborted: { flag: boolean }
): number {
  if (Date.now() >= deadlineMs) {
    aborted.flag = true;
    return colorSign * evaluatePositionWhiteCp(chess);
  }

  if (chess.isCheckmate()) {
    return -15000 - depth * 60;
  }
  if (
    chess.isDraw() ||
    chess.isStalemate() ||
    chess.isInsufficientMaterial() ||
    chess.isThreefoldRepetition()
  ) {
    return 0;
  }

  // Extend search by 1 ply when in check so tactical checks/mates are resolved cleanly
  const inCheck = chess.inCheck();
  const effectiveDepth = inCheck && extensionsLeft > 0 ? depth + 1 : depth;
  const nextExt = inCheck && extensionsLeft > 0 ? extensionsLeft - 1 : extensionsLeft;

  if (effectiveDepth <= 0) {
    return quiesceSearch(chess, alpha, beta, colorSign, 4, deadlineMs);
  }

  const key = getPositionKey(chess);
  const origAlpha = alpha;
  const ttEntry = tt.get(key);
  if (ttEntry && ttEntry.depth >= effectiveDepth) {
    if (ttEntry.flag === 'exact') return ttEntry.score;
    if (ttEntry.flag === 'lower') alpha = Math.max(alpha, ttEntry.score);
    else if (ttEntry.flag === 'upper') beta = Math.min(beta, ttEntry.score);
    if (alpha >= beta) return ttEntry.score;
  }

  const moves = chess.moves({ verbose: true });
  if (moves.length === 0) {
    return inCheck ? -15000 - effectiveDepth * 60 : 0;
  }

  const pvSan = ttEntry?.bestSan;
  moves.sort((a, b) => scoreMoveOrder(b, pvSan) - scoreMoveOrder(a, pvSan));

  let bestScore = -Infinity;
  let bestSan: string | undefined;

  for (const m of moves) {
    chess.move(m);
    const val = -coachNegamax(
      chess,
      effectiveDepth - 1,
      -beta,
      -alpha,
      -colorSign,
      tt,
      deadlineMs,
      nextExt,
      aborted
    );
    chess.undo();

    if (aborted.flag) return bestScore === -Infinity ? alpha : bestScore;

    if (val > bestScore) {
      bestScore = val;
      bestSan = m.san;
    }
    if (val > alpha) alpha = val;
    if (alpha >= beta) break;
  }

  if (tt.size < 25000) {
    const flag: TTEntry['flag'] =
      bestScore <= origAlpha ? 'upper' : bestScore >= beta ? 'lower' : 'exact';
    tt.set(key, { depth: effectiveDepth, score: bestScore, flag, bestSan });
  }

  return bestScore;
}

interface CoachSearchResult {
  bestMove: Move;
  bestEvalCp: number;
  completedDepth: number;
  tt: Map<string, TTEntry>;
}

/**
 * 2000-level iterative-deepening alpha-beta search with transposition table,
 * PV move ordering, check extensions, and full capture/check quiescence.
 */
function searchCoachBestMove(
  fen: string,
  maxDepth: number,
  timeBudgetMs: number
): CoachSearchResult | null {
  const chess = new Chess(fen);
  const rootMoves = chess.moves({ verbose: true });
  if (rootMoves.length === 0) return null;

  const colorSign = chess.turn() === 'w' ? 1 : -1;
  const tt = new Map<string, TTEntry>();
  const deadlineMs = Date.now() + timeBudgetMs;

  if (rootMoves.length === 1) {
    chess.move(rootMoves[0]);
    const evalCp = -quiesceSearch(chess, -30000, 30000, -colorSign, 6, deadlineMs);
    chess.undo();
    return { bestMove: rootMoves[0], bestEvalCp: evalCp, completedDepth: 1, tt };
  }

  let bestMove = rootMoves[0];
  let bestEvalCp = -30000;
  let completedDepth = 0;

  // Iterative deepening 1 -> maxDepth; depth 1 always completes, deeper depths respect timeBudgetMs
  for (let depth = 1; depth <= maxDepth; depth++) {
    const aborted = { flag: false };
    const iterDeadline = depth === 1 ? Date.now() + 500 : deadlineMs;
    const prevBestSan = bestMove.san;

    rootMoves.sort((a, b) => scoreMoveOrder(b, prevBestSan) - scoreMoveOrder(a, prevBestSan));

    let alpha = -30000;
    const beta = 30000;
    let iterBestMove = rootMoves[0];
    let iterBestEval = -30000;
    let nonStalemateBest: { move: Move; evalCp: number } | null = null;

    for (const m of rootMoves) {
      chess.move(m);
      const causesStalemate = chess.isStalemate();
      let val: number;
      if (chess.isCheckmate()) {
        val = 15000 + depth * 60;
      } else if (causesStalemate || chess.isDraw() || chess.isInsufficientMaterial()) {
        val = 0;
      } else {
        val = -coachNegamax(
          chess,
          depth - 1,
          -beta,
          -alpha,
          -colorSign,
          tt,
          iterDeadline,
          1,
          aborted
        );
      }
      chess.undo();

      if (aborted.flag) break;

      if (!causesStalemate && (!nonStalemateBest || val > nonStalemateBest.evalCp)) {
        nonStalemateBest = { move: m, evalCp: val };
      }
      if (val > iterBestEval) {
        iterBestEval = val;
        iterBestMove = m;
      }
      if (val > alpha) {
        alpha = val;
      }
    }

    if (!aborted.flag) {
      // Avoid accidental stalemate when we have a clearly winning non-stalemate move
      if (iterBestEval === 0 && nonStalemateBest && nonStalemateBest.evalCp > 120) {
        bestMove = nonStalemateBest.move;
        bestEvalCp = nonStalemateBest.evalCp;
      } else {
        bestMove = iterBestMove;
        bestEvalCp = iterBestEval;
      }
      completedDepth = depth;

      // Stop early if forced checkmate is already found
      if (bestEvalCp >= 14000) break;
    } else {
      break;
    }

    if (Date.now() >= deadlineMs) break;
  }

  return { bestMove, bestEvalCp, completedDepth, tt };
}

function evaluateSpecificMoveAtDepth(
  fen: string,
  san: string,
  depth: number,
  tt: Map<string, TTEntry>,
  timeBudgetMs: number
): number | null {
  const chess = new Chess(fen);
  const colorSign = chess.turn() === 'w' ? 1 : -1;
  let moved: Move | null = null;
  try {
    moved = chess.move(san);
  } catch {
    return null;
  }
  if (!moved) return null;

  if (chess.isCheckmate()) return 15000 + depth * 60;
  if (chess.isDraw() || chess.isStalemate() || chess.isInsufficientMaterial()) return 0;

  const aborted = { flag: false };
  const val = -coachNegamax(
    chess,
    Math.max(0, depth - 1),
    -30000,
    30000,
    -colorSign,
    tt,
    Date.now() + timeBudgetMs,
    1,
    aborted
  );

  if (aborted.flag) {
    // Fallback to fast 1-ply quiescence-backed eval so time cutoff never yields bogus cpLoss
    const fallbackAborted = { flag: false };
    return -coachNegamax(
      chess,
      Math.min(1, Math.max(0, depth - 1)),
      -30000,
      30000,
      -colorSign,
      tt,
      Date.now() + 80,
      1,
      fallbackAborted
    );
  }
  return val;
}

/**
 * Mode B: Full Post-Game Review Analyzer (GDD §13.3 & §15.1).
 * Uses the 2000-level quiescence-backed alpha-beta coach engine offline.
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
    const search = searchCoachBestMove(fenBefore, 3, 25);
    if (!search) break;

    const best = search.bestMove;
    const bestEvalCp = search.bestEvalCp;
    let playedEvalCp = bestEvalCp;

    if (movesSan[i] !== best.san) {
      const evaluated = evaluateSpecificMoveAtDepth(
        fenBefore,
        movesSan[i],
        Math.max(1, search.completedDepth),
        search.tt,
        18
      );
      if (evaluated !== null) {
        playedEvalCp = evaluated;
      }
    }

    const cpLoss = Math.max(0, bestEvalCp - playedEvalCp);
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
      evalBeforeCp: bestEvalCp,
      evalAfterCp: playedEvalCp,
      cpLoss,
      bestMoveSan: best.san,
      bestMoveFrom: best.from,
      bestMoveTo: best.to,
      classification,
      coachNote: buildCoachNote(classification, movesSan[i], best.san, isPlayerMove),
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

function isPawnPassedAfterMove(chessAfter: Chess, sq: string, color: 'w' | 'b'): boolean {
  const file = sq.charCodeAt(0) - 97;
  const rankIdx = 8 - Number(sq[1]); // 0 = rank 8, 7 = rank 1
  const board = chessAfter.board();
  const opp = color === 'w' ? 'b' : 'w';

  for (let df = -1; df <= 1; df++) {
    const f = file + df;
    if (f < 0 || f > 7) continue;
    if (color === 'w') {
      for (let r = 0; r < rankIdx; r++) {
        if (board[r][f]?.type === 'p' && board[r][f]?.color === opp) return false;
      }
    } else {
      for (let r = rankIdx + 1; r < 8; r++) {
        if (board[r][f]?.type === 'p' && board[r][f]?.color === opp) return false;
      }
    }
  }
  return true;
}

function getFileOpenStatus(chessAfter: Chess, fileChar: string, color: 'w' | 'b'): 'open' | 'semi' | 'closed' {
  const f = fileChar.charCodeAt(0) - 97;
  const board = chessAfter.board();
  let friendlyPawn = false;
  let enemyPawn = false;
  for (let r = 0; r < 8; r++) {
    const p = board[r][f];
    if (p?.type === 'p') {
      if (p.color === color) friendlyPawn = true;
      else enemyPawn = true;
    }
  }
  if (!friendlyPawn && !enemyPawn) return 'open';
  if (!friendlyPawn && enemyPawn) return 'semi';
  return 'closed';
}

/**
 * 2000-level On-demand Coach Hint for matches against Coach Arthur:
 * Runs iterative-deepening alpha-beta (up to depth 4 + 6-ply capture/check quiescence)
 * so suggestions never hang pieces on horizon-effect checks and explain the real chess plan.
 */
export function getCoachHint(fen: string): CoachHintResult | null {
  const search = searchCoachBestMove(fen, 4, 240);
  if (!search) return null;

  const m = search.bestMove;
  const bestEvalCp = search.bestEvalCp;
  const chessBefore = new Chess(fen);
  const side = chessBefore.turn();
  const opp = side === 'w' ? 'b' : 'w';
  const colorSign = side === 'w' ? 1 : -1;
  const wasInCheck = chessBefore.inCheck();
  const staticBeforeCp = colorSign * evaluatePositionWhiteCp(chessBefore);
  const wasPieceAttacked = chessBefore.isAttacked(m.from, opp);

  const chessAfter = new Chess(fen);
  chessAfter.move(m);
  const isMateIn1 = chessAfter.isCheckmate();
  const givesCheck = chessAfter.inCheck();
  const pieceLabel = PIECE_NAMES[m.piece] ?? 'piece';
  const evalGainCp = bestEvalCp - staticBeforeCp;

  let concept = 'POSITIONAL PLAN';
  let tip = `${m.san} improves your ${pieceLabel}'s coordination and strengthens your position.`;

  if (isMateIn1) {
    concept = 'CHECKMATE!';
    tip = `${m.san} delivers checkmate right away! Look at how every escape square is covered.`;
  } else if (bestEvalCp >= 14000) {
    concept = 'FORCED MATE';
    tip = `${m.san} kicks off a forced checkmate sequence — keep the pressure on the enemy King!`;
  } else if (wasInCheck) {
    concept = 'DEFENSE';
    tip = m.captured
      ? `${m.san} gets out of check by capturing the attacker safely.`
      : `${m.san} steps cleanly out of check while keeping your pieces well-protected.`;
  } else if (m.promotion) {
    concept = 'PROMOTION';
    tip = `Promote with ${m.san} to bring decisive firepower onto the board!`;
  } else if (m.san === 'O-O' || m.san === 'O-O-O') {
    concept = 'KING SAFETY';
    tip = `Castling (${m.san}) shelters your King behind pawns and brings your Rook into play.`;
  } else if (givesCheck && evalGainCp >= 140) {
    concept = 'TACTICAL CHECK';
    tip = m.captured
      ? `${m.san} captures with check and wins material cleanly after all replies.`
      : `${m.san} delivers a strong check with a concrete tactical follow-up — not just a random check!`;
  } else if (m.captured) {
    const capLabel = PIECE_NAMES[m.captured] ?? 'piece';
    const capVal = PIECE_VALUES[m.captured] ?? 100;
    const myVal = PIECE_VALUES[m.piece] ?? 100;
    if (evalGainCp >= 120 || capVal > myVal + 50) {
      concept = 'TACTICAL WIN';
      tip = `${m.san} captures the ${capLabel} and comes out ahead once the dust settles.`;
    } else {
      concept = 'SOUND EXCHANGE';
      tip = `${m.san} captures the ${capLabel} on good terms, keeping your structure and pieces active.`;
    }
  } else if (wasPieceAttacked && m.piece !== 'p' && m.piece !== 'k') {
    concept = 'PIECE SAFETY';
    tip = `Your ${pieceLabel} on ${m.from} was under attack! ${m.san} moves it to safety on an active square.`;
  } else if (givesCheck) {
    concept = 'INITIATIVE';
    tip = `${m.san} checks the enemy King on a safe square, forcing an awkward reply and gaining tempo.`;
  } else if (
    (m.piece === 'n' || m.piece === 'b') &&
    ((side === 'w' && m.from[1] === '1') || (side === 'b' && m.from[1] === '8'))
  ) {
    concept = 'DEVELOPMENT';
    tip = `Develop your ${pieceLabel} to ${m.to} (${m.san}) to fight for central squares and prepare castling.`;
  } else if (m.piece === 'r') {
    const fileStatus = getFileOpenStatus(chessAfter, m.to[0], side);
    const onSeventh = (side === 'w' && m.to[1] === '7') || (side === 'b' && m.to[1] === '2');
    if (onSeventh) {
      concept = 'ROOK ON THE 7TH';
      tip = `${m.san} invades the opponent's 7th rank, tying down their King and pawns!`;
    } else if (fileStatus === 'open' || fileStatus === 'semi') {
      concept = 'OPEN FILE';
      tip = `${m.san} plants your Rook on a ${fileStatus === 'open' ? 'wide-open' : 'semi-open'} file for long-term pressure.`;
    } else {
      concept = 'ROOK ACTIVITY';
      tip = `${m.san} centralizes your Rook so it is ready when the position opens up.`;
    }
  } else if (m.piece === 'p') {
    if (isPawnPassedAfterMove(chessAfter, m.to, side) && ((side === 'w' && Number(m.to[1]) >= 4) || (side === 'b' && Number(m.to[1]) <= 5))) {
      concept = 'PASSED PAWN';
      tip = `Push your passed pawn with ${m.san} — advancing it forces the opponent onto the defensive!`;
    } else if (['d4', 'e4', 'd5', 'e5', 'c4', 'c5'].includes(m.to)) {
      concept = 'CENTER CONTROL';
      tip = `${m.san} claims central space and opens diagonals for your pieces.`;
    } else {
      concept = 'PAWN STRUCTURE';
      tip = `${m.san} improves your pawn structure and supports key squares.`;
    }
  } else if (evalGainCp >= 160) {
    concept = 'TACTICAL THREAT';
    tip = `${m.san} creates a concrete tactical threat that your opponent will struggle to meet.`;
  }

  return {
    from: m.from,
    to: m.to,
    san: m.san,
    concept,
    tip,
  };
}


