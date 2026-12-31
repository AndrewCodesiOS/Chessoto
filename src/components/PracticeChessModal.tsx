import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import { chooseOpponentMove } from '../game/chessEngine';
import { sound } from '../game/audio';
import { ChessPieceSvg } from './ChessPieceSvg';

interface PracticeChessModalProps {
  playerName: string;
  playerRating: number;
  onClose: () => void;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

function detectOpeningName(movesSan: string[]): string {
  const line = movesSan.join(' ');
  if (line.startsWith('e4 c6 d4 d5')) return 'Caro-Kann Defense (Main Line)';
  if (line.startsWith('e4 c6')) return 'Caro-Kann Defense';
  if (line.startsWith('e4 e5 Nf3 Nc6 Bb5')) return 'Ruy Lopez (Spanish Opening)';
  if (line.startsWith('e4 e5 Nf3 Nc6 Bc4')) return 'Italian Game';
  if (line.startsWith('e4 e5 Nf3 Nc6 d4')) return 'Scotch Game';
  if (line.startsWith('e4 e5 f4')) return "King's Gambit";
  if (line.startsWith('e4 c5')) return 'Sicilian Defense';
  if (line.startsWith('e4 e6')) return 'French Defense';
  if (line.startsWith('e4 d5')) return 'Scandinavian Defense';
  if (line.startsWith('e4 e5')) return "King's Pawn Game";
  if (line.startsWith('d4 d5 c4')) return "Queen's Gambit";
  if (line.startsWith('d4 d5 Bf4') || line.startsWith('d4 Nf6 Bf4')) return 'London System';
  if (line.startsWith('d4 Nf6 c4')) return 'Indian Defense';
  if (line.startsWith('d4 d5')) return "Queen's Pawn Game";
  if (line.startsWith('c4')) return 'English Opening';
  if (line.startsWith('Nf3')) return 'Réti Opening';
  if (movesSan.length === 0) return 'Starting Position';
  return 'Free Study Position';
}

export const PracticeChessModal: React.FC<PracticeChessModalProps> = ({
  playerName,
  playerRating,
  onClose,
}) => {
  const [practiceMode, setPracticeMode] = useState<'solo' | 'spar'>('solo');
  const [orientation, setOrientation] = useState<'w' | 'b'>('w');
  const chessRef = useRef<Chess>(new Chess());
  const movesSanRef = useRef<string[]>([]);

  const [fen, setFen] = useState<string>(chessRef.current.fen());
  const [movesSan, setMovesSan] = useState<string[]>([]);
  const [selectedSq, setSelectedSq] = useState<Square | null>(null);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{ from: Square; to: Square } | null>(null);
  const [botThinking, setBotThinking] = useState(false);

  const boardChess = useMemo(() => new Chess(fen), [fen]);
  const turn = boardChess.turn();
  const isGameOver = boardChess.isGameOver();
  const openingName = useMemo(() => detectOpeningName(movesSan), [movesSan]);

  const canHumanMoveTurn =
    !isGameOver &&
    !botThinking &&
    (practiceMode === 'solo' || turn === orientation);

  const legalTargets = useMemo(() => {
    if (!selectedSq || !canHumanMoveTurn) return new Map<string, boolean>();
    const moves = boardChess.moves({ square: selectedSq, verbose: true });
    const map = new Map<string, boolean>();
    for (const m of moves) {
      map.set(m.to, Boolean(m.captured));
    }
    return map;
  }, [selectedSq, boardChess, canHumanMoveTurn]);

  const statusText = useMemo(() => {
    if (boardChess.isCheckmate()) {
      const winner = turn === 'w' ? 'Black' : 'White';
      return `Checkmate! ${winner} wins the study game.`;
    }
    if (boardChess.isStalemate()) {
      return 'Stalemate — no legal moves left, and the King is not in check.';
    }
    if (boardChess.isDraw()) {
      return 'Draw position reached.';
    }
    if (botThinking) {
      return 'Practice sparring engine is thinking...';
    }
    if (boardChess.inCheck()) {
      return `Check! ${turn === 'w' ? 'White' : 'Black'} must protect the King.`;
    }
    if (practiceMode === 'solo') {
      return `Solo Practice — Play ${turn === 'w' ? 'White' : 'Black'}'s move yourself!`;
    }
    return turn === orientation
      ? `Your turn (${orientation === 'w' ? 'White' : 'Black'}) — unrated bedroom practice.`
      : 'Sparring side to move...';
  }, [boardChess, turn, botThinking, practiceMode, orientation]);

  // Optional unrated sparring response when in 'spar' mode
  useEffect(() => {
    if (practiceMode !== 'spar') return;
    const current = chessRef.current;
    if (current.isGameOver()) return;
    if (current.turn() === orientation) return;

    setBotThinking(true);
    const timer = window.setTimeout(() => {
      const choice = chooseOpponentMove(current.fen(), playerRating, {
        openingStyle: 'classical',
        movesSan: movesSanRef.current,
      });
      if (!choice) {
        setBotThinking(false);
        return;
      }
      const moved = current.move(choice.move);
      const nextMoves = [...movesSanRef.current, moved.san];
      movesSanRef.current = nextMoves;
      setFen(current.fen());
      setMovesSan(nextMoves);
      setLastMove({ from: moved.from, to: moved.to });
      setBotThinking(false);

      if (current.inCheck()) sound.playCheck();
      else if (moved.captured) sound.playChessCapture();
      else sound.playChessMove();
    }, 360);

    return () => window.clearTimeout(timer);
  }, [fen, practiceMode, orientation, playerRating]);

  const commitMove = (from: Square, to: Square, promotion?: string) => {
    const current = chessRef.current;
    const moved = current.move({ from, to, promotion: promotion ?? 'q' });
    if (!moved) return;

    const nextMoves = [...movesSanRef.current, moved.san];
    movesSanRef.current = nextMoves;
    setFen(current.fen());
    setMovesSan(nextMoves);
    setLastMove({ from: moved.from, to: moved.to });
    setSelectedSq(null);
    setPendingPromotion(null);

    if (current.isCheckmate()) sound.playVictory();
    else if (current.inCheck()) sound.playCheck();
    else if (moved.captured) sound.playChessCapture();
    else sound.playChessMove();
  };

  const handleSquareClick = (sq: Square) => {
    if (!canHumanMoveTurn || pendingPromotion) return;

    const piece = boardChess.get(sq);
    if (selectedSq) {
      if (selectedSq === sq) {
        setSelectedSq(null);
        return;
      }
      if (legalTargets.has(sq)) {
        const movingPiece = boardChess.get(selectedSq);
        const isPromoRank =
          (turn === 'w' && sq[1] === '8') || (turn === 'b' && sq[1] === '1');
        if (movingPiece?.type === 'p' && isPromoRank) {
          setPendingPromotion({ from: selectedSq, to: sq });
          return;
        }
        commitMove(selectedSq, sq);
        return;
      }
    }

    if (piece && piece.color === turn) {
      setSelectedSq(sq);
    } else {
      setSelectedSq(null);
    }
  };

  const handleUndo = () => {
    const current = chessRef.current;
    if (movesSanRef.current.length === 0) return;

    // In sparring mode, undo back to the player's own turn (2 plies if bot just replied)
    const stepsToUndo =
      practiceMode === 'spar' && current.turn() === orientation && movesSanRef.current.length >= 2
        ? 2
        : 1;

    for (let i = 0; i < stepsToUndo; i++) {
      current.undo();
    }
    const nextMoves = movesSanRef.current.slice(0, Math.max(0, movesSanRef.current.length - stepsToUndo));
    movesSanRef.current = nextMoves;
    setFen(current.fen());
    setMovesSan(nextMoves);
    setSelectedSq(null);
    setPendingPromotion(null);
    setLastMove(null);
    setBotThinking(false);
    sound.playDialogueBlip();
  };

  const handleReset = () => {
    chessRef.current = new Chess();
    movesSanRef.current = [];
    setFen(chessRef.current.fen());
    setMovesSan([]);
    setSelectedSq(null);
    setPendingPromotion(null);
    setLastMove(null);
    setBotThinking(false);
    sound.playPickup();
  };

  const displayRanks = orientation === 'w' ? RANKS : [...RANKS].reverse();
  const displayFiles = orientation === 'w' ? FILES : [...FILES].reverse();

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-1 sm:p-2 overflow-hidden">
      <div className="w-full max-w-[760px] max-h-[97dvh] rpg-win95-panel overflow-hidden flex flex-col">
        {/* Header Bar */}
        <div className="flex items-center justify-between px-2.5 py-1 bg-[#2a4d7d] text-[#f8f9fc] border-b-2 border-[#1e1b16] shrink-0">
          <div className="font-display text-[11px] sm:text-xs truncate">
            {playerName.toUpperCase()}&apos;S BEDROOM PRACTICE BOARD · UNRATED
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {boardChess.inCheck() && !boardChess.isCheckmate() && (
              <span className="bg-[#c92a2a] text-white border border-white/50 px-2 py-0.5 font-display text-[10px]">
                CHECK!
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rpg-btn px-2 py-0.5 font-display text-[10px] cursor-pointer"
            >
              STAND UP
            </button>
          </div>
        </div>

        {/* Wooden Tabletop Layout */}
        <div className="p-1.5 sm:p-2.5 bg-[#234532] flex-1 min-h-0 flex flex-col md:grid md:grid-cols-[minmax(0,1fr)_248px] gap-1.5 sm:gap-2.5 items-center overflow-hidden">
          {/* Interactive Chessboard */}
          <div className="flex flex-col items-center justify-center w-full shrink-0">
            <div className="w-full max-w-[min(94vw,48dvh)] md:max-w-[min(420px,78dvh)] rpg-wood-panel p-1 sm:p-1.5 box-border">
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
                      const isCheckedKing =
                        boardChess.inCheck() && piece?.type === 'k' && piece.color === turn;

                      let bgClass = isLight ? 'bg-[#efe2c4]' : 'bg-[#4f7a53]';
                      if (isLast) bgClass = isLight ? 'bg-[#f4df89]' : 'bg-[#8ea547]';
                      if (isSelected) bgClass = 'bg-[#e3ae3b]';
                      if (isCheckedKing) bgClass = 'bg-[#c93b3b]';

                      return (
                        <button
                          key={sq}
                          type="button"
                          onClick={() => handleSquareClick(sq)}
                          className={`relative min-w-0 min-h-0 w-full h-full p-0 m-0 border-0 block overflow-hidden focus:outline-none ${bgClass}`}
                          aria-label={`Practice square ${sq}`}
                        >
                          {fIdx === 0 && (
                            <span
                              className={`absolute top-0.5 left-0.5 sm:left-1 font-mono-nums text-[9px] sm:text-xs leading-none pointer-events-none select-none z-10 ${
                                isLight ? 'text-[#4f7a53]' : 'text-[#efe2c4]'
                              }`}
                            >
                              {rank}
                            </span>
                          )}
                          {rIdx === 7 && (
                            <span
                              className={`absolute bottom-0.5 right-0.5 sm:right-1 font-mono-nums text-[9px] sm:text-xs leading-none pointer-events-none select-none z-10 ${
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

                          {isLegal && !isCapture && (
                            <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 sm:w-3 sm:h-3 bg-black/35 pointer-events-none" />
                          )}
                          {isLegal && isCapture && (
                            <span className="absolute inset-1 border-4 border-black/35 pointer-events-none" />
                          )}
                        </button>
                      );
                    })
                  )}
                </div>

                {pendingPromotion && (
                  <div className="absolute inset-0 bg-black/65 flex items-center justify-center p-4 z-20">
                    <div className="rpg-parchment p-3 sm:p-4 text-center space-y-2.5">
                      <div className="font-display text-xs text-[#2b1a0e]">PROMOTE PAWN</div>
                      <div className="flex items-center gap-2">
                        {(['q', 'r', 'b', 'n'] as const).map((promo) => (
                          <button
                            key={promo}
                            type="button"
                            onClick={() =>
                              commitMove(pendingPromotion.from, pendingPromotion.to, promo)
                            }
                            className="w-11 h-11 sm:w-12 sm:h-12 p-1 rpg-btn cursor-pointer"
                          >
                            <ChessPieceSvg type={promo} color={turn} />
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right / Bottom Bedroom Study Ledger */}
          <div className="flex flex-col gap-1.5 sm:gap-2 w-full flex-1 min-h-0 md:h-full md:max-h-[min(466px,76dvh)]">
            {/* Mode Switch + Study Controls */}
            <div className="rpg-parchment p-1.5 sm:p-2.5 space-y-1.5 shrink-0">
              <div className="flex items-center justify-between gap-2 border-b border-[#c9a66b] pb-1">
                <span className="font-display text-[9px] sm:text-[10px] text-[#4a3019] truncate">
                  {openingName}
                </span>
                <span className="font-mono-nums text-[11px] sm:text-xs text-[#256630] font-bold shrink-0">
                  {turn === 'w' ? 'WHITE' : 'BLACK'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    sound.playDialogueBlip();
                    setPracticeMode('solo');
                    setBotThinking(false);
                  }}
                  className={`py-1 px-1.5 sm:py-1.5 sm:px-2 font-display text-[9px] sm:text-[10px] cursor-pointer ${
                    practiceMode === 'solo' ? 'rpg-btn-green' : 'rpg-btn'
                  }`}
                >
                  {practiceMode === 'solo' ? '▶ ' : ''}SOLO (BOTH)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sound.playDialogueBlip();
                    setPracticeMode('spar');
                  }}
                  className={`py-1 px-1.5 sm:py-1.5 sm:px-2 font-display text-[9px] sm:text-[10px] cursor-pointer ${
                    practiceMode === 'spar' ? 'rpg-btn-primary' : 'rpg-btn'
                  }`}
                >
                  {practiceMode === 'spar' ? '▶ ' : ''}SPAR BOT
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  disabled={movesSan.length === 0}
                  onClick={handleUndo}
                  className="rpg-btn py-1 px-1 font-display text-[9px] sm:text-[10px] cursor-pointer disabled:opacity-45"
                >
                  ◀ UNDO
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sound.playDialogueBlip();
                    setOrientation((o) => (o === 'w' ? 'b' : 'w'));
                  }}
                  className="rpg-btn py-1 px-1 font-display text-[9px] sm:text-[10px] cursor-pointer"
                >
                  ⇅ FLIP
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="rpg-btn py-1 px-1 font-display text-[9px] sm:text-[10px] cursor-pointer"
                >
                  ↺ RESET
                </button>
              </div>

              <p className="text-[11px] sm:text-xs text-[#3d2815] leading-tight line-clamp-2">
                {statusText}
              </p>
            </div>

            {/* Paper Practice Scoresheet */}
            <div className="rpg-win95-inset p-1.5 sm:p-2 flex-1 min-h-[56px] flex flex-col">
              <div className="font-display text-[9px] sm:text-[10px] text-[#4c3924] border-b border-[#b0a489] pb-0.5 mb-1 flex items-center justify-between shrink-0">
                <span>STUDY SCORESHEET</span>
                <span className="text-[9px] text-[#6b5842]">UNRATED</span>
              </div>
              <div className="overflow-y-auto flex-1 font-mono-nums text-sm sm:text-base leading-tight space-y-0.5">
                {movesSan.length === 0 ? (
                  <div className="text-xs sm:text-sm text-[#786a52] pt-0.5">
                    Tap any piece to practice openings, tactics, or checkmates!
                  </div>
                ) : (
                  Array.from({ length: Math.ceil(movesSan.length / 2) }).map((_, i) => (
                    <div
                      key={i}
                      className="grid grid-cols-[24px_1fr_1fr] gap-2 border-b border-[#dfd6be]"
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
      </div>
    </div>
  );
};
