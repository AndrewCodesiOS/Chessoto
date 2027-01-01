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
 * Handmade 90s/GBA pixel-art scenic vista of the Chessoto region:
 * golden-hour dithered sky, layered clouds, snow-capped peaks with the Rook Citadel &
 * fluttering pennant framed cleanly on the left ridge, shimmering valley river,
 * cozy cottages with glowing windows, wildflowers, and a winding checkered stone road.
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

    // Precomputed decorative wildflowers and sunlit motes for deterministic crispness
    const flowers: Array<[number, number, string]> = [
      [14, 152, '#fde047'],
      [28, 160, '#f87171'],
      [40, 155, '#ffffff'],
      [68, 164, '#fde047'],
      [96, 158, '#f87171'],
      [112, 166, '#ffffff'],
      [208, 162, '#fde047'],
      [226, 156, '#ffffff'],
      [246, 165, '#f87171'],
      [272, 158, '#fde047'],
      [294, 163, '#ffffff'],
      [306, 152, '#f87171'],
    ];

    const px = (x: number, y: number, w: number, h: number, color: string) => {
      ctx.fillStyle = color;
      ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
    };

    const drawCloud = (x: number, y: number, scale: number) => {
      // Soft golden sunlit top & cool sky shadow base
      px(x + 6 * scale, y, 12 * scale, 3 * scale, '#fffaf0');
      px(x + 3 * scale, y + 2 * scale, 18 * scale, 4 * scale, '#f8f2e2');
      px(x, y + 4 * scale, 24 * scale, 4 * scale, '#f2e8d4');
      px(x + 2 * scale, y + 7 * scale, 20 * scale, 2 * scale, '#c7d9e6');
    };

    const drawCottage = (x: number, y: number, roofColor: string, roofHi: string, tick: number) => {
      // Chimney & gently rising pixel smoke puffs
      px(x + 17, y - 5, 4, 8, '#7a5140');
      px(x + 16, y - 6, 6, 2, '#5a392b');
      const puff1 = (tick * 0.12) % 16;
      const puff2 = ((tick * 0.12) + 8) % 16;
      px(x + 18 + Math.sin(tick * 0.04) * 2, y - 9 - puff1, 3, 3, 'rgba(255,250,240,0.72)');
      px(x + 19 - Math.sin(tick * 0.04) * 1.5, y - 10 - puff2, 2, 2, 'rgba(255,250,240,0.48)');

      // Pitched shingle roof with highlight ridge
      px(x - 2, y + 4, 28, 4, roofColor);
      px(x, y + 1, 24, 4, roofColor);
      px(x + 3, y - 2, 18, 4, roofColor);
      px(x + 3, y - 2, 18, 1, roofHi);
      px(x - 2, y + 7, 28, 1, '#3b2416');

      // Cottage wall & timber framing
      px(x + 1, y + 8, 22, 13, '#f3e5c8');
      px(x + 1, y + 19, 22, 2, '#bfa882');
      px(x + 1, y + 8, 2, 13, '#6b4528');
      px(x + 21, y + 8, 2, 13, '#6b4528');
      // Cozy door
      px(x + 9, y + 13, 6, 8, '#5a361e');
      px(x + 13, y + 17, 1, 1, '#f5c75c');
      // Warm glowing windows
      px(x + 4, y + 11, 4, 4, '#543520');
      px(x + 5, y + 12, 2, 2, '#ffe588');
      px(x + 16, y + 11, 4, 4, '#543520');
      px(x + 17, y + 12, 2, 2, '#ffe588');
    };

    const drawPine = (x: number, y: number) => {
      px(x + 4, y + 12, 3, 4, '#5b3920');
      px(x + 1, y + 8, 9, 5, '#1e522e');
      px(x + 2, y + 5, 7, 4, '#2b6f3d');
      px(x + 3, y + 2, 5, 4, '#3d8c4b');
      px(x + 4, y, 3, 3, '#58a85c');
    };

    const drawRookCitadel = (cx: number, baseY: number, tick: number) => {
      // Stone cliff foundation
      px(cx - 14, baseY + 18, 28, 8, '#596b78');
      px(cx - 12, baseY + 18, 24, 2, '#8fa3b0');

      // Main Rook keep body (two-tone sunlit left, shaded right)
      px(cx - 11, baseY, 22, 20, '#cfd9e0');
      px(cx + 2, baseY, 9, 20, '#9eb0bd');
      px(cx - 11, baseY, 2, 20, '#eef4f7');

      // Carved stone battlements (classic Chess Rook crown)
      px(cx - 13, baseY - 5, 26, 6, '#dbe4ea');
      px(cx + 3, baseY - 5, 10, 6, '#a9bac7');
      px(cx - 13, baseY - 9, 6, 5, '#eef4f7');
      px(cx - 3, baseY - 9, 6, 5, '#eef4f7');
      px(cx + 7, baseY - 9, 6, 5, '#c5d2dc');
      px(cx - 13, baseY - 9, 6, 1, '#ffffff');
      px(cx - 3, baseY - 9, 6, 1, '#ffffff');

      // Arched lancet windows with warm golden lantern glow
      px(cx - 6, baseY + 4, 3, 6, '#364a57');
      px(cx - 5, baseY + 6, 1, 3, '#fde047');
      px(cx + 3, baseY + 4, 3, 6, '#364a57');
      px(cx + 4, baseY + 6, 1, 3, '#fde047');

      // Tall flagpole & proud waving crimson-and-gold pennant (fully clear in open left sky!)
      px(cx, baseY - 24, 2, 16, '#3b281a');
      px(cx, baseY - 25, 2, 2, '#facc15');
      const w1 = Math.round(Math.sin(tick * 0.11));
      const w2 = Math.round(Math.sin(tick * 0.11 - 1.1));
      // Segment 1 (near pole)
      px(cx + 2, baseY - 24, 4, 6, '#d9382e');
      px(cx + 2, baseY - 22, 4, 2, '#facc15');
      // Segment 2 (mid wave)
      px(cx + 6, baseY - 24 + w1, 5, 5, '#e0483e');
      px(cx + 6, baseY - 22 + w1, 5, 1, '#fde047');
      // Segment 3 (swallowtail tip)
      px(cx + 11, baseY - 23 + w2, 4, 3, '#b8251d');
    };

    const render = () => {
      frame++;
      ctx.imageSmoothingEnabled = false;

      // Rich banded golden-hour pixel sky gradient
      px(0, 0, W, 20, '#2e6aa6');
      px(0, 20, W, 20, '#4182bf');
      px(0, 40, W, 20, '#5ea1d6');
      px(0, 60, W, 18, '#87bfe4');
      px(0, 78, W, 16, '#b8dce8');
      px(0, 94, W, 14, '#e7e4cf');
      px(0, 108, W, 12, '#f6d8a6');

      // Warm golden sun & subtle concentric halo in open upper-right sky
      px(252, 10, 34, 34, 'rgba(254, 240, 138, 0.16)');
      px(257, 15, 24, 24, 'rgba(254, 240, 138, 0.28)');
      px(261, 19, 16, 16, '#fde68a');
      px(264, 22, 10, 10, '#fffbeb');

      // Multi-speed parallax pixel clouds
      drawCloud(((frame * 0.13) % (W + 70)) - 45, 12, 1.0);
      drawCloud(((frame * 0.08 + 145) % (W + 70)) - 45, 28, 1.25);
      drawCloud(((frame * 0.11 + 255) % (W + 70)) - 45, 18, 0.85);

      // Far misty blue-slate mountain range
      for (let i = 0; i < W; i++) {
        const farH =
          Math.sin(i * 0.02 + 0.5) * 14 + Math.cos(i * 0.045) * 6 + 92;
        px(i, farH, 1, H - farH, '#5b7e91');
        // Crisp snow caps on the highest peaks
        if (farH < 79) {
          px(i, farH, 1, Math.min(7, 81 - farH), '#eef5fa');
        }
      }

      // Near mountain ridge with prominent left-flank peak for the Rook Citadel
      for (let i = 0; i < W; i++) {
        const leftPeakBoost = Math.exp(-Math.pow((i - 58) / 34, 2)) * 22;
        const rightPeakBoost = Math.exp(-Math.pow((i - 266) / 38, 2)) * 16;
        const nearH =
          104 - leftPeakBoost - rightPeakBoost + Math.sin(i * 0.035) * 5;
        px(i, nearH, 1, H - nearH, i < 58 ? '#4b6d7a' : '#40606e');
        if (nearH < 90) {
          px(i, nearH, 1, Math.min(6, 91 - nearH), '#e3eff7');
        }
      }

      // Proud Rook Citadel & fluttering red-and-gold pennant on the open LEFT peak (x=58)!
      // Completely clear of the centered CHESSOTO title sign on landscape!
      drawRookCitadel(58, 66, frame);

      // Midground sunlit rolling emerald hills
      for (let i = 0; i < W; i++) {
        const h1 = Math.sin(i * 0.017 + 1.1) * 9 + 114;
        px(i, h1, 1, H - h1, '#468a48');
        if (i % 9 === 0) {
          px(i, h1 + 3, 3, 1, '#5ca858');
        }
      }

      // Sparkling blue valley river winding peacefully from the right hills toward center-right
      for (let row = 0; row < 26; row++) {
        const t = row / 26;
        const y = 115 + row;
        const riverX = 248 - t * 44 + Math.sin(t * 3.2) * 8;
        const riverW = 10 + t * 18;
        px(riverX, y, riverW, 1, '#3b8fd1');
        // Shimmering sunlight glints on the water
        const shimmer = (Math.floor(frame * 0.08) + row * 3) % Math.max(4, Math.floor(riverW - 3));
        if (row % 3 === 0) {
          px(riverX + 2 + shimmer, y, 4, 1, '#b8e6ff');
        }
      }

      // Foreground lush green countryside
      for (let i = 0; i < W; i++) {
        const h2 = Math.sin(i * 0.015 + 3.4) * 6 + 134;
        px(i, h2, 1, H - h2, '#5ca350');
        if (i % 7 === 0) {
          px(i, h2 + 4, 2, 2, '#74be63');
        }
      }

      // Checkered stone road winding gracefully from center foreground into the valley
      for (let row = 0; row < 46; row++) {
        const t = row / 46;
        const y = 134 + row;
        const centerX = 160 + Math.sin(t * 2.4) * 16;
        const roadW = 14 + t * 54;
        const cols = 6;
        const cellW = roadW / cols;
        const bandIdx = Math.floor(row / 6);
        // Subtle cobblestone borders
        px(centerX - roadW / 2 - 2, y, 2, 1, '#4f6b47');
        px(centerX + roadW / 2, y, 2, 1, '#4f6b47');
        for (let c = 0; c < cols; c++) {
          const isLight = (bandIdx + c) % 2 === 0;
          px(
            centerX - roadW / 2 + c * cellW,
            y,
            cellW + 1,
            1,
            isLight ? '#efe3c8' : '#7d8891'
          );
        }
      }

      // Cozy Board Town cottages & layered pine groves flanking the road
      drawPine(12, 121);
      drawPine(26, 125);
      drawCottage(42, 119, '#b84737', '#e68c73', frame);
      drawCottage(86, 124, '#3b6d8c', '#74a8c9', frame + 25);
      drawPine(118, 125);

      drawPine(204, 128);
      drawCottage(224, 122, '#b84737', '#e68c73', frame + 40);
      drawCottage(264, 126, '#3b6d8c', '#74a8c9', frame + 65);
      drawPine(294, 123);
      drawPine(306, 129);

      // Swaying pixel wildflowers in the foreground grass
      for (const [fx, fy, color] of flowers) {
        px(fx, fy, 2, 2, color);
        px(fx, fy + 2, 1, 2, '#2d6a33');
      }

      // Gentle drifting golden sunlit motes
      for (let m = 0; m < 6; m++) {
        const mx = (m * 57 + frame * 0.16) % W;
        const my = 112 + ((m * 23) % 52) + Math.sin(frame * 0.05 + m) * 4;
        const alpha = 0.35 + 0.35 * Math.sin(frame * 0.08 + m * 2);
        px(mx, my, 2, 2, `rgba(255, 246, 180, ${alpha.toFixed(2)})`);
      }

      // Tiny animated birds gliding high across the sky
      const birdX = (frame * 0.42) % (W + 50) - 25;
      const wing = Math.floor(frame / 10) % 2 === 0 ? 0 : 1;
      px(birdX, 34 + wing, 2, 1, '#263845');
      px(birdX + 2, 35, 2, 1, '#263845');
      px(birdX + 4, 34 + wing, 2, 1, '#263845');

      px(birdX - 15, 41 + (1 - wing), 2, 1, '#263845');
      px(birdX - 13, 42, 2, 1, '#263845');
      px(birdX - 11, 41 + (1 - wing), 2, 1, '#263845');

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
      <main className="relative z-10 flex-1 min-h-0 flex flex-col items-center justify-center px-3 py-2 sm:py-3 gap-2.5 sm:gap-3.5">
        {/* Handcrafted 90s Embossed Pixel Emblem with Golden Rook Crests */}
        <div className="text-center select-none shrink-0">
          <div className="inline-block rpg-wood-panel px-5 py-2 sm:px-7 sm:py-3 shadow-[0_6px_0_rgba(14,9,5,0.65)]">
            <div className="flex items-center justify-center gap-2 mb-0.5">
              <svg
                viewBox="0 0 12 12"
                shapeRendering="crispEdges"
                className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0"
                aria-hidden="true"
              >
                <rect x="2" y="1" width="2" height="2" fill="#f5c76b" />
                <rect x="5" y="1" width="2" height="2" fill="#f5c76b" />
                <rect x="8" y="1" width="2" height="2" fill="#f5c76b" />
                <rect x="2" y="3" width="8" height="2" fill="#eab308" />
                <rect x="3" y="5" width="6" height="4" fill="#f5c76b" />
                <rect x="2" y="9" width="8" height="2" fill="#d97706" />
              </svg>
              <span className="font-display text-[9px] sm:text-xs tracking-[0.22em] text-[#f5c76b]">
                CHESS RPG
              </span>
              <svg
                viewBox="0 0 12 12"
                shapeRendering="crispEdges"
                className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0"
                aria-hidden="true"
              >
                <rect x="2" y="1" width="2" height="2" fill="#f5c76b" />
                <rect x="5" y="1" width="2" height="2" fill="#f5c76b" />
                <rect x="8" y="1" width="2" height="2" fill="#f5c76b" />
                <rect x="2" y="3" width="8" height="2" fill="#eab308" />
                <rect x="3" y="5" width="6" height="4" fill="#f5c76b" />
                <rect x="2" y="9" width="8" height="2" fill="#d97706" />
              </svg>
            </div>
            <h1
              className="font-display font-bold tracking-wider text-[#fff6dc] leading-none"
              style={{
                fontSize: 'clamp(1.75rem, 4.6vw, 3.1rem)',
                textShadow: '3px 3px 0 #1e120a, -2px -2px 0 #8c5319',
              }}
            >
              {GAME_TITLE}
            </h1>
          </div>
        </div>

        {/* Classic 90s RPG Command Menu */}
        <div className="w-full max-w-[390px] sm:max-w-[420px] rpg-parchment p-3 sm:p-4 space-y-2.5 shadow-[0_10px_24px_rgba(0,0,0,0.45)]">
          {/* Decorative Checkered Chess Trim Bar */}
          <div className="flex h-1.5 w-full overflow-hidden border border-[#5a3b20]" aria-hidden="true">
            {Array.from({ length: 24 }).map((_, idx) => (
              <span
                key={idx}
                className={`flex-1 ${idx % 2 === 0 ? 'bg-[#3b2616]' : 'bg-[#e8c67c]'}`}
              />
            ))}
          </div>

          <div className="border-b-2 border-[#c9a66b] pb-1.5 text-center">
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
