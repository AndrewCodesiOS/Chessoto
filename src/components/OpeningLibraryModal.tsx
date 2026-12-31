import React, { useEffect, useMemo, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import {
  OPENING_BOOKS,
  TOTAL_OPENING_PAGES,
  type OpeningBook,
  type OpeningPage,
} from '../game/openingsData';
import { ChessPieceSvg } from './ChessPieceSvg';
import { ChessotoItemArt } from './ChessotoArt';
import { sound } from '../game/audio';

interface OpeningLibraryModalProps {
  unlockedPageIds: string[];
  masteredPageIds: string[];
  initialBookId?: string | null;
  initialPageId?: string | null;
  onMasterPage: (pageId: string) => void;
  onClose: () => void;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'] as const;

interface ComputedPosition {
  fen: string;
  from: Square | null;
  to: Square | null;
}

function buildLinePositions(page: OpeningPage): ComputedPosition[] {
  const chess = new Chess();
  const list: ComputedPosition[] = [{ fen: chess.fen(), from: null, to: null }];
  for (const step of page.moves) {
    try {
      const res = chess.move(step.san);
      list.push({
        fen: chess.fen(),
        from: (res?.from as Square) ?? null,
        to: (res?.to as Square) ?? null,
      });
    } catch {
      list.push({ fen: chess.fen(), from: null, to: null });
    }
  }
  return list;
}

export const OpeningLibraryModal: React.FC<OpeningLibraryModalProps> = ({
  unlockedPageIds,
  masteredPageIds,
  initialBookId,
  initialPageId,
  onMasterPage,
  onClose,
}) => {
  const [sideFilter, setSideFilter] = useState<'all' | 'w' | 'b'>('all');
  const [activeBookId, setActiveBookId] = useState<string | null>(initialBookId ?? null);
  const [activePageIndex, setActivePageIndex] = useState<number>(() => {
    if (initialBookId && initialPageId) {
      const b = OPENING_BOOKS.find((x) => x.id === initialBookId);
      const idx = b?.pages.findIndex((p) => p.id === initialPageId) ?? 0;
      return idx >= 0 ? idx : 0;
    }
    return 0;
  });

  // Reader / Drill state
  const [mode, setMode] = useState<'study' | 'drill'>('study');
  const [plyIndex, setPlyIndex] = useState<number>(0);
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [drillMistakes, setDrillMistakes] = useState(0);
  const [drillFeedback, setDrillFeedback] = useState<{
    tone: 'neutral' | 'good' | 'wrong' | 'complete';
    text: string;
  }>({ tone: 'neutral', text: '' });

  const activeBook = useMemo(
    () => OPENING_BOOKS.find((b) => b.id === activeBookId) ?? null,
    [activeBookId]
  );
  const activePage = activeBook ? activeBook.pages[activePageIndex] : null;
  const isPageUnlocked = activePage ? unlockedPageIds.includes(activePage.id) : false;
  const isPageMastered = activePage ? masteredPageIds.includes(activePage.id) : false;

  const positions = useMemo(
    () => (activePage ? buildLinePositions(activePage) : []),
    [activePage]
  );

  // Reset ply/drill when changing book or page
  useEffect(() => {
    setMode('study');
    setPlyIndex(0);
    setSelectedSquare(null);
    setShowHint(false);
    setDrillMistakes(0);
    setDrillFeedback({ tone: 'neutral', text: '' });
  }, [activeBookId, activePageIndex]);

  // Keyboard ArrowLeft / ArrowRight stepping in Study mode
  useEffect(() => {
    if (!activeBook || !activePage || !isPageUnlocked || mode !== 'study') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setPlyIndex((p) => {
          if (p < activePage.moves.length) {
            sound.playChessMove();
            return p + 1;
          }
          return p;
        });
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setPlyIndex((p) => {
          if (p > 0) {
            sound.playChessMove();
            return p - 1;
          }
          return p;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeBook, activePage, isPageUnlocked, mode]);

  const currentPos = positions[plyIndex] ?? positions[0] ?? { fen: new Chess().fen(), from: null, to: null };
  const boardChess = useMemo(() => new Chess(currentPos.fen), [currentPos.fen]);

  // Expected next move in Drill Mode
  const expectedMoveMeta = useMemo(() => {
    if (!activePage || plyIndex >= activePage.moves.length) return null;
    const expectedStep = activePage.moves[plyIndex];
    const tmp = new Chess(currentPos.fen);
    try {
      const m = tmp.move(expectedStep.san);
      if (!m) return null;
      return {
        san: expectedStep.san,
        note: expectedStep.note,
        from: m.from as Square,
        to: m.to as Square,
        color: m.color,
      };
    } catch {
      return null;
    }
  }, [activePage, plyIndex, currentPos.fen]);

  // In Drill Mode, auto-play the opponent's moves after a crisp beat
  useEffect(() => {
    if (mode !== 'drill' || !activeBook || !activePage || !isPageUnlocked) return;
    if (plyIndex >= activePage.moves.length) return;
    if (!expectedMoveMeta) return;

    if (expectedMoveMeta.color !== activeBook.side) {
      const timer = window.setTimeout(() => {
        sound.playChessMove();
        const nextPly = plyIndex + 1;
        setPlyIndex(nextPly);
        setSelectedSquare(null);
        setShowHint(false);
        if (nextPly >= activePage.moves.length) {
          sound.playVictory();
          onMasterPage(activePage.id);
          setDrillFeedback({
            tone: 'complete',
            text:
              drillMistakes === 0
                ? `FLAWLESS DRILL! 0 mistakes — you played every ${activeBook.shortName} move cleanly!`
                : `PAGE MASTERED! You completed the ${activeBook.shortName} line (${drillMistakes} slip${drillMistakes === 1 ? '' : 's'}).`,
          });
        } else {
          setDrillFeedback({
            tone: 'neutral',
            text: `Opponent played ${expectedMoveMeta.san}. Now play YOUR next ${
              activeBook.side === 'w' ? 'White' : 'Black'
            } book move!`,
          });
        }
      }, 420);
      return () => window.clearTimeout(timer);
    }
  }, [mode, activeBook, activePage, isPageUnlocked, plyIndex, expectedMoveMeta, onMasterPage, drillMistakes]);

  const legalTargets = useMemo(() => {
    if (mode !== 'drill' || !selectedSquare) return new Set<Square>();
    const moves = boardChess.moves({ square: selectedSquare, verbose: true });
    return new Set<Square>(moves.map((m) => m.to as Square));
  }, [mode, selectedSquare, boardChess]);

  const startDrill = () => {
    if (!activeBook || !activePage || !isPageUnlocked) return;
    sound.playPickup();
    setMode('drill');
    setPlyIndex(0);
    setSelectedSquare(null);
    setShowHint(false);
    setDrillMistakes(0);
    setDrillFeedback({
      tone: 'neutral',
      text:
        activeBook.side === 'w'
          ? `Your turn! Play move 1 for White in ${activeBook.shortName}.`
          : `Watch White's first move, then answer for Black!`,
    });
  };

  const handleSquareClick = (sq: Square) => {
    if (mode !== 'drill' || !activeBook || !activePage || !expectedMoveMeta) return;
    // Wait while opponent auto-move is playing
    if (expectedMoveMeta.color !== activeBook.side) return;
    if (plyIndex >= activePage.moves.length) return;

    const piece = boardChess.get(sq);

    if (selectedSquare && legalTargets.has(sq)) {
      if (selectedSquare === expectedMoveMeta.from && sq === expectedMoveMeta.to) {
        sound.playChessMove();
        const nextPly = plyIndex + 1;
        setPlyIndex(nextPly);
        setSelectedSquare(null);
        setShowHint(false);
        if (nextPly >= activePage.moves.length) {
          sound.playVictory();
          onMasterPage(activePage.id);
          setDrillFeedback({
            tone: 'complete',
            text:
              drillMistakes === 0
                ? `FLAWLESS DRILL (0 mistakes)! ${expectedMoveMeta.san} — ${expectedMoveMeta.note}`
                : `PAGE MASTERED! ${expectedMoveMeta.san} — ${expectedMoveMeta.note}`,
          });
        } else {
          setDrillFeedback({
            tone: 'good',
            text: `Correct! ${expectedMoveMeta.san} — ${expectedMoveMeta.note}`,
          });
        }
      } else {
        sound.playBlunderWarning();
        setSelectedSquare(null);
        setDrillMistakes((m) => m + 1);
        setDrillFeedback({
          tone: 'wrong',
          text: `Not the book move here! Re-read the goal or tap HINT to see the ${activeBook.shortName} move.`,
        });
      }
      return;
    }

    if (piece && piece.color === activeBook.side) {
      setSelectedSquare(sq === selectedSquare ? null : sq);
    } else {
      setSelectedSquare(null);
    }
  };

  const filteredBooks = useMemo(
    () =>
      OPENING_BOOKS.filter((b) => (sideFilter === 'all' ? true : b.side === sideFilter)),
    [sideFilter]
  );

  const displayRanks = activeBook?.side === 'b' ? [...RANKS].reverse() : RANKS;
  const displayFiles = activeBook?.side === 'b' ? [...FILES].reverse() : FILES;

  const activeMoveInfo =
    plyIndex > 0 && activePage ? activePage.moves[plyIndex - 1] : null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-1.5 sm:p-2.5 overflow-hidden">
      <div className="w-full max-w-5xl rpg-win95-panel overflow-hidden flex flex-col max-h-[97dvh]">
        {/* Header Bar */}
        <div className="flex items-center justify-between gap-2 px-2.5 sm:px-3.5 py-1 sm:py-1.5 bg-[#2a4d7d] text-[#f8f9fc] border-b-2 border-[#1e2736] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-display text-[11px] sm:text-sm tracking-wide truncate">
              OPENING LIBRARY
            </span>
            <span className="font-mono-nums text-xs sm:text-base text-[#fde68a] shrink-0">
              {unlockedPageIds.length}/{TOTAL_OPENING_PAGES}
              <span className="hidden sm:inline">
                {' '}
                · MASTERED {masteredPageIds.length}/{TOTAL_OPENING_PAGES}
              </span>
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {activeBook && (
              <button
                type="button"
                onClick={() => {
                  sound.playDialogueBlip();
                  setActiveBookId(null);
                }}
                className="rpg-btn px-2 sm:px-3 py-0.5 font-display text-[10px] sm:text-[11px] cursor-pointer"
              >
                ◀ SHELF
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rpg-btn px-2 sm:px-3 py-0.5 font-display text-[10px] sm:text-[11px] cursor-pointer"
            >
              CLOSE
            </button>
          </div>
        </div>

        {/* VIEW 1: OPENING BOOKS SHELF CATALOGUE */}
        {!activeBook && (
          <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4">
            {/* Opening Page Discovery Banner */}
            <div className="rpg-parchment p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 shrink-0 border-2 border-[#2b3548] bg-[#f8f3e3] p-1 flex items-center justify-center">
                  <ChessotoItemArt itemId="opening_page" className="w-full h-full" />
                </div>
                <div className="min-w-0">
                  <div className="font-display text-xs text-[#24160b]">
                    OPENING PAGES FOUND · {unlockedPageIds.length} / {TOTAL_OPENING_PAGES}
                  </div>
                  <p className="text-xs text-[#4f3920] mt-0.5 leading-snug">
                    Pages marked <strong>?</strong> are waiting to be discovered! Find scattered
                    Opening Pages across Chessoto&apos;s towns, trails, and buildings, or defeat
                    challengers to learn their lines.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {(
                  [
                    { id: 'all', label: 'ALL (8)' },
                    { id: 'w', label: 'WHITE (4)' },
                    { id: 'b', label: 'BLACK (4)' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setSideFilter(f.id)}
                    className={`px-2.5 py-1 font-display text-[10px] cursor-pointer ${
                      sideFilter === f.id ? 'rpg-btn-primary' : 'rpg-btn'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 8 Hardcover Opening Books Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredBooks.map((book) => {
                const unlockedCount = book.pages.filter((p) =>
                  unlockedPageIds.includes(p.id)
                ).length;
                const masteredCount = book.pages.filter((p) =>
                  masteredPageIds.includes(p.id)
                ).length;

                return (
                  <div
                    key={book.id}
                    className="bg-[#f7f2e4] border-2 border-[#2b2218] shadow-[3px_3px_0_rgba(24,20,16,0.3)] flex overflow-hidden"
                  >
                    {/* Illustrated Hardcover Book Spine */}
                    <div
                      className="w-16 sm:w-20 shrink-0 flex flex-col items-center justify-between py-3 px-1.5 border-r-2 border-[#1b1612] relative"
                      style={{
                        backgroundColor: book.coverColor,
                        boxShadow: `inset 7px 0 0 ${book.spineColor}`,
                      }}
                    >
                      <span
                        className="font-mono-nums text-xs font-bold px-1.5 py-0.5 border border-black/40"
                        style={{
                          backgroundColor: book.accentColor,
                          color: '#1b1612',
                        }}
                      >
                        {book.eco}
                      </span>

                      <div className="w-11 h-11 bg-[#f8f3e3]/90 border-2 border-[#1b1612] p-1 flex items-center justify-center">
                        <ChessPieceSvg
                          type={book.side === 'w' ? 'n' : 'b'}
                          color={book.side}
                          className="w-full h-full"
                        />
                      </div>

                      <span className="font-display text-[9px] text-white/95 tracking-wider text-center leading-tight">
                        {book.side === 'w' ? 'WHITE' : 'BLACK'}
                      </span>
                    </div>

                    {/* Book Details & Page Pips */}
                    <div className="flex-1 p-3 flex flex-col justify-between gap-2 min-w-0">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-display text-xs sm:text-sm text-[#1f1912] leading-snug">
                            {book.name.toUpperCase()}
                          </h3>
                          <span className="font-mono-nums text-xs font-bold text-[#5e4728] shrink-0">
                            {book.difficultyLabel.toUpperCase()}
                          </span>
                        </div>
                        <p className="text-xs text-[#4f3e29] mt-1 leading-snug">{book.tagline}</p>
                      </div>

                      {/* 3 Page Progress Indicators */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] font-display text-[#5e4728]">
                          <span>
                            FOUND: {unlockedCount}/{book.pages.length}
                          </span>
                          <span>
                            MASTERED: {masteredCount}/{book.pages.length} ★
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          {book.pages.map((p) => {
                            const unlocked = unlockedPageIds.includes(p.id);
                            const mastered = masteredPageIds.includes(p.id);
                            return (
                              <div
                                key={p.id}
                                className={`px-1.5 py-1 border text-center font-display text-[9px] truncate ${
                                  mastered
                                    ? 'bg-[#fae08c] border-[#854d0e] text-[#422006]'
                                    : unlocked
                                      ? 'bg-[#dce9f7] border-[#2a4d7d] text-[#1c2e4a]'
                                      : 'bg-[#ebe4d2] border-[#b8a782] text-[#7a6b4e]'
                                }`}
                                title={unlocked ? p.title : 'Undiscovered Page'}
                              >
                                {mastered
                                  ? `★ P${p.pageNumber}`
                                  : unlocked
                                    ? `P${p.pageNumber} FOUND`
                                    : '?'}
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            sound.playDialogueBlip();
                            const firstUnlockedIdx = book.pages.findIndex((p) =>
                              unlockedPageIds.includes(p.id)
                            );
                            setActiveBookId(book.id);
                            setActivePageIndex(firstUnlockedIdx >= 0 ? firstUnlockedIdx : 0);
                          }}
                          className={`px-3 py-1.5 font-display text-[10px] cursor-pointer ${
                            unlockedCount > 0 ? 'rpg-btn-primary' : 'rpg-btn'
                          }`}
                        >
                          {unlockedCount > 0 ? '▶ OPEN BOOK' : 'VIEW BOOK'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* VIEW 2: OPEN BOOK READER + INTERACTIVE BOARD & DRILL */}
        {activeBook && activePage && (
          <div className="p-2 sm:p-4 overflow-y-auto flex-1 space-y-2 sm:space-y-3">
            {/* Book Banner & 3-Page Selector */}
            <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 bg-[#efe6cf] border-2 border-[#785932] px-2.5 py-1.5 sm:px-3.5 sm:py-2">
              <div className="min-w-0">
                <div className="font-display text-[11px] sm:text-sm text-[#24160b] truncate">
                  {activeBook.name.toUpperCase()} ({activeBook.eco}) ·{' '}
                  {activeBook.side === 'w' ? 'WHITE' : 'BLACK'}
                </div>
                <p className="hidden sm:block text-xs text-[#543c22] mt-0.5">
                  {activeBook.overview}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
                {activeBook.pages.map((p, idx) => {
                  const unlocked = unlockedPageIds.includes(p.id);
                  const mastered = masteredPageIds.includes(p.id);
                  const isCurrent = idx === activePageIndex;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        sound.playDialogueBlip();
                        setActivePageIndex(idx);
                      }}
                      className={`px-2 py-1 sm:px-2.5 sm:py-1.5 font-display text-[9px] sm:text-[10px] cursor-pointer ${
                        isCurrent ? 'rpg-btn-primary' : 'rpg-btn'
                      }`}
                    >
                      {mastered
                        ? `★ P${p.pageNumber}`
                        : unlocked
                          ? `P${p.pageNumber}`
                          : `P${p.pageNumber} (?)`}
                    </button>
                  );
                })}
              </div>
            </div>

            {!isPageUnlocked ? (
              /* Undiscovered Page ("?") Mystery Screen */
              <div className="rpg-parchment p-5 sm:p-8 text-center space-y-3">
                <div className="w-14 h-14 sm:w-16 sm:h-16 mx-auto border-2 border-[#785932] bg-[#f8f3e3] flex items-center justify-center shadow-[3px_3px_0_rgba(43,32,22,0.2)]">
                  <span className="font-display text-2xl sm:text-3xl text-[#8b6428]">?</span>
                </div>
                <div className="font-display text-xs sm:text-sm text-[#24160b] tracking-wider">
                  PAGE {activePage.pageNumber}: ? ? ?
                </div>
                <p className="text-xs sm:text-sm text-[#4f3920] max-w-lg mx-auto leading-relaxed">
                  You haven&apos;t discovered this page of <strong>{activeBook.name}</strong> yet!
                  Search Chessoto&apos;s gardens, seaside pier, trails, and study halls for
                  scattered Opening Pages—or defeat challengers to learn their favorite lines.
                </p>
              </div>
            ) : (
              /* Unlocked Interactive Book Spread: Board Left + Coaching Right */
              <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,min(350px,62dvh))_1fr] gap-2.5 sm:gap-3.5 items-start">
                {/* Left Column: Pixel Chessboard inside Aligned Wooden Frame */}
                <div className="space-y-1.5 sm:space-y-2">
                  <div className="rpg-wood-panel p-1.5 sm:p-2 w-full max-w-[min(88vw,42dvh)] lg:max-w-[min(350px,62dvh)] mx-auto">
                    <div className="relative w-full aspect-square border-2 border-[#1c1109] overflow-hidden box-border">
                      <div className="grid grid-cols-8 grid-rows-8 w-full h-full">
                        {displayRanks.map((rank) =>
                          displayFiles.map((file) => {
                            const sq = `${file}${rank}` as Square;
                            const fileIdx = FILES.indexOf(file);
                            const rankIdx = RANKS.indexOf(rank);
                            const isLight = (fileIdx + rankIdx) % 2 === 0;
                            const piece = boardChess.get(sq);
                            const isLastFrom = currentPos.from === sq;
                            const isLastTo = currentPos.to === sq;
                            const isSelected = mode === 'drill' && selectedSquare === sq;
                            const isLegalTarget = mode === 'drill' && legalTargets.has(sq);
                            const isHintSquare =
                              mode === 'drill' &&
                              showHint &&
                              expectedMoveMeta &&
                              (expectedMoveMeta.from === sq || expectedMoveMeta.to === sq);

                            let bg = isLight ? '#eadbc0' : '#8b6343';
                            if (isLastFrom || isLastTo) {
                              bg = isLight ? '#e8d779' : '#bfa843';
                            }
                            if (isHintSquare) {
                              bg = '#4ade80';
                            }
                            if (isSelected) {
                              bg = '#f6c453';
                            }

                            return (
                              <button
                                key={sq}
                                type="button"
                                onClick={() => handleSquareClick(sq)}
                                style={{ backgroundColor: bg }}
                                className={`relative min-w-0 min-h-0 w-full h-full p-0 m-0 border-0 block overflow-hidden select-none ${
                                  mode === 'drill' ? 'cursor-pointer' : 'cursor-default'
                                }`}
                                aria-label={`Square ${sq}`}
                              >
                                {file === displayFiles[0] && (
                                  <span
                                    className="pointer-events-none absolute top-0.5 left-0.5 text-[9px] font-bold leading-none"
                                    style={{ color: isLight ? '#6b4a2f' : '#f2e4cb' }}
                                  >
                                    {rank}
                                  </span>
                                )}
                                {rank === displayRanks[displayRanks.length - 1] && (
                                  <span
                                    className="pointer-events-none absolute bottom-0.5 right-0.5 text-[9px] font-bold leading-none"
                                    style={{ color: isLight ? '#6b4a2f' : '#f2e4cb' }}
                                  >
                                    {file}
                                  </span>
                                )}

                                {piece && (
                                  <span className="pointer-events-none absolute inset-[7%] flex items-center justify-center">
                                    <ChessPieceSvg
                                      type={piece.type}
                                      color={piece.color}
                                      className="w-full h-full block"
                                    />
                                  </span>
                                )}

                                {isLegalTarget && !piece && (
                                  <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                                    <span className="w-3 h-3 rounded-full bg-black/30" />
                                  </span>
                                )}
                                {isLegalTarget && piece && (
                                  <span className="pointer-events-none absolute inset-0.5 border-[3px] border-[#1f2937]/75" />
                                )}
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Board Controls */}
                  {mode === 'study' ? (
                    <div className="flex items-center justify-between gap-2 max-w-[390px] mx-auto">
                      <button
                        type="button"
                        disabled={plyIndex === 0}
                        onClick={() => {
                          sound.playChessMove();
                          setPlyIndex(0);
                        }}
                        className="rpg-btn px-2.5 py-1.5 font-display text-[10px] cursor-pointer"
                      >
                        ⏮ START
                      </button>
                      <button
                        type="button"
                        disabled={plyIndex === 0}
                        onClick={() => {
                          sound.playChessMove();
                          setPlyIndex((p) => Math.max(0, p - 1));
                        }}
                        className="rpg-btn px-3 py-1.5 font-display text-[10px] cursor-pointer"
                      >
                        ◀ PREV
                      </button>
                      <span className="font-mono-nums text-base font-bold text-[#202838]">
                        {plyIndex}/{activePage.moves.length}
                      </span>
                      <button
                        type="button"
                        disabled={plyIndex >= activePage.moves.length}
                        onClick={() => {
                          sound.playChessMove();
                          setPlyIndex((p) => Math.min(activePage.moves.length, p + 1));
                        }}
                        className="rpg-btn-primary px-3 py-1.5 font-display text-[10px] cursor-pointer"
                      >
                        NEXT ▶
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2 max-w-[390px] mx-auto">
                      <button
                        type="button"
                        onClick={startDrill}
                        className="rpg-btn px-3 py-1.5 font-display text-[10px] cursor-pointer"
                      >
                        ↺ RESTART
                      </button>
                      <span className="font-mono-nums text-base font-bold text-[#14532d]">
                        DRILL {plyIndex}/{activePage.moves.length}
                      </span>
                      <button
                        type="button"
                        disabled={plyIndex >= activePage.moves.length}
                        onClick={() => {
                          sound.playDialogueBlip();
                          setShowHint(true);
                        }}
                        className="rpg-btn-green px-3 py-1.5 font-display text-[10px] cursor-pointer"
                      >
                        💡 HINT
                      </button>
                    </div>
                  )}
                </div>

                {/* Right Column: Book Page Text, Coaching Notes, Move List & Drill Toggle */}
                <div className="rpg-parchment p-2.5 sm:p-4 space-y-2.5 sm:space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b-2 border-[#c9a66b] pb-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-display text-xs sm:text-sm text-[#24160b]">
                          PAGE {activePage.pageNumber}: {activePage.title.toUpperCase()}
                        </span>
                        {isPageMastered && (
                          <span className="bg-[#fae08c] border border-[#854d0e] text-[#422006] px-1.5 py-0.5 font-display text-[9px]">
                            ★ MASTERED
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#694d2c] mt-0.5">{activePage.subtitle}</div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          sound.playDialogueBlip();
                          setMode('study');
                          setSelectedSquare(null);
                          setShowHint(false);
                        }}
                        className={`px-2.5 py-1 font-display text-[10px] cursor-pointer ${
                          mode === 'study' ? 'rpg-btn-primary' : 'rpg-btn'
                        }`}
                      >
                        STUDY
                      </button>
                      <button
                        type="button"
                        onClick={startDrill}
                        className={`px-2.5 py-1 font-display text-[10px] cursor-pointer ${
                          mode === 'drill' ? 'rpg-btn-green' : 'rpg-btn'
                        }`}
                      >
                        ▶ DRILL LINE
                      </button>
                    </div>
                  </div>

                  {/* Mode-specific Coaching / Drill Feedback Box */}
                  {mode === 'drill' ? (
                    <div
                      className={`p-3 border-2 text-sm leading-snug ${
                        drillFeedback.tone === 'complete'
                          ? 'bg-[#dcfce7] border-[#15803d] text-[#14532d]'
                          : drillFeedback.tone === 'good'
                            ? 'bg-[#e0f2fe] border-[#0369a1] text-[#0c4a6e]'
                            : drillFeedback.tone === 'wrong'
                              ? 'bg-[#fee2e2] border-[#b91c1c] text-[#7f1d1d]'
                              : 'bg-[#fffdf5] border-[#8b6b3e] text-[#24160b]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-display text-[10px]">
                          {drillFeedback.tone === 'complete'
                            ? '★ OPENING DRILL COMPLETE'
                            : `INTERACTIVE DRILL · PLAYING ${
                                activeBook.side === 'w' ? 'WHITE' : 'BLACK'
                              }`}
                        </span>
                        <span className="font-mono-nums text-xs opacity-80">
                          {drillMistakes === 0
                            ? 'CLEAN RUN'
                            : `${drillMistakes} SLIP${drillMistakes === 1 ? '' : 'S'}`}
                        </span>
                      </div>
                      <p>{drillFeedback.text}</p>
                      {drillFeedback.tone === 'complete' && (
                        <div className="mt-2.5 flex flex-wrap items-center gap-2">
                          {activePageIndex + 1 < activeBook.pages.length &&
                            unlockedPageIds.includes(activeBook.pages[activePageIndex + 1].id) && (
                              <button
                                type="button"
                                onClick={() => {
                                  sound.playPickup();
                                  setActivePageIndex(activePageIndex + 1);
                                }}
                                className="rpg-btn-green px-3 py-1 font-display text-[10px] cursor-pointer"
                              >
                                ▶ NEXT PAGE (P{activePageIndex + 2})
                              </button>
                            )}
                          <button
                            type="button"
                            onClick={startDrill}
                            className="rpg-btn px-3 py-1 font-display text-[10px] cursor-pointer"
                          >
                            ↺ DRILL AGAIN
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="bg-[#fffdf5] border-2 border-[#8b6b3e] p-3 space-y-1">
                      <div className="font-display text-[10px] text-[#7c5321]">
                        {activeMoveInfo
                          ? `MOVE ${Math.ceil(plyIndex / 2)}${plyIndex % 2 === 1 ? '.' : '...'} ${
                              activeMoveInfo.san
                            }`
                          : 'OPENING OVERVIEW'}
                      </div>
                      <p className="text-sm text-[#1f1912] leading-snug">
                        {activeMoveInfo ? activeMoveInfo.note : activePage.summary}
                      </p>
                    </div>
                  )}

                  {/* Clickable Move Notation Strip */}
                  <div className="space-y-1">
                    <div className="font-display text-[10px] text-[#5e4728]">
                      {mode === 'drill'
                        ? 'PLAYED SO FAR (SOLVE THE REST ON THE BOARD!)'
                        : 'MOVE SEQUENCE (CLICK ANY MOVE TO JUMP)'}
                    </div>
                    <div className="rpg-win95-inset p-2 flex flex-wrap gap-1 max-h-28 overflow-y-auto">
                      {activePage.moves.map((step, idx) => {
                        const movePly = idx + 1;
                        const isHiddenInDrill = mode === 'drill' && movePly > plyIndex;
                        const moveNum = Math.floor(idx / 2) + 1;
                        const prefix = idx % 2 === 0 ? `${moveNum}.` : '';
                        const isActive = movePly === plyIndex;

                        if (isHiddenInDrill) {
                          return (
                            <span
                              key={`${step.san}-${idx}`}
                              className="px-1.5 py-0.5 text-xs font-mono-nums bg-[#d8d3c5] text-[#7a705a]"
                            >
                              {prefix}??
                            </span>
                          );
                        }

                        return (
                          <button
                            key={`${step.san}-${idx}`}
                            type="button"
                            disabled={mode === 'drill'}
                            onClick={() => {
                              sound.playChessMove();
                              setPlyIndex(movePly);
                            }}
                            className={`px-1.5 py-0.5 text-xs font-mono-nums border ${
                              isActive
                                ? 'bg-[#2a4d7d] text-white border-[#182336] font-bold'
                                : 'bg-white text-[#1f1912] border-[#b5c1d4] hover:bg-[#dce9f7]'
                            } ${mode === 'study' ? 'cursor-pointer' : 'cursor-default'}`}
                          >
                            {prefix}
                            {step.san}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Key Takeaways Box */}
                  <div className="bg-[#f4ebd3] border-2 border-[#b59763] p-3 space-y-1.5">
                    <div className="font-display text-[10px] text-[#5e4219]">
                      GOLDEN IDEAS TO REMEMBER IN REAL GAMES
                    </div>
                    <ul className="space-y-1 text-xs text-[#2b2013] leading-snug">
                      {activePage.keyTakeaways.map((tip, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <span className="text-[#9e4c0e] font-bold">▸</span>
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
