import React, { useEffect, useMemo, useState } from 'react';
import type { LeaderboardEntry, SaveState, TimeOfDay, WeatherType } from '../game/types';
import { GAME_TITLE, getDifficultyBand, ITEMS, REGIONAL_BADGES } from '../game/rating';
import { ChessotoItemArt, ChessotoPlayerPortrait } from './ChessotoArt';
import { REGIONAL_LEADERBOARD_ROSTER, WORLD_NPCS } from '../game/worldData';
import { isSnowSeason, TIME_LABELS, WEATHER_LABELS } from '../game/weather';
import { TOTAL_OPENING_PAGES } from '../game/openingsData';
import { TOTAL_PUZZLES } from '../game/puzzlesData';
import { TownMapView } from './TownMapView';
import { PWAInstallButton } from './PWAInstallButton';

export type PhoneTab = 'profile' | 'leaderboard' | 'map' | 'bag' | 'system';

interface PlayerPhoneModalProps {
  save: SaveState;
  initialTab: PhoneTab;
  previousNpcRatings: Record<string, number>;
  timeOverride: TimeOfDay | 'live';
  weatherOverride: WeatherType | 'live';
  muted: boolean;
  onChangeTimeOverride: (val: TimeOfDay | 'live') => void;
  onChangeWeatherOverride: (val: WeatherType | 'live') => void;
  onToggleMute: () => void;
  onManualSave: () => void;
  onOpenPuzzlesFromBook: (station: 'school' | 'lab' | 'all') => void;
  onReturnToTitle: () => void;
  onClose: () => void;
}

function formatPlayTime(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  if (hrs > 0) return `${hrs}h ${mins.toString().padStart(2, '0')}m`;
  if (mins > 0) return `${mins}m ${secs.toString().padStart(2, '0')}s`;
  return `${secs}s`;
}

function computePlayerId(name: string, startDate: string): string {
  let h = 1337;
  const s = `${name}-${startDate}`;
  for (let i = 0; i < s.length; i++) {
    h = (h * 31 + s.charCodeAt(i)) % 90000;
  }
  return String(10000 + Math.abs(h));
}

export const PlayerPhoneModal: React.FC<PlayerPhoneModalProps> = ({
  save,
  initialTab,
  previousNpcRatings,
  timeOverride,
  weatherOverride,
  muted,
  onChangeTimeOverride,
  onChangeWeatherOverride,
  onToggleMute,
  onManualSave,
  onOpenPuzzlesFromBook,
  onReturnToTitle,
  onClose,
}) => {
  const [tab, setTab] = useState<PhoneTab>(initialTab);
  const [selectedMapNodeId, setSelectedMapNodeId] = useState<string>(() => {
    if (save.currentMap === 'route_1') return 'route_1';
    if (
      save.currentMap === 'pawn_valley' ||
      save.currentMap === 'pawn_valley_club' ||
      save.currentMap === 'pawn_valley_shop' ||
      save.currentMap === 'pawn_valley_school'
    ) {
      return 'pawn_valley';
    }
    return 'board_town';
  });
  const [saveToast, setSaveToast] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const band = getDifficultyBand(save.difficulty);
  const playerId = useMemo(() => computePlayerId(save.playerName, save.startDate), [save.playerName, save.startDate]);

  const leaderboard: LeaderboardEntry[] = useMemo(() => {
    const entries: LeaderboardEntry[] = [
      {
        id: 'player',
        name: save.playerName,
        title: `${save.badges.length}/8 Badges`,
        town: 'Board Town',
        rating: save.rating,
        previousRating: save.rating,
        wins: save.wins,
        losses: save.losses,
        isPlayer: true,
      },
    ];

    for (const npc of WORLD_NPCS) {
      if (!npc.isChessPlayer || npc.isTutorial) continue;
      const rating = save.npcRatings[npc.id] ?? npc.baseRating;
      const prev = previousNpcRatings[npc.id] ?? rating;
      const rec = save.npcRecords[npc.id] ?? { wins: 4, losses: 3 };
      const townLabel =
        npc.mapId === 'board_town' ||
        npc.mapId === 'home_interior' ||
        npc.mapId === 'home_bedroom' ||
        npc.mapId === 'jons_house' ||
        npc.mapId === 'board_town_lab'
          ? 'Board Town'
          : npc.mapId === 'route_1'
            ? 'Route 1'
            : 'Pawn Valley';
      entries.push({
        id: npc.id,
        name: npc.name,
        title: npc.title,
        town: townLabel,
        rating,
        previousRating: prev,
        wins: rec.wins,
        losses: rec.losses,
        isChampion: npc.isChampion,
        isRival: npc.isRival,
      });
    }

    for (const reg of REGIONAL_LEADERBOARD_ROSTER) {
      const rating = save.npcRatings[reg.id] ?? reg.baseRating;
      const prev = previousNpcRatings[reg.id] ?? rating;
      const rec = save.npcRecords[reg.id] ?? { wins: 12, losses: 4 };
      entries.push({
        id: reg.id,
        name: reg.displayName ?? reg.name,
        title: reg.title,
        town: reg.town,
        rating,
        previousRating: prev,
        wins: rec.wins,
        losses: rec.losses,
      });
    }

    entries.sort((a, b) => b.rating - a.rating);
    return entries;
  }, [save, previousNpcRatings]);

  const playerRank = leaderboard.findIndex((e) => e.isPlayer) + 1;
  const snowAllowedToday = isSnowSeason(new Date());

  const handleSaveClick = () => {
    onManualSave();
    setSaveToast(true);
    window.setTimeout(() => setSaveToast(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-1.5 sm:p-2.5 overflow-hidden">
      <div className="w-full max-w-4xl rpg-win95-panel overflow-hidden flex flex-col max-h-[96dvh]">
        {/* GBA Header Bar */}
        <div className="flex items-center justify-between px-3.5 py-2 bg-[#2a4d7d] text-[#f8f9fc] border-b-2 border-[#1e2736] shrink-0">
          <div className="font-display text-xs sm:text-sm tracking-wide">
            {GAME_TITLE.toUpperCase()} ·{' '}
            {tab === 'profile'
              ? 'PLAYER CARD'
              : tab === 'leaderboard'
                ? 'REGIONAL LEADERBOARD'
                : tab === 'map'
                  ? 'TOWN MAP'
                  : tab === 'bag'
                    ? 'BACKPACK'
                    : 'OPTIONS'}
          </div>
          <button
            onClick={onClose}
            className="rpg-btn px-3 py-0.5 font-display text-[11px] cursor-pointer"
          >
            B · CLOSE
          </button>
        </div>

        {/* Folder Tab Strip */}
        <div className="flex items-center gap-1.5 px-3 pt-2.5 pb-2 bg-[#cdd5e3] border-b-2 border-[#8c9ab0] overflow-x-auto shrink-0">
          {(
            [
              { id: 'profile', label: 'PLAYER CARD' },
              { id: 'leaderboard', label: 'LEADERBOARD' },
              { id: 'map', label: 'TOWN MAP' },
              { id: 'bag', label: 'BAG' },
              { id: 'system', label: 'OPTIONS' },
            ] as const
          ).map(({ id, label }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`px-3 py-1.5 font-display text-[10px] sm:text-[11px] cursor-pointer whitespace-nowrap shrink-0 ${
                tab === id ? 'rpg-btn-primary' : 'rpg-btn'
              }`}
            >
              {tab === id ? `▶ ${label}` : label}
            </button>
          ))}
        </div>

        {/* Content Area */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4">
          {/* TAB 1: OFFICIAL PLAYER CARD WITH PORTRAIT */}
          {tab === 'profile' && (
            <div className="space-y-4">
              <div className="gba-trainer-card p-4 sm:p-6 space-y-5">
                {/* Top Card Header Banner */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#c7a15a] pb-2.5">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-block w-3.5 h-3.5 bg-[#d9483b] border-2 border-[#2b2016]" />
                    <span className="font-display text-xs sm:text-sm font-bold text-[#2b2218] tracking-wide">
                      {GAME_TITLE.toUpperCase()} PLAYER CARD
                    </span>
                  </div>
                  <span className="font-mono-nums text-lg font-bold text-[#5e4728]">
                    ID No. {playerId}
                  </span>
                </div>

                {/* Main Split: Left Stats Sheet + Right Framed Player Picture! */}
                <div className="grid grid-cols-1 sm:grid-cols-[1fr_190px] gap-5 items-center">
                  <div className="space-y-2.5 text-sm sm:text-base">
                    <div className="flex items-baseline justify-between border-b-2 border-dashed border-[#c9b382] pb-1.5">
                      <span className="font-display text-xs text-[#695232]">NAME</span>
                      <span className="font-display text-lg font-bold text-[#1f1912]">
                        {save.playerName}
                      </span>
                    </div>

                    <div className="flex items-baseline justify-between border-b-2 border-dashed border-[#c9b382] pb-1.5">
                      <span className="font-display text-xs text-[#695232]">RATING</span>
                      <span className="font-mono-nums text-2xl font-bold text-[#9c4c0c] leading-none">
                        {save.rating}{' '}
                        <span className="text-base text-[#5e4728]">(RANK #{playerRank})</span>
                      </span>
                    </div>

                    <div className="flex items-baseline justify-between border-b-2 border-dashed border-[#c9b382] pb-1.5">
                      <span className="font-display text-xs text-[#695232]">MONEY</span>
                      <span className="font-mono-nums text-2xl font-bold text-[#1e6e2e] leading-none">
                        ${save.money}
                      </span>
                    </div>

                    <div className="flex items-baseline justify-between border-b-2 border-dashed border-[#c9b382] pb-1.5">
                      <span className="font-display text-xs text-[#695232]">MATCHES</span>
                      <span className="font-mono-nums text-xl font-bold text-[#262018] leading-none">
                        {save.wins + save.losses + save.draws} ({save.wins}W-{save.losses}L-{save.draws}D)
                      </span>
                    </div>

                    <div className="flex items-baseline justify-between border-b-2 border-dashed border-[#c9b382] pb-1.5">
                      <span className="font-display text-xs text-[#695232]">TIME / START</span>
                      <span className="font-mono-nums text-lg text-[#262018] leading-none">
                        {formatPlayTime(save.playTimeSeconds)} · {save.startDate}
                      </span>
                    </div>

                    <div className="flex items-baseline justify-between border-b-2 border-dashed border-[#c9b382] pb-1.5">
                      <span className="font-display text-xs text-[#695232]">OPENINGS</span>
                      <span className="font-mono-nums text-lg font-bold text-[#2a4d7d] leading-none">
                        {save.unlockedOpeningPages.length}/{TOTAL_OPENING_PAGES} PAGES (
                        {save.masteredOpeningPages.length}★)
                      </span>
                    </div>

                    <div className="flex items-baseline justify-between border-b-2 border-dashed border-[#c9b382] pb-1.5">
                      <span className="font-display text-xs text-[#695232]">PUZZLES</span>
                      <span className="font-mono-nums text-lg font-bold text-[#8a4f0c] leading-none">
                        {save.solvedPuzzles.length}/{TOTAL_PUZZLES} SOLVED ★
                      </span>
                    </div>

                    <div className="flex items-baseline justify-between">
                      <span className="font-display text-xs text-[#695232]">DIFFICULTY</span>
                      <span className="text-xs font-semibold text-[#544023]">
                        {band.label} ({band.rangeLabel})
                      </span>
                    </div>
                  </div>

                  {/* Framed Chessoto Pixel-Art Player Portrait */}
                  <div className="mx-auto sm:mx-0 w-44 sm:w-[190px] flex flex-col items-center">
                    <div className="w-full aspect-square p-1.5 bg-[#fffdf5] border-4 border-[#2e3d4f] shadow-[4px_4px_0_rgba(20,28,40,0.35)] overflow-hidden flex items-center justify-center">
                      <ChessotoPlayerPortrait gender={save.gender} className="w-full h-full block" />
                    </div>
                    <div className="mt-1.5 font-display text-[10px] text-[#5e4728]">
                      AGE 10 · {save.gender.toUpperCase()} · BOARD TOWN
                    </div>
                  </div>
                </div>

                {/* Classic FireRed 8-Badge Case Tray along bottom of Trainer Card */}
                <div className="pt-3 border-t-2 border-[#c7a15a] space-y-2">
                  <div className="flex items-center justify-between font-display text-[11px] text-[#5e4728]">
                    <span>CHESSOTO BADGES ({save.badges.length} / 8)</span>
                    <span>8 BADGES QUALIFY FOR CHAMPIONSHIP</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {REGIONAL_BADGES.map((badge) => {
                      const earned = save.badges.includes(badge.id);
                      return (
                        <div
                          key={badge.id}
                          className={`p-2 border-2 ${
                            earned
                              ? 'bg-[#fae08c] border-[#2b2218] text-[#24180c]'
                              : 'bg-[#e3dac2] border-[#b0a282] text-[#7a705a]'
                          }`}
                        >
                          <div className="font-mono-nums text-base leading-none flex justify-between">
                            <span>#{badge.id}</span>
                            <span>{earned ? '★' : '□'}</span>
                          </div>
                          <div className="font-display text-[10px] mt-1 truncate">
                            {earned ? badge.name : 'EMPTY SLOT'}
                          </div>
                          <div className="text-[11px] truncate">{badge.townName}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: REGIONAL LEADERBOARD */}
          {tab === 'leaderboard' && (
            <div className="space-y-3">
              <div className="flex flex-wrap justify-between items-center text-xs text-[#202838]">
                <span className="font-display">{GAME_TITLE.toUpperCase()} REGIONAL STANDINGS</span>
                <span className="font-mono-nums text-lg font-bold">
                  YOUR RANK: #{playerRank} · RTG {save.rating}
                </span>
              </div>

              <div className="rpg-win95-inset overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-[#cfd7e6] border-b-2 border-[#7f8ca3] font-display text-[11px] text-[#202838]">
                    <tr>
                      <th className="py-2 px-2.5">#</th>
                      <th className="py-2 px-2.5">PLAYER</th>
                      <th className="py-2 px-2.5 hidden sm:table-cell">TOWN</th>
                      <th className="py-2 px-2.5 text-right">W-L</th>
                      <th className="py-2 px-2.5 text-right">RATING</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#d4dce8] text-sm">
                    {leaderboard.map((entry, idx) => {
                      const delta = entry.rating - entry.previousRating;
                      return (
                        <tr
                          key={entry.id}
                          className={
                            entry.isPlayer
                              ? 'bg-[#2a4d7d] text-[#ffffff] font-bold'
                              : 'text-[#202838]'
                          }
                        >
                          <td className="py-1.5 px-2.5 font-mono-nums text-base">{idx + 1}</td>
                          <td className="py-1.5 px-2.5">
                            <div>
                              {entry.name} {entry.isPlayer ? '(YOU)' : entry.isRival ? '(RIVAL)' : ''}
                            </div>
                            <div
                              className={`text-[11px] ${
                                entry.isPlayer ? 'text-[#d2e4fc]' : 'text-[#5b6980]'
                              }`}
                            >
                              {entry.title}
                            </div>
                          </td>
                          <td className="py-1.5 px-2.5 hidden sm:table-cell text-xs">{entry.town}</td>
                          <td className="py-1.5 px-2.5 text-right font-mono-nums text-base">
                            {entry.wins}-{entry.losses}
                          </td>
                          <td className="py-1.5 px-2.5 text-right font-mono-nums text-lg font-bold">
                            {entry.rating}
                            {delta !== 0 && (
                              <span
                                className={`ml-1 text-sm ${
                                  delta > 0 ? 'text-[#1c732e]' : 'text-[#b52222]'
                                }`}
                              >
                                {delta > 0 ? `+${delta}` : delta}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: CHESSOTO TOWN MAP */}
          {tab === 'map' && (
            <TownMapView
              save={save}
              selectedNodeId={selectedMapNodeId}
              onSelectNode={setSelectedMapNodeId}
            />
          )}

          {/* TAB 4: BAG */}
          {tab === 'bag' && (
            <div className="space-y-3">
              <div className="flex justify-between font-display text-xs text-[#202838]">
                <span>BACKPACK POCKETS</span>
                <span>WALLET: ${save.money}</span>
              </div>
              <div className="rpg-win95-inset p-2.5 space-y-2">
                {save.inventory.filter((e) => e.quantity > 0).length === 0 ? (
                  <div className="p-4 text-center text-sm text-[#5b6980]">Your bag is empty.</div>
                ) : (
                  save.inventory
                    .filter((e) => e.quantity > 0)
                    .map((entry) => {
                      const def = ITEMS[entry.itemId];
                      return (
                        <div
                          key={entry.itemId}
                          className="p-2.5 bg-white border-2 border-[#b5c1d4] flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-14 h-14 shrink-0 border-2 border-[#2b3548] bg-[#f8f3e3] p-1 flex items-center justify-center">
                              <ChessotoItemArt itemId={entry.itemId} className="w-full h-full" />
                            </div>
                            <div className="min-w-0">
                              <div className="font-display text-xs text-[#202838]">
                                {def.name.toUpperCase()}
                              </div>
                              <p className="text-xs text-[#4b5b73] mt-0.5 leading-snug">
                                {def.longDesc}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {(entry.itemId === 'tactics_book' ||
                              entry.itemId === 'puzzle_book' ||
                              entry.itemId === 'endgame_book' ||
                              entry.itemId === 'chess_book') && (
                              <button
                                type="button"
                                onClick={() =>
                                  onOpenPuzzlesFromBook(
                                    entry.itemId === 'tactics_book'
                                      ? 'school'
                                      : entry.itemId === 'endgame_book'
                                        ? 'lab'
                                        : 'all'
                                  )
                                }
                                className="rpg-btn-green px-2.5 py-1.5 font-display text-[10px] cursor-pointer whitespace-nowrap"
                              >
                                ▶ READ
                              </button>
                            )}
                            <span className="font-mono-nums text-xl font-bold text-[#9c4c0c]">
                              ×{entry.quantity}
                            </span>
                          </div>
                        </div>
                      );
                    })
                )}
              </div>
            </div>
          )}

          {/* TAB 5: OPTIONS & CLOCK/WEATHER PREVIEW */}
          {tab === 'system' && (
            <div className="space-y-4">
              <div className="gba-window p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-display text-xs text-[#202838]">MANUAL SAVE &amp; SOUND</div>
                  <div className="text-xs text-[#4b5b73]">
                    Auto-save is off. Remember to save via START → SAVE or here before quitting!
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={handleSaveClick}
                    className="rpg-btn-green px-4 py-2 font-display text-xs cursor-pointer"
                  >
                    {saveToast ? 'SAVED!' : '▶ SAVE GAME'}
                  </button>
                  <button
                    onClick={onToggleMute}
                    className="rpg-btn px-3.5 py-2 font-display text-xs cursor-pointer"
                  >
                    {muted ? 'SFX: OFF' : 'SFX: ON'}
                  </button>
                  <button
                    onClick={onReturnToTitle}
                    className="rpg-btn px-3.5 py-2 font-display text-xs cursor-pointer"
                  >
                    TITLE SCREEN
                  </button>
                  <PWAInstallButton variant="options" />
                </div>
              </div>

              <div className="rpg-win95-inset p-3.5 space-y-3">
                <div className="font-display text-xs text-[#202838]">
                  CLOCK &amp; WEATHER (SNOW WINDOW DEC 10 – FEB 25
                  {snowAllowedToday ? ': ACTIVE' : ''})
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-display text-[11px] text-[#4b5b73] mr-1">TIME:</span>
                  {(['live', 'morning', 'day', 'dusk', 'night'] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => onChangeTimeOverride(t)}
                      className={`px-2.5 py-1 font-display text-[10px] cursor-pointer ${
                        timeOverride === t ? 'rpg-btn-green' : 'rpg-btn'
                      }`}
                    >
                      {t === 'live' ? 'REAL CLOCK' : TIME_LABELS[t].toUpperCase()}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-display text-[11px] text-[#4b5b73] mr-1">WEATHER:</span>
                  {(['live', 'sunny', 'overcast', 'light_rain', 'thunderstorm', 'snow'] as const).map((w) => (
                    <button
                      key={w}
                      onClick={() => onChangeWeatherOverride(w)}
                      className={`px-2.5 py-1 font-display text-[10px] cursor-pointer ${
                        weatherOverride === w ? 'rpg-btn-primary' : 'rpg-btn'
                      }`}
                    >
                      {w === 'live' ? 'CALENDAR LIVE' : WEATHER_LABELS[w].toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
