import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type PieceSymbol, type Square } from 'chess.js';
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

function getOpponentStartChatter(opponent: NpcData, playerColor: 'w' | 'b'): string {
  if (opponent.isTutorial) {
    return 'Dad: "You play White! Click a piece to see its legal squares—try pushing e2 to e4 or developing a Knight."';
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
  onConsumeItem,
  onFinishMatch,
  onCancel,
}) => {
  const [phase, setPhase] = useState<'prep' | 'playing' | 'summary'>('prep');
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
      if (moved.san === 'O-O' || moved.san === 'O-O-O') {
        setTableChatter(`You castled (${moved.san}) — Dad: "Awesome! That keeps your King super safe!"`);
      } else if (current.inCheck()) {
        setTableChatter(`You played ${moved.san} — Dad: "Check! Great pressure on my King!"`);
      } else if (moved.captured) {
        setTableChatter(`You played ${moved.san} — Dad: "Nice capture! Winning material helps you win."`);
      } else {
        setTableChatter(`You played ${moved.san}. Dad is thinking...`);
      }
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
            CHESS MATCH — {opponent.name.toUpperCase()} (RTG {opponentRating})
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {phase === 'playing' && boardChess.inCheck() && (
              <span className="bg-[#c92a2a] text-white border border-white/50 px-2 py-0.5 font-display text-[10px]">
                CHECK!
              </span>
            )}
            {phase === 'summary' && matchResult && (
              <span className="bg-[#d99b26] text-[#1f1408] border border-[#1f1408] px-2 py-0.5 font-display text-[10px]">
                {matchResult.outcomeTag}
              </span>
            )}
            {phase === 'prep' && (
              <button
                onClick={onCancel}
                className="rpg-btn px-2.5 py-0.5 font-display text-[10px] cursor-pointer"
              >
                LEAVE
              </button>
            )}
            {phase === 'playing' && (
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

              <button
                onClick={startMatch}
                className="w-full rpg-btn-green py-2.5 font-display text-xs sm:text-sm cursor-pointer"
              >
                ▶ BEGIN MATCH
              </button>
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
        {phase !== 'prep' && (
          <div className="p-1.5 sm:p-2.5 bg-[#234532] flex-1 min-h-0 flex flex-col md:grid md:grid-cols-[minmax(0,1fr)_248px] gap-1.5 sm:gap-2.5 items-center overflow-hidden">
            {/* Board Column */}
            <div className="flex flex-col items-center justify-center w-full shrink-0">
              <div
                className={`w-full max-w-[min(94vw,50dvh)] md:max-w-[min(420px,78dvh)] rpg-wood-panel p-1.5 box-border ${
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
                  <p className="text-xs sm:text-sm text-[#2b1a0e] leading-snug line-clamp-2 md:line-clamp-none">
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
