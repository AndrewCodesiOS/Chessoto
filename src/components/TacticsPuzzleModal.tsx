import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import {
  CHESS_PUZZLES,
  TOTAL_PUZZLES,
  type ChessPuzzle,
  type PuzzleStation,
} from '../game/puzzlesData';
import { ChessPieceSvg } from './ChessPieceSvg';
import { sound } from '../game/audio';

export type PuzzleDeskTab = PuzzleStation | 'all';

interface TacticsPuzzleModalProps {
  initialStation: PuzzleDeskTab;
  solvedPuzzleIds: string[];
  playerMoney: number;
  onSolvePuzzle: (puzzle: ChessPuzzle) => void;
  onClose: () => void;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

export const TacticsPuzzleModal: React.FC<TacticsPuzzleModalProps> = ({
  initialStation,
  solvedPuzzleIds,
  playerMoney,
  onSolvePuzzle,
  onClose,
}) => {
  const [filter, setFilter] = useState<PuzzleDeskTab>(initialStation);

  const filteredPuzzles = useMemo(() => {
    if (filter === 'all') return CHESS_PUZZLES;
    return CHESS_PUZZLES.filter((p) => p.station === filter);
  }, [filter]);

  const [activePuzzleId, setActivePuzzleId] = useState<string>(() => {
    const initialList =
      initialStation === 'all'
        ? CHESS_PUZZLES
        : CHESS_PUZZLES.filter((p) => p.station === initialStation);
    const firstUnsolved = initialList.find((p) => !solvedPuzzleIds.includes(p.id));
    return (firstUnsolved ?? initialList[0] ?? CHESS_PUZZLES[0]).id;
  });

  const activePuzzle = useMemo(
    () =>
      CHESS_PUZZLES.find((p) => p.id === activePuzzleId) ??
      filteredPuzzles[0] ??
      CHESS_PUZZLES[0],
    [activePuzzleId, filteredPuzzles]
  );

  const activeIndexInFilter = Math.max(
    0,
    filteredPuzzles.findIndex((p) => p.id === activePuzzle.id)
  );

  const [fen, setFen] = useState<string>(activePuzzle.fen);
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [wrongMoveFlash, setWrongMoveFlash] = useState<{ from: string; to: string } | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{ from: Square; to: Square } | null>(
    null
  );
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2>(0);
  const [status, setStatus] = useState<'playing' | 'replying' | 'solved'>('playing');
  const [feedback, setFeedback] = useState<string>(activePuzzle.prompt);
  const [boardRewardPopup, setBoardRewardPopup] = useState<{
    money: number;
    firstTime: boolean;
  } | null>(null);

  const replyTimerRef = useRef<number | null>(null);
  const wrongTimerRef = useRef<number | null>(null);
  const popupTimerRef = useRef<number | null>(null);

  const clearTimers = () => {
    if (replyTimerRef.current) {
      window.clearTimeout(replyTimerRef.current);
      replyTimerRef.current = null;
    }
    if (wrongTimerRef.current) {
      window.clearTimeout(wrongTimerRef.current);
      wrongTimerRef.current = null;
    }
    if (popupTimerRef.current) {
      window.clearTimeout(popupTimerRef.current);
      popupTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const loadPuzzle = (puzzle: ChessPuzzle) => {
    clearTimers();
    setActivePuzzleId(puzzle.id);
    setFen(puzzle.fen);
    setStepIndex(0);
    setSelectedSquare(null);
    setLastMove(null);
    setWrongMoveFlash(null);
    setPendingPromotion(null);
    setHintLevel(0);
    setStatus('playing');
    setFeedback(puzzle.prompt);
    setBoardRewardPopup(null);
  };

  const handleChangeFilter = (nextFilter: PuzzleDeskTab) => {
    sound.playDialogueBlip();
    setFilter(nextFilter);
    const list =
      nextFilter === 'all' ? CHESS_PUZZLES : CHESS_PUZZLES.filter((p) => p.station === nextFilter);
    if (!list.some((p) => p.id === activePuzzle.id) && list.length > 0) {
      const nextUnsolved = list.find((p) => !solvedPuzzleIds.includes(p.id)) ?? list[0];
      loadPuzzle(nextUnsolved);
    }
  };

  const chess = useMemo(() => new Chess(fen), [fen]);
  const isSolvedAlready = solvedPuzzleIds.includes(activePuzzle.id);

  const legalTargets = useMemo(() => {
    if (!selectedSquare || status !== 'playing') return new Map<string, boolean>();
    const map = new Map<string, boolean>();
    const moves = chess.moves({ square: selectedSquare, verbose: true });
    for (const m of moves) {
      map.set(m.to, Boolean(m.captured));
    }
    return map;
  }, [chess, selectedSquare, status]);

  const hintSquare = useMemo(() => {
    if (hintLevel < 2 || status !== 'playing') return null;
    const expectedSan = activePuzzle.solutionMoves[stepIndex];
    if (!expectedSan) return null;
    const probe = new Chess(fen);
    const moves = probe.moves({ verbose: true });
    const match = moves.find((m) => m.san === expectedSan);
    return match ? match.from : null;
  }, [hintLevel, status, activePuzzle, stepIndex, fen]);

  const executeAttempt = (from: Square, to: Square, promotion?: 'q' | 'r' | 'b' | 'n') => {
    if (status !== 'playing') return;
    const attempt = new Chess(fen);
    let move;
    try {
      move = attempt.move({ from, to, promotion });
    } catch {
      return;
    }
    if (!move) return;

    const expectedSan = activePuzzle.solutionMoves[stepIndex];
    const isFinalMove = stepIndex === activePuzzle.solutionMoves.length - 1;
    const matchesExact = move.san === expectedSan;
    const matchesMateAlt = Boolean(activePuzzle.isMatePuzzle && isFinalMove && attempt.isCheckmate());

    setSelectedSquare(null);
    setPendingPromotion(null);

    if (matchesExact || matchesMateAlt) {
      const nextFen = attempt.fen();
      setFen(nextFen);
      setLastMove({ from: move.from, to: move.to });
      setHintLevel(0);

      if (isFinalMove) {
        sound.playVictory();
        setStatus('solved');
        setFeedback(activePuzzle.explanation);
        const firstTime = !isSolvedAlready;
        setBoardRewardPopup({ money: activePuzzle.rewardMoney, firstTime });
        popupTimerRef.current = window.setTimeout(() => {
          setBoardRewardPopup(null);
        }, 2100);
        onSolvePuzzle(activePuzzle);
      } else {
        if (attempt.inCheck()) sound.playCheck();
        else if (move.captured) sound.playChessCapture();
        else sound.playChessMove();
        setStatus('replying');
        setFeedback(`Nice move (${move.san})! Keep the combo going...`);
        const replySan = activePuzzle.solutionMoves[stepIndex + 1];
        replyTimerRef.current = window.setTimeout(() => {
          const replyGame = new Chess(nextFen);
          const replyMove = replyGame.move(replySan);
          if (replyMove) {
            if (replyMove.captured) sound.playChessCapture();
            else sound.playChessMove();
            setFen(replyGame.fen());
            setLastMove({ from: replyMove.from, to: replyMove.to });
            setStepIndex((s) => s + 2);
            setStatus('playing');
            setFeedback(`Opponent played ${replyMove.san}. Finish the tactic!`);
          }
        }, 380);
      }
    } else {
      sound.playBlunderWarning();
      setWrongMoveFlash({ from, to });
      setFeedback(`${move.san} isn't it — try another move or tap HINT.`);
      wrongTimerRef.current = window.setTimeout(() => {
        setWrongMoveFlash(null);
      }, 600);
    }
  };

  const handleSquareClick = (sq: Square) => {
    if (status !== 'playing' || pendingPromotion) return;

    const piece = chess.get(sq);
    if (selectedSquare) {
      if (selectedSquare === sq) {
        setSelectedSquare(null);
        return;
      }
      if (legalTargets.has(sq)) {
        const movingPiece = chess.get(selectedSquare);
        const isPromo =
          movingPiece?.type === 'p' &&
          ((movingPiece.color === 'w' && sq[1] === '8') ||
            (movingPiece.color === 'b' && sq[1] === '1'));
        if (isPromo) {
          setPendingPromotion({ from: selectedSquare, to: sq });
          return;
        }
        executeAttempt(selectedSquare, sq);
        return;
      }
    }

    if (piece && piece.color === activePuzzle.playerColor) {
      setSelectedSquare(sq);
    } else {
      setSelectedSquare(null);
    }
  };

  const stepPuzzle = (delta: number) => {
    if (filteredPuzzles.length === 0) return;
    sound.playDialogueBlip();
    const nextIdx = (activeIndexInFilter + delta + filteredPuzzles.length) % filteredPuzzles.length;
    loadPuzzle(filteredPuzzles[nextIdx]);
  };

  const handleNextUnsolved = () => {
    sound.playDialogueBlip();
    for (let offset = 1; offset <= filteredPuzzles.length; offset++) {
      const cand = filteredPuzzles[(activeIndexInFilter + offset) % filteredPuzzles.length];
      if (!solvedPuzzleIds.includes(cand.id) && cand.id !== activePuzzle.id) {
        loadPuzzle(cand);
        return;
      }
    }
    stepPuzzle(1);
  };

  const displayRanks = activePuzzle.playerColor === 'w' ? RANKS : [...RANKS].reverse();
  const displayFiles = activePuzzle.playerColor === 'w' ? FILES : [...FILES].reverse();

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-1 sm:p-2 overflow-hidden">
      <div className="w-full max-w-[680px] rpg-win95-panel overflow-hidden flex flex-col max-h-[97dvh]">
        {/* Compact Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1 bg-[#1e3c6b] text-[#f8f3e3] border-b-2 border-[#1e1b16] shrink-0">
          <div className="flex items-center gap-1">
            {(
              [
                { id: 'school', label: 'TACTICS' },
                { id: 'lab', label: 'ENDGAME' },
                { id: 'all', label: 'ALL' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleChangeFilter(tab.id)}
                className={`px-2 py-0.5 font-display text-[10px] cursor-pointer border ${
                  filter === tab.id
                    ? 'bg-[#f4d06f] text-[#1f160a] border-[#1e1b16]'
                    : 'bg-[#2a4d7d] text-[#dbe7f7] border-[#4c72a6] hover:bg-[#355e94]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="font-mono-nums text-sm text-[#86efac] font-bold">
              ${playerMoney}
            </span>
            <span className="font-mono-nums text-sm text-[#fde68a]">
              ★ {solvedPuzzleIds.length}/{TOTAL_PUZZLES}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="rpg-btn px-2 py-0.5 font-display text-[10px] cursor-pointer"
            >
              CLOSE
            </button>
          </div>
        </div>

        {/* Minimal 2-Column Body: 9:16 Portrait-Ready + Landscape-Enhanced */}
        <div className="p-1.5 sm:p-2.5 bg-[#234532] flex-1 min-h-0 overflow-hidden flex flex-col md:grid md:grid-cols-[minmax(0,min(365px,72dvh))_minmax(215px,1fr)] gap-2 sm:gap-2.5 items-center justify-center">
          {/* Left: Perfect 8x8 Wooden Chessboard */}
          <div className="w-full max-w-[min(92vw,47dvh)] md:max-w-[min(365px,72dvh)] mx-auto shrink-0">
            <div className="rpg-wood-panel p-1.5 box-border">
              <div className="relative w-full aspect-square border-2 border-[#1c1109] bg-[#1c1109] overflow-hidden box-border">
                <div className="grid grid-cols-8 grid-rows-8 w-full h-full">
                  {displayRanks.map((rank, rIdx) =>
                    displayFiles.map((file, fIdx) => {
                      const sq = `${file}${rank}` as Square;
                      const isLight = (rIdx + fIdx) % 2 === 0;
                      const piece = chess.get(sq);
                      const isSelected = selectedSquare === sq;
                      const isLegalTarget = legalTargets.has(sq);
                      const isCaptureTarget = legalTargets.get(sq) === true;
                      const isLast = lastMove && (lastMove.from === sq || lastMove.to === sq);
                      const isWrong =
                        wrongMoveFlash &&
                        (wrongMoveFlash.from === sq || wrongMoveFlash.to === sq);
                      const isHint = hintSquare === sq;

                      let bgClass = isLight ? 'bg-[#efe2c4]' : 'bg-[#4f7a53]';
                      if (isLast) bgClass = isLight ? 'bg-[#f4df89]' : 'bg-[#8ea547]';
                      if (isHint) bgClass = isLight ? 'bg-[#6ed3c6]' : 'bg-[#2a9d8f]';
                      if (isSelected) bgClass = 'bg-[#e3ae3b]';
                      if (isWrong) bgClass = 'bg-[#c93b3b]';

                      return (
                        <button
                          key={sq}
                          type="button"
                          onClick={() => handleSquareClick(sq)}
                          className={`relative min-w-0 min-h-0 w-full h-full p-0 m-0 border-0 block overflow-hidden focus:outline-none cursor-pointer ${bgClass} ${
                            isHint ? 'ring-2 ring-inset ring-[#fff4b8]' : ''
                          }`}
                          aria-label={`Square ${sq}`}
                        >
                          {fIdx === 0 && (
                            <span
                              className={`absolute top-0.5 left-1 font-mono-nums text-[10px] leading-none pointer-events-none select-none z-10 ${
                                isLight ? 'text-[#4f7a53]' : 'text-[#efe2c4]'
                              }`}
                            >
                              {rank}
                            </span>
                          )}
                          {rIdx === 7 && (
                            <span
                              className={`absolute bottom-0.5 right-1 font-mono-nums text-[10px] leading-none pointer-events-none select-none z-10 ${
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

                          {isLegalTarget && !isCaptureTarget && (
                            <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-black/35 pointer-events-none" />
                          )}
                          {isLegalTarget && isCaptureTarget && (
                            <span className="absolute inset-1 border-[3px] border-black/40 pointer-events-none" />
                          )}
                        </button>
                      );
                    })
                  )}
                </div>

                {/* Brief Reward Popup Over Board Upon Completion */}
                {boardRewardPopup && (
                  <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center p-4">
                    <div className="bg-[#1b2b20]/95 border-[3px] border-[#f4d06f] px-5 py-3.5 text-center shadow-[0_6px_0_rgba(0,0,0,0.45)] animate-bounce">
                      <div className="font-display text-xs sm:text-sm text-[#fde68a] tracking-wider">
                        ★ PUZZLE COMPLETE! ★
                      </div>
                      {boardRewardPopup.firstTime ? (
                        <div className="mt-1 font-mono-nums text-2xl sm:text-3xl font-bold text-[#86efac] leading-none">
                          +${boardRewardPopup.money}{' '}
                          <span className="text-base text-[#f4d06f]">· +2 RTG</span>
                        </div>
                      ) : (
                        <div className="mt-1 font-display text-[11px] text-[#dbeafe]">
                          CLEAN SOLVE!
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Pawn Promotion Picker */}
                {pendingPromotion && (
                  <div className="absolute inset-0 bg-black/65 flex items-center justify-center p-4 z-30">
                    <div className="rpg-parchment p-3.5 text-center space-y-2.5">
                      <div className="font-display text-xs text-[#2b1a0e]">PROMOTE PAWN</div>
                      <div className="flex items-center gap-2">
                        {(['q', 'r', 'b', 'n'] as const).map((promo) => (
                          <button
                            key={promo}
                            type="button"
                            onClick={() =>
                              executeAttempt(pendingPromotion.from, pendingPromotion.to, promo)
                            }
                            className="w-11 h-11 p-1 rpg-btn cursor-pointer"
                          >
                            <ChessPieceSvg type={promo} color={activePuzzle.playerColor} />
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right / Bottom: Minimal Puzzle Control Card (Zero Scroll on 9:16) */}
          <div className="w-full rpg-parchment p-2 sm:p-3 space-y-1.5 sm:space-y-2.5">
            {/* Compact Puzzle Selector Row */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => stepPuzzle(-1)}
                className="rpg-btn px-2 py-0.5 font-display text-[10px] cursor-pointer shrink-0"
                aria-label="Previous puzzle"
              >
                ◀
              </button>
              <select
                value={activePuzzle.id}
                onChange={(e) => {
                  const found = filteredPuzzles.find((p) => p.id === e.target.value);
                  if (found) {
                    sound.playDialogueBlip();
                    loadPuzzle(found);
                  }
                }}
                className="flex-1 min-w-0 bg-[#fffdf6] border-2 border-[#7b6240] px-1.5 py-0.5 text-xs font-semibold text-[#1f1912] focus:outline-none cursor-pointer"
                aria-label="Select puzzle"
              >
                {filteredPuzzles.map((p, idx) => (
                  <option key={p.id} value={p.id}>
                    {solvedPuzzleIds.includes(p.id) ? '★ ' : '☆ '}
                    {idx + 1}. {p.title}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => stepPuzzle(1)}
                className="rpg-btn px-2 py-0.5 font-display text-[10px] cursor-pointer shrink-0"
                aria-label="Next puzzle"
              >
                ▶
              </button>
            </div>

            {/* Title, Side & Reward Badge */}
            <div className="border-b-2 border-[#c9a66b] pb-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-[9px] sm:text-[10px] text-[#7a4f1d] truncate">
                  {activePuzzle.playerColor === 'w' ? 'WHITE' : 'BLACK'} · {activePuzzle.category}
                </span>
                <span
                  className={`font-mono-nums text-xs font-bold px-1.5 py-0.5 border shrink-0 ${
                    isSolvedAlready
                      ? 'bg-[#dcfce7] border-[#2e7d32] text-[#14532d]'
                      : 'bg-[#fef3c7] border-[#b45309] text-[#78350f]'
                  }`}
                >
                  {isSolvedAlready ? '★ SOLVED' : `+$${activePuzzle.rewardMoney}`}
                </span>
              </div>
              <h3 className="font-display text-xs sm:text-sm text-[#1f1912] mt-0.5 truncate">
                {activePuzzle.title}
              </h3>
            </div>

            {/* Single Clean Prompt / Feedback Box */}
            <div
              className={`p-1.5 sm:p-2 border-2 text-xs leading-snug ${
                status === 'solved'
                  ? 'bg-[#dff2d8] border-[#4c8540] text-[#1a3d16]'
                  : wrongMoveFlash
                    ? 'bg-[#fae1df] border-[#b5453c] text-[#6e1c17]'
                    : 'bg-[#fffdf6] border-[#c9b382] text-[#2b2218]'
              }`}
            >
              <p>{feedback}</p>
            </div>

            {/* Inline Hint Note (only when asked) */}
            {hintLevel >= 1 && status !== 'solved' && (
              <div className="p-1.5 bg-[#e3f5f2] border-2 border-[#2b8a7e] text-[11px] sm:text-xs text-[#15453f] leading-tight">
                <span className="font-display text-[9px] text-[#17695e] block">
                  HINT {hintLevel === 2 ? '· PIECE HIGHLIGHTED' : ''}
                </span>
                {activePuzzle.hint}
              </div>
            )}

            {/* Minimal Controls */}
            <div className="flex items-center gap-1.5">
              {status === 'solved' ? (
                <button
                  type="button"
                  onClick={handleNextUnsolved}
                  className="rpg-btn-green flex-1 py-1.5 font-display text-[10px] sm:text-[11px] cursor-pointer"
                >
                  NEXT PUZZLE ▶
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    sound.playDialogueBlip();
                    setHintLevel((h) => (h === 0 ? 1 : 2));
                  }}
                  className="rpg-btn flex-1 py-1 font-display text-[10px] cursor-pointer"
                >
                  {hintLevel === 0 ? '💡 HINT' : hintLevel === 1 ? '💡 SHOW PIECE' : '💡 SHOWN'}
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  sound.playDialogueBlip();
                  loadPuzzle(activePuzzle);
                }}
                className="rpg-btn px-2.5 py-1 font-display text-[10px] cursor-pointer"
              >
                ↺ RESET
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
