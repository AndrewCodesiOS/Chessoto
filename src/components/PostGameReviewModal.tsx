import React, { useEffect, useMemo, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import type { AnalyzedMove, CompletedGameRecord, MoveClassification } from '../game/types';
import { analyzeCompletedGame } from '../game/chessEngine';
import { ChessPieceSvg } from './ChessPieceSvg';

interface PostGameReviewModalProps {
  recentGames: CompletedGameRecord[];
  playerMoney: number;
  reviewCost: number;
  onPayForReview: (gameId: string) => void;
  onClose: () => void;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

const CLASS_STYLES: Record<MoveClassification, { label: string; colorClass: string }> = {
  best: { label: 'BEST', colorClass: 'text-[#1c6b2d]' },
  good: { label: 'GOOD', colorClass: 'text-[#1c4b82]' },
  inaccuracy: { label: 'INACCURACY', colorClass: 'text-[#96610c]' },
  mistake: { label: 'MISTAKE', colorClass: 'text-[#b54708]' },
  blunder: { label: 'BLUNDER', colorClass: 'text-[#a81c1c]' },
};

export const PostGameReviewModal: React.FC<PostGameReviewModalProps> = ({
  recentGames,
  playerMoney,
  reviewCost,
  onPayForReview,
  onClose,
}) => {
  const [selectedGame, setSelectedGame] = useState<CompletedGameRecord | null>(null);
  const [analysis, setAnalysis] = useState<AnalyzedMove[]>([]);
  const [analyzing, setAnalyzing] = useState(false);
  const [plyIdx, setPlyIdx] = useState(0);

  const startReview = (game: CompletedGameRecord) => {
    if (!game.reviewed && playerMoney < reviewCost) return;
    if (!game.reviewed) onPayForReview(game.id);
    setSelectedGame(game);
    setAnalyzing(true);
    setPlyIdx(0);
  };

  useEffect(() => {
    if (!selectedGame || !analyzing) return;
    const timer = window.setTimeout(() => {
      const result = analyzeCompletedGame(
        selectedGame.movesSan,
        selectedGame.fens,
        selectedGame.playerColor
      );
      setAnalysis(result);
      setAnalyzing(false);
    }, 80);
    return () => window.clearTimeout(timer);
  }, [selectedGame, analyzing]);

  const currentMove: AnalyzedMove | null = analysis[plyIdx] ?? null;

  const displayChess = useMemo(() => {
    if (!selectedGame) return new Chess();
    if (!currentMove) return new Chess(selectedGame.fens[0]);
    return new Chess(currentMove.fenAfter);
  }, [selectedGame, currentMove]);

  const summaryCounts = useMemo(() => {
    const counts = { best: 0, good: 0, inaccuracy: 0, mistake: 0, blunder: 0 };
    if (!selectedGame) return counts;
    for (const m of analysis) {
      if (m.color === selectedGame.playerColor) counts[m.classification]++;
    }
    return counts;
  }, [analysis, selectedGame]);

  const playerColor = selectedGame?.playerColor ?? 'w';
  const displayRanks = playerColor === 'w' ? RANKS : [...RANKS].reverse();
  const displayFiles = playerColor === 'w' ? FILES : [...FILES].reverse();

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-1.5 sm:p-2.5 overflow-hidden">
      <div className="w-full max-w-[880px] max-h-[97dvh] rpg-win95-panel overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-3 py-1.5 bg-[#1e3c6b] text-[#f8f3e3] border-b-2 border-[#1e1b16] shrink-0">
          <div className="font-display text-[11px] sm:text-xs truncate">
            COACH ARTHUR&apos;S GAME REVIEW · UNLIMITED (${reviewCost}/NEW GAME)
          </div>
          <button
            onClick={onClose}
            className="rpg-btn px-2 py-0.5 font-display text-[10px] cursor-pointer"
          >
            X
          </button>
        </div>

        {!selectedGame ? (
          <div className="p-4 sm:p-5 space-y-4">
            <p className="text-sm text-[#2b1a0e]">
              Pick any finished game below. Post-Game Reviews never change your Rating and have no daily limit.
            </p>

            {recentGames.length === 0 ? (
              <div className="rpg-win95-inset p-6 text-center text-sm text-[#5e4e38]">
                No completed games recorded yet. Play a chess match first, then return to Coach Arthur!
              </div>
            ) : (
              <div className="rpg-win95-inset p-2 max-h-96 overflow-y-auto space-y-2">
                {recentGames.map((g) => {
                  const canAfford = g.reviewed || playerMoney >= reviewCost;
                  return (
                    <div
                      key={g.id}
                      className="flex flex-wrap items-center justify-between gap-3 p-3 bg-[#f7f0dc] border-2 border-[#b09f7e]"
                    >
                      <div>
                        <div className="font-display text-xs text-[#24160b]">
                          VS. {g.opponentName.toUpperCase()} (RTG {g.opponentRating})
                        </div>
                        <div className="font-mono-nums text-base text-[#5a452d]">
                          RESULT: {g.result.toUpperCase()} · {g.movesSan.length} PLIES ·{' '}
                          {g.playerColor === 'w' ? 'WHITE' : 'BLACK'}
                        </div>
                      </div>

                      <button
                        disabled={!canAfford}
                        onClick={() => startReview(g)}
                        className="rpg-btn-primary px-3.5 py-1.5 font-display text-[11px] cursor-pointer whitespace-nowrap"
                      >
                        {g.reviewed ? '▶ OPEN REVIEW' : `▶ ANALYZE ($${reviewCost})`}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="p-1.5 sm:p-3 bg-[#234532] flex-1 min-h-0 flex flex-col md:grid md:grid-cols-[minmax(0,1fr)_300px] gap-2 sm:gap-3 items-center overflow-hidden">
            <div className="flex flex-col items-center gap-1.5 sm:gap-2 w-full shrink-0">
              <div className="w-full max-w-[min(88vw,43dvh)] md:max-w-[min(410px,64dvh)] rpg-wood-panel p-1 sm:p-2 box-border">
                <div className="relative w-full aspect-square border-2 border-[#1c1109] bg-[#1c1109] overflow-hidden box-border">
                  <div className="grid grid-cols-8 grid-rows-8 w-full h-full">
                    {displayRanks.map((rank, rIdx) =>
                      displayFiles.map((file, fIdx) => {
                        const sq = `${file}${rank}` as Square;
                        const isLight = (rIdx + fIdx) % 2 === 0;
                        const piece = displayChess.get(sq);
                        const isBestSuggestion =
                          currentMove &&
                          currentMove.classification !== 'best' &&
                          (currentMove.bestMoveFrom === sq || currentMove.bestMoveTo === sq);

                        let bgClass = isLight ? 'bg-[#efe2c4]' : 'bg-[#4f7a53]';
                        if (isBestSuggestion) bgClass = isLight ? 'bg-[#9fd1f5]' : 'bg-[#3579b0]';

                        return (
                          <div
                            key={sq}
                            className={`relative min-w-0 min-h-0 w-full h-full overflow-hidden ${bgClass}`}
                          >
                            {piece && (
                              <div className="absolute inset-[7%] pointer-events-none flex items-center justify-center">
                                <ChessPieceSvg type={piece.type} color={piece.color} />
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
                <button
                  onClick={() => setPlyIdx((p) => Math.max(0, p - 1))}
                  disabled={plyIdx === 0 || analyzing}
                  className="rpg-btn px-2.5 py-1 sm:px-3 sm:py-1.5 font-display text-[10px] sm:text-xs cursor-pointer"
                >
                  ◀ PREV
                </button>
                <span className="rpg-wood-panel px-2.5 py-0.5 sm:px-3 sm:py-1 font-mono-nums text-sm sm:text-lg leading-none">
                  {analysis.length > 0 ? plyIdx + 1 : 0} / {analysis.length}
                </span>
                <button
                  onClick={() => setPlyIdx((p) => Math.min(analysis.length - 1, p + 1))}
                  disabled={plyIdx >= analysis.length - 1 || analyzing}
                  className="rpg-btn px-2.5 py-1 sm:px-3 sm:py-1.5 font-display text-[10px] sm:text-xs cursor-pointer"
                >
                  NEXT ▶
                </button>
                <button
                  onClick={() => setSelectedGame(null)}
                  className="rpg-btn px-2.5 py-1 sm:px-3 sm:py-1.5 font-display text-[10px] sm:text-xs cursor-pointer"
                >
                  GAMES
                </button>
              </div>
            </div>

            <div className="w-full flex-1 min-h-0 overflow-y-auto space-y-2 sm:space-y-3">
              {analyzing ? (
                <div className="rpg-parchment p-4 text-center font-display text-xs">
                  ANALYZING GAME LOCALLY...
                </div>
              ) : (
                <>
                  {currentMove && (
                    <div className="rpg-parchment p-2.5 sm:p-3.5 space-y-1.5">
                      <div className="flex items-center justify-between border-b-2 border-[#c9a66b] pb-1">
                        <span className="font-mono-nums text-base sm:text-xl font-bold text-[#24160b]">
                          {currentMove.moveNumber}.{currentMove.color === 'b' ? '..' : ''} {currentMove.san}
                        </span>
                        <span className={`font-display text-[10px] sm:text-xs font-bold ${CLASS_STYLES[currentMove.classification].colorClass}`}>
                          {CLASS_STYLES[currentMove.classification].label}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-[#2b1a0e] leading-snug">{currentMove.coachNote}</p>
                      {currentMove.classification !== 'best' && (
                        <div className="text-[11px] sm:text-xs font-bold text-[#1c4b82] pt-1 border-t border-[#d4bb8e]">
                          BETTER MOVE (BLUE): {currentMove.bestMoveSan}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="rpg-win95-inset p-2 sm:p-3 space-y-1 font-mono-nums text-sm sm:text-base">
                    <div className="font-display text-[10px] sm:text-[11px] text-[#4c3924] border-b border-[#b0a489] pb-0.5 mb-1">
                      MOVE REPORT
                    </div>
                    <div className="grid grid-cols-2 gap-x-4">
                      <div className="flex justify-between">
                        <span>BEST</span>
                        <span className="font-bold text-[#1c6b2d]">{summaryCounts.best}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>GOOD</span>
                        <span className="font-bold text-[#1c4b82]">{summaryCounts.good}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>INACCURACY</span>
                        <span className="font-bold text-[#96610c]">{summaryCounts.inaccuracy}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>MISTAKE</span>
                        <span className="font-bold text-[#b54708]">{summaryCounts.mistake}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>BLUNDER</span>
                        <span className="font-bold text-[#a81c1c]">{summaryCounts.blunder}</span>
                      </div>
                    </div>
                  </div>

                  <div className="rpg-win95-inset p-2 max-h-32 sm:max-h-40 overflow-y-auto space-y-1">
                    <div className="font-display text-[10px] sm:text-[11px] text-[#4c3924] border-b border-[#b0a489] pb-0.5">
                      CRITICAL MOMENTS
                    </div>
                    {analysis.filter((m) => m.isCritical).length === 0 ? (
                      <div className="text-xs text-[#1c6b2d] py-1">No major blunders found!</div>
                    ) : (
                      analysis.map((m, idx) =>
                        m.isCritical ? (
                          <button
                            key={m.ply}
                            onClick={() => setPlyIdx(idx)}
                            className={`w-full px-2 py-1 text-left font-mono-nums text-sm sm:text-base flex justify-between cursor-pointer ${
                              idx === plyIdx
                                ? 'bg-[#1e3c6b] text-[#fff8e6]'
                                : 'hover:bg-[#dfd5bc] text-[#24160b]'
                            }`}
                          >
                            <span>
                              {m.moveNumber}.{m.color === 'b' ? '..' : ''} {m.san}
                            </span>
                            <span>BEST: {m.bestMoveSan}</span>
                          </button>
                        ) : null
                      )
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
