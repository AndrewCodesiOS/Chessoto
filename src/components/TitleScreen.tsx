import React, { useEffect, useRef, useState } from 'react';
import type { DifficultyBandId, Gender, SaveState } from '../game/types';
import { DIFFICULTY_BANDS, GAME_TITLE } from '../game/rating';
import { ChessotoItemArt, ChessotoPlayerPortrait, ProfessorRookPortrait } from './ChessotoArt';
import { PWAInstallButton } from './PWAInstallButton';
import { sound } from '../game/audio';

interface TitleScreenProps {
  existingSave: SaveState | null;
  onContinue: () => void;
  onStartNewGame: (config: {
    playerName: string;
    gender: Gender;
    difficulty: DifficultyBandId;
    workingTitle: string;
  }) => void;
}

type IntroStage =
  | 'welcome'
  | 'catalogue'
  | 'catalogue_invite'
  | 'gender'
  | 'name'
  | 'difficulty'
  | 'outro';

const INTRO_STAGES: IntroStage[] = [
  'welcome',
  'catalogue',
  'catalogue_invite',
  'gender',
  'name',
  'difficulty',
  'outro',
];

const QUICK_NAMES: Record<Gender, string[]> = {
  boy: ['Alex', 'Leo', 'Sam', 'Kai'],
  girl: ['Maya', 'Chloe', 'Alex', 'Zoe'],
};

/**
 * Handmade 90s pixel-art scenic vista of the Chessoto region:
 * drifting clouds, distant Rook Citadel on the peaks, Board Town cottages with chimney smoke,
 * swaying wheat hills, and a winding checkered stone road.
 */
const TitlePanoramaCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Low-res crisp pixel buffer scaled up cleanly for genuine 90s pixel art feel
    const W = 320;
    const H = 180;
    canvas.width = W;
    canvas.height = H;

    let frame = 0;
    let animId = 0;

    const px = (x: number, y: number, w: number, h: number, color: string) => {
      ctx.fillStyle = color;
      ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
    };

    const drawCloud = (x: number, y: number, scale: number) => {
      px(x + 4 * scale, y, 16 * scale, 5 * scale, '#f8f3e3');
      px(x, y + 3 * scale, 24 * scale, 5 * scale, '#f8f3e3');
      px(x + 2 * scale, y + 7 * scale, 20 * scale, 2 * scale, '#dce7ec');
    };

    const drawCottage = (x: number, y: number, roofColor: string, tick: number) => {
      // Chimney & rising pixel smoke puffs
      px(x + 17, y - 5, 4, 8, '#7a5140');
      const puff1 = (tick * 0.15) % 14;
      const puff2 = ((tick * 0.15) + 7) % 14;
      px(x + 18 + Math.sin(tick * 0.05) * 2, y - 8 - puff1, 3, 3, 'rgba(245,242,232,0.75)');
      px(x + 19 - Math.sin(tick * 0.05) * 1.5, y - 9 - puff2, 2, 2, 'rgba(245,242,232,0.55)');

      // Pitched shingle roof
      px(x - 2, y + 4, 28, 4, roofColor);
      px(x, y + 1, 24, 4, roofColor);
      px(x + 3, y - 2, 18, 4, roofColor);
      px(x + 3, y - 2, 18, 1, '#e68c73');

      // Cottage wall
      px(x + 1, y + 8, 22, 13, '#efe1c2');
      px(x + 1, y + 19, 22, 2, '#bda886');
      // Timber trim
      px(x + 1, y + 8, 2, 13, '#6b4528');
      px(x + 21, y + 8, 2, 13, '#6b4528');
      // Door
      px(x + 9, y + 13, 6, 8, '#5a361e');
      px(x + 13, y + 17, 1, 1, '#f5c75c');
      // Cozy windows
      px(x + 4, y + 11, 4, 4, '#543520');
      px(x + 5, y + 12, 2, 2, '#ffe182');
      px(x + 16, y + 11, 4, 4, '#543520');
      px(x + 17, y + 12, 2, 2, '#ffe182');
    };

    const drawPine = (x: number, y: number) => {
      px(x + 4, y + 11, 3, 5, '#5b3920');
      px(x + 1, y + 7, 9, 5, '#225933');
      px(x + 2, y + 4, 7, 4, '#2f7541');
      px(x + 4, y + 1, 3, 4, '#479453');
    };

    const render = () => {
      frame++;
      ctx.imageSmoothingEnabled = false;

      // Banded 90s pixel sky gradient (classic dither-feel horizontal bands)
      px(0, 0, W, 24, '#3d7bb8');
      px(0, 24, W, 22, '#5192cc');
      px(0, 46, W, 22, '#73b1de');
      px(0, 68, W, 20, '#9fcde8');
      px(0, 88, W, 16, '#cde3e6');
      px(0, 104, W, 14, '#f3dfbe');

      // Warm sun disk
      px(262, 18, 18, 18, '#fde68a');
      px(265, 21, 12, 12, '#fff9db');

      // Drifting pixel clouds
      drawCloud(((frame * 0.14) % (W + 60)) - 40, 16, 1);
      drawCloud(((frame * 0.09 + 130) % (W + 60)) - 40, 32, 1.3);
      drawCloud(((frame * 0.12 + 240) % (W + 60)) - 40, 22, 0.9);

      // Distant mountains & Championship Rook Citadel silhouette on the horizon
      for (let i = 0; i < W; i++) {
        const mh =
          Math.sin(i * 0.022) * 14 + Math.cos(i * 0.05) * 6 + 96;
        px(i, mh, 1, H - mh, '#5b7c87');
      }
      // Rook Citadel atop distant central peak
      px(148, 66, 24, 24, '#cbd5db');
      px(146, 62, 6, 5, '#e8eef2');
      px(157, 62, 6, 5, '#e8eef2');
      px(168, 62, 6, 5, '#e8eef2');
      px(153, 72, 4, 5, '#3b525c');
      px(163, 72, 4, 5, '#3b525c');
      // Fluttering pennant flag
      const flagWave = Math.floor(Math.sin(frame * 0.12) * 1.5);
      px(159, 51, 1, 12, '#3b2a1e');
      px(160, 51, 7, 4 + flagWave * 0.3, '#d9483b');

      // Midground rolling meadow hills
      for (let i = 0; i < W; i++) {
        const h1 = Math.sin(i * 0.018 + 1.2) * 10 + 114;
        px(i, h1, 1, H - h1, '#4b8c4a');
      }
      // Golden wheat field patches on the right hill (Pawn Valley)
      for (let i = 205; i < 292; i += 2) {
        const sway = Math.sin(frame * 0.08 + i * 0.2) * 1;
        px(i + sway, 118, 2, 10, i % 4 === 0 ? '#e3b34c' : '#cc9935');
      }

      // Foreground lush green countryside
      for (let i = 0; i < W; i++) {
        const h2 = Math.sin(i * 0.015 + 3.4) * 7 + 132;
        px(i, h2, 1, H - h2, '#5ca350');
        if (i % 7 === 0) {
          px(i, h2 + 4, 2, 2, '#73bd62');
        }
      }

      // Checkered stone road winding from center foreground toward the valley
      for (let row = 0; row < 48; row++) {
        const t = row / 48;
        const y = 132 + row;
        const centerX = 160 + Math.sin(t * 2.5) * 18;
        const roadW = 14 + t * 56;
        const cols = 6;
        const cellW = roadW / cols;
        const bandIdx = Math.floor(row / 6);
        for (let c = 0; c < cols; c++) {
          const isLight = (bandIdx + c) % 2 === 0;
          px(
            centerX - roadW / 2 + c * cellW,
            y,
            cellW + 1,
            1,
            isLight ? '#e8dcc2' : '#7b858d'
          );
        }
      }

      // Board Town cottages & pine trees
      drawPine(18, 120);
      drawPine(32, 124);
      drawCottage(46, 118, '#b84737', frame);
      drawCottage(88, 122, '#3b6d8c', frame + 25);
      drawPine(120, 123);

      drawPine(208, 126);
      drawCottage(228, 122, '#b84737', frame + 40);
      drawPine(264, 125);
      drawPine(282, 120);
      drawPine(296, 128);

      // Tiny animated birds gliding across the sky
      const birdX = (frame * 0.45) % (W + 40) - 20;
      const wing = Math.floor(frame / 10) % 2 === 0 ? 0 : 1;
      px(birdX, 44 + wing, 2, 1, '#263845');
      px(birdX + 2, 45, 2, 1, '#263845');
      px(birdX + 4, 44 + wing, 2, 1, '#263845');

      px(birdX - 14, 51 + (1 - wing), 2, 1, '#263845');
      px(birdX - 12, 52, 2, 1, '#263845');
      px(birdX - 10, 51 + (1 - wing), 2, 1, '#263845');

      animId = window.requestAnimationFrame(render);
    };

    animId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(animId);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pixel-canvas absolute inset-0 w-full h-full object-cover pointer-events-none"
      aria-hidden="true"
    />
  );
};

export const TitleScreen: React.FC<TitleScreenProps> = ({
  existingSave,
  onContinue,
  onStartNewGame,
}) => {
  const [step, setStep] = useState<'title' | 'intro'>('title');
  const [introIdx, setIntroIdx] = useState(0);
  const [playerName, setPlayerName] = useState('Alex');
  const [gender, setGender] = useState<Gender>('boy');
  const [difficulty, setDifficulty] = useState<DifficultyBandId>(1);

  const stage: IntroStage = INTRO_STAGES[introIdx] ?? 'welcome';
  const cleanName = playerName.trim() || 'Alex';
  const selectedBand = DIFFICULTY_BANDS.find((b) => b.id === difficulty) ?? DIFFICULTY_BANDS[0];

  const handleLaunch = () => {
    sound.playVictory();
    onStartNewGame({
      playerName: cleanName,
      gender,
      difficulty,
      workingTitle: GAME_TITLE,
    });
  };

  const handleAdvanceIntro = () => {
    if (stage === 'outro') {
      handleLaunch();
      return;
    }
    sound.playDialogueBlip();
    setIntroIdx((i) => Math.min(INTRO_STAGES.length - 1, i + 1));
  };

  const handleBackIntro = () => {
    sound.playDialogueBlip();
    if (introIdx <= 0) {
      setStep('title');
    } else {
      setIntroIdx((i) => Math.max(0, i - 1));
    }
  };

  // Allow Enter / Space to advance Prof. Rook's dialogue just like a classic handheld RPG
  useEffect(() => {
    if (step !== 'intro' || stage === 'name') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleAdvanceIntro();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [step, stage, introIdx, playerName, gender, difficulty]);

  const dialogueCopy: Record<IntroStage, string> = {
    welcome: `Hello there! Welcome to the world of ${GAME_TITLE}! My name is ROOK—people affectionately call me the Chess Professor!`,
    catalogue: `This region is home to players of every style, from neighborhood club kids to grandmasters. My life's work is to catalogue every great chess game played across ${GAME_TITLE}!`,
    catalogue_invite: `Every bold opening, sharp tactic, and hard-fought endgame belongs in our Grand Chess Archive—and I need young players like you to travel the region and help record them!`,
    gender: `Now, tell me a little about yourself! Are you a boy, or are you a girl?`,
    name: `Right! And what is your name, young challenger?`,
    difficulty: `Wonderful to meet you, ${cleanName}! Before you head out, how much chess experience do you already have?`,
    outro: `${cleanName}! Your very own chess journey across ${GAME_TITLE} is about to unfold! Play great games, earn all 8 Badges, and help fill the Grand Archive—see you at my Study Hall!`,
  };

  if (step === 'intro') {
    const isDialogueOnly =
      stage === 'welcome' || stage === 'catalogue' || stage === 'catalogue_invite';

    return (
      <div className="relative h-dvh w-screen overflow-hidden flex flex-col bg-gradient-to-b from-[#1a3347] via-[#274e5e] to-[#1b2e33] select-none">
        {/* Subtle studio pixel grid & warm top vignette */}
        <div
          className="pointer-events-none fixed inset-0 opacity-15"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.2) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.2) 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        />

        {/* Compact Top Bar: Step Dots + Back to Title */}
        <header className="relative z-10 flex items-center justify-between px-3 py-2 shrink-0">
          <button
            type="button"
            onClick={handleBackIntro}
            className="rpg-btn px-2.5 py-1 font-display text-[10px] sm:text-xs cursor-pointer"
          >
            ◀ {introIdx === 0 ? 'TITLE' : 'BACK'}
          </button>

          <div className="flex items-center gap-1.5" aria-label={`Intro step ${introIdx + 1} of ${INTRO_STAGES.length}`}>
            {INTRO_STAGES.map((s, idx) => (
              <span
                key={s}
                className={`h-2 transition-all border border-[#141d26] ${
                  idx === introIdx
                    ? 'w-4 bg-[#f5c76b]'
                    : idx < introIdx
                      ? 'w-2 bg-[#6ee7b7]'
                      : 'w-2 bg-[#3d5a6c]'
                }`}
              />
            ))}
          </div>

          <span className="font-display text-[9px] sm:text-[10px] text-[#cfe4eb] tracking-wider">
            PROF. ROOK
          </span>
        </header>

        {/* Main Studio Stage (Zero-Scroll, adapts cleanly to 9:16 portrait & landscape) */}
        <main className="relative z-10 flex-1 min-h-0 flex flex-col items-center justify-between px-3 pb-3 pt-1 max-w-xl w-full mx-auto gap-2">
          {/* Upper Spotlight Stage */}
          <div className="flex-1 min-h-0 w-full flex flex-col items-center justify-center">
            {stage === 'welcome' && (
              <div className="relative flex flex-col items-center">
                <div className="w-32 h-32 sm:w-40 sm:h-40 border-4 border-[#1b202b] bg-[#e6efe9] shadow-[0_8px_0_rgba(0,0,0,0.35)] overflow-hidden">
                  <ProfessorRookPortrait className="w-full h-full block" />
                </div>
                <div className="w-40 sm:w-48 h-4 -mt-2 rounded-full bg-black/30 blur-[1px]" />
              </div>
            )}

            {(stage === 'catalogue' || stage === 'catalogue_invite') && (
              <div className="relative flex flex-col items-center">
                <div className="flex items-end justify-center gap-3 sm:gap-5">
                  <div className="w-28 h-28 sm:w-36 sm:h-36 border-4 border-[#1b202b] bg-[#e6efe9] shadow-[0_8px_0_rgba(0,0,0,0.35)] overflow-hidden">
                    <ProfessorRookPortrait className="w-full h-full block" />
                  </div>
                  <div className="flex flex-col items-center gap-1 pb-1">
                    <div className="w-16 h-16 sm:w-20 sm:h-20 border-3 border-[#f5c76b] bg-[#1e2d3d] p-1.5 shadow-[0_6px_0_rgba(0,0,0,0.35)] flex items-center justify-center">
                      <ChessotoItemArt
                        itemId={stage === 'catalogue' ? 'pocket_chess_set' : 'endgame_book'}
                        className="w-full h-full"
                      />
                    </div>
                    <span className="font-display text-[8px] sm:text-[9px] text-[#f5c76b] tracking-wider bg-[#14202b]/85 px-1.5 py-0.5 border border-[#f5c76b]/60">
                      {stage === 'catalogue' ? 'GAME ARCHIVE' : 'CHESS LEDGER'}
                    </span>
                  </div>
                </div>
                <div className="w-52 sm:w-64 h-4 -mt-1 rounded-full bg-black/30 blur-[1px]" />
              </div>
            )}

            {stage === 'gender' && (
              <div className="w-full max-w-sm grid grid-cols-2 gap-3 sm:gap-4">
                {(['boy', 'girl'] as const).map((g) => {
                  const selected = gender === g;
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() => {
                        sound.playDialogueBlip();
                        setGender(g);
                        if (
                          (g === 'girl' && playerName === 'Alex') ||
                          (g === 'boy' && playerName === 'Maya')
                        ) {
                          setPlayerName(g === 'girl' ? 'Maya' : 'Alex');
                        }
                      }}
                      className={`p-2 sm:p-3 flex flex-col items-center gap-1.5 cursor-pointer transition-transform ${
                        selected
                          ? 'rpg-btn-primary scale-[1.03] ring-2 ring-[#fff6dc]'
                          : 'rpg-btn opacity-90'
                      }`}
                    >
                      <div className="w-24 h-24 sm:w-28 sm:h-28 border-3 border-[#1b202b] bg-[#e9f0f8] overflow-hidden">
                        <ChessotoPlayerPortrait gender={g} className="w-full h-full block" />
                      </div>
                      <span className="font-display text-xs sm:text-sm uppercase tracking-wide">
                        {selected ? '▶ ' : ''}
                        {g}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {stage === 'name' && (
              <div className="w-full max-w-md flex flex-col sm:flex-row items-center justify-center gap-2.5 sm:gap-3">
                <div className="w-20 h-20 sm:w-24 sm:h-24 shrink-0 border-4 border-[#1b202b] bg-[#e9f0f8] shadow-[0_6px_0_rgba(0,0,0,0.35)] overflow-hidden">
                  <ChessotoPlayerPortrait gender={gender} className="w-full h-full block" />
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleAdvanceIntro();
                  }}
                  className="w-full rpg-parchment p-2 sm:p-2.5 space-y-1.5"
                >
                  <label
                    htmlFor="intro-hero-name"
                    className="block font-display text-[10px] sm:text-xs text-[#4a3019]"
                  >
                    ENTER YOUR NAME
                  </label>
                  <input
                    id="intro-hero-name"
                    type="text"
                    maxLength={14}
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    placeholder="Alex"
                    className="w-full rpg-win95-inset px-2.5 py-1 text-base font-bold text-[#1f160d] focus:outline-none"
                  />
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {QUICK_NAMES[gender].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          sound.playDialogueBlip();
                          setPlayerName(preset);
                        }}
                        className={`px-2 py-0.5 text-xs font-semibold cursor-pointer ${
                          playerName === preset ? 'rpg-btn-primary' : 'rpg-btn'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </form>
              </div>
            )}

            {stage === 'difficulty' && (
              <div className="w-full max-w-md rpg-parchment p-2 sm:p-2.5 space-y-1">
                <div className="flex items-center justify-between gap-2 border-b-2 border-[#c9a66b] pb-1">
                  <span className="font-display text-[9px] sm:text-[11px] text-[#4a3019]">
                    EXPERIENCE LEVEL
                  </span>
                  <span className="font-mono-nums text-sm sm:text-base font-bold text-[#7c3d12]">
                    {selectedBand.rangeLabel}
                  </span>
                </div>

                <div className="rpg-win95-inset p-1 max-h-28 sm:max-h-36 overflow-y-auto space-y-0.5">
                  {DIFFICULTY_BANDS.map((b) => {
                    const active = difficulty === b.id;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => {
                          sound.playDialogueBlip();
                          setDifficulty(b.id);
                        }}
                        className={`w-full px-2 py-1 text-left flex items-center justify-between text-xs sm:text-sm cursor-pointer ${
                          active
                            ? 'bg-[#2a4a78] text-[#fff8e6] font-bold'
                            : 'hover:bg-[#dfd5bc] text-[#2a1d11]'
                        }`}
                      >
                        <span className="truncate">
                          {active ? '▶ ' : '   '}
                          {b.label}
                        </span>
                        <span className="font-mono-nums text-xs sm:text-sm leading-none shrink-0 ml-2">
                          {b.rangeLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <p className="text-[11px] sm:text-xs text-[#523820] leading-tight">
                  {selectedBand.description}
                </p>
              </div>
            )}

            {stage === 'outro' && (
              <div className="relative flex flex-col items-center">
                <div className="flex items-end justify-center gap-3 sm:gap-5">
                  <div className="w-28 h-28 sm:w-36 sm:h-36 border-4 border-[#1b202b] bg-[#e6efe9] shadow-[0_8px_0_rgba(0,0,0,0.35)] overflow-hidden">
                    <ProfessorRookPortrait className="w-full h-full block" />
                  </div>
                  <div className="w-24 h-24 sm:w-32 sm:h-32 border-4 border-[#f5c76b] bg-[#e9f0f8] shadow-[0_8px_0_rgba(0,0,0,0.35)] overflow-hidden">
                    <ChessotoPlayerPortrait gender={gender} className="w-full h-full block" />
                  </div>
                </div>
                <div className="w-56 sm:w-72 h-4 -mt-1 rounded-full bg-black/30 blur-[1px]" />
              </div>
            )}
          </div>

          {/* Classic Handheld RPG Dialogue Box */}
          <div
            onClick={isDialogueOnly ? handleAdvanceIntro : undefined}
            className={`w-full rpg-parchment p-3 sm:p-4 space-y-2.5 shrink-0 ${
              isDialogueOnly ? 'cursor-pointer' : ''
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-block bg-[#26415c] text-[#fff6dc] border-2 border-[#162738] px-2 py-0.5 font-display text-[10px] sm:text-xs tracking-wider">
                PROF. ROOK
              </span>
              {isDialogueOnly && (
                <span className="font-display text-[9px] text-[#7c5329] animate-pulse">
                  TAP TO CONTINUE ▼
                </span>
              )}
            </div>

            <p className="text-xs sm:text-sm font-medium text-[#24160c] leading-relaxed min-h-[3.2rem] sm:min-h-[3.5rem]">
              {dialogueCopy[stage]}
            </p>

            <div className="flex items-center justify-end gap-2 pt-1 border-t border-[#c9a66b]">
              {stage === 'outro' ? (
                <button
                  type="button"
                  onClick={handleLaunch}
                  className="w-full rpg-btn-green py-2.5 px-4 font-display text-xs sm:text-sm cursor-pointer"
                >
                  ▶ BEGIN ADVENTURE
                </button>
              ) : (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleAdvanceIntro();
                  }}
                  className="rpg-btn-primary px-4 py-1.5 font-display text-xs sm:text-sm cursor-pointer"
                >
                  NEXT ▶
                </button>
              )}
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="relative h-dvh w-screen bg-[#243d32] overflow-hidden flex flex-col">
      {/* Live Handcrafted Pixel-Art World Backdrop */}
      <div className="fixed inset-0 z-0">
        <TitlePanoramaCanvas />
        <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/50" />
      </div>

      {/* Zero-Scroll Foreground Stage */}
      <main className="relative z-10 flex-1 min-h-0 flex flex-col items-center justify-center px-2.5 sm:px-3 py-2 sm:py-4 gap-2.5 sm:gap-4">
        {/* Handcrafted 90s Embossed Pixel Emblem */}
        <div className="text-center select-none shrink-0">
          <div className="inline-block rpg-wood-panel px-5 py-2.5 sm:px-8 sm:py-3.5">
            <div className="flex items-center justify-center gap-2 mb-0.5">
              <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 bg-[#f5c76b] border border-[#2b1a0e] inline-block" />
              <span className="font-display text-[9px] sm:text-xs tracking-[0.2em] text-[#f5c76b]">
                CHESS RPG
              </span>
              <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 bg-[#f5c76b] border border-[#2b1a0e] inline-block" />
            </div>
            <h1
              className="font-display font-bold tracking-wider text-[#fff6dc] leading-none"
              style={{
                fontSize: 'clamp(1.85rem, 5vw, 3.4rem)',
                textShadow: '3px 3px 0 #1e120a, -2px -2px 0 #8c5319',
              }}
            >
              {GAME_TITLE}
            </h1>
          </div>
        </div>

        {/* Classic 90s RPG Command Menu */}
        <div className="w-full max-w-md rpg-parchment p-3.5 sm:p-5 space-y-2.5 sm:space-y-3">
          <div className="border-b-2 border-[#c9a66b] pb-2 text-center">
            <p className="text-sm sm:text-base font-semibold text-[#3b2414]">
              Welcome to the Region of {GAME_TITLE}
            </p>
          </div>

          <div className="space-y-2">
            {existingSave && (
              <button
                type="button"
                onClick={() => {
                  sound.playPickup();
                  onContinue();
                }}
                className="w-full rpg-btn-green px-3.5 sm:px-4 py-2.5 text-left flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="font-display text-xs sm:text-sm flex items-center gap-2">
                  <span>▶</span>
                  <span>CONTINUE GAME</span>
                </span>
                <span className="font-mono-nums text-sm sm:text-base leading-none truncate">
                  {existingSave.playerName} · RTG {existingSave.rating}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                sound.playDialogueBlip();
                setIntroIdx(0);
                setStep('intro');
              }}
              className="w-full rpg-btn-primary px-3.5 sm:px-4 py-2.5 text-left flex items-center justify-between cursor-pointer"
            >
              <span className="font-display text-xs sm:text-sm flex items-center gap-2">
                <span>▶</span>
                <span>NEW ADVENTURE</span>
              </span>
            </button>

            <PWAInstallButton variant="title" />
          </div>

          <div className="pt-1.5 border-t-2 border-[#c9a66b] text-center text-[11px] sm:text-xs text-[#5e4126] leading-snug">
            D-Pad / WASD: Walk · A: Talk · B: Run · START: Menu · SELECT: Map
          </div>
        </div>
      </main>
    </div>
  );
};
