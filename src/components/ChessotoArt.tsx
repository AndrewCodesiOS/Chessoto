import React from 'react';
import type { Gender, ItemId } from '../game/types';

export type BlunderAdVariant = 'billboard' | 'tv' | 'club_poster' | 'cooler';

/**
 * Handcrafted 32-bit GBA-style Chessoto Player Bust Portraits (Boy & Girl)
 * Rendered on a crisp pixel grid with shape-rendering="crispEdges" so the art
 * matches Chessoto's exact palette and overworld character designs.
 */
export const ChessotoPlayerPortrait: React.FC<{
  gender: Gender;
  className?: string;
}> = ({ gender, className = 'w-full h-full' }) => {
  if (gender === 'girl') {
    return (
      <svg
        viewBox="0 0 32 32"
        shapeRendering="crispEdges"
        className={className}
        role="img"
        aria-label="Girl player pixel portrait"
      >
        {/* Warm Chessoto sky & subtle checkered corner backdrop */}
        <rect width="32" height="32" fill="#dff0f7" />
        <rect x="0" y="0" width="4" height="4" fill="#cde3ee" />
        <rect x="4" y="4" width="4" height="4" fill="#cde3ee" />
        <rect x="28" y="0" width="4" height="4" fill="#cde3ee" />
        <rect x="24" y="4" width="4" height="4" fill="#cde3ee" />
        <rect x="0" y="24" width="32" height="8" fill="#c7e3cf" />

        {/* Flowing auburn back hair & bouncy side ponytail */}
        <rect x="22" y="10" width="6" height="9" fill="#1b202b" />
        <rect x="23" y="11" width="4" height="7" fill="#6b341e" />
        <rect x="24" y="12" width="2" height="4" fill="#9c5130" />
        <rect x="24" y="18" width="5" height="6" fill="#1b202b" />
        <rect x="25" y="19" width="3" height="4" fill="#6b341e" />
        {/* Coral hair tie ribbon on ponytail */}
        <rect x="22" y="12" width="3" height="3" fill="#e84a70" />
        <rect x="23" y="13" width="1" height="1" fill="#ffb3c6" />

        {/* Main long hair framing shoulders */}
        <rect x="7" y="9" width="17" height="15" fill="#1b202b" />
        <rect x="8" y="10" width="15" height="13" fill="#6b341e" />
        <rect x="9" y="11" width="2" height="10" fill="#9c5130" />
        <rect x="20" y="11" width="2" height="10" fill="#9c5130" />

        {/* Cute emerald sun-hat with cream band & coral bow */}
        <rect x="6" y="4" width="19" height="7" fill="#1b202b" />
        <rect x="8" y="3" width="15" height="6" fill="#1b202b" />
        <rect x="9" y="4" width="13" height="4" fill="#2e965b" />
        <rect x="11" y="4" width="8" height="2" fill="#59c983" />
        <rect x="7" y="8" width="17" height="2" fill="#f7eed3" />
        <rect x="7" y="10" width="17" height="1" fill="#247346" />
        {/* Pink ribbon bow & gold pawn pin on hat */}
        <rect x="18" y="7" width="4" height="3" fill="#e84a70" />
        <rect x="19" y="8" width="2" height="1" fill="#ff9eb5" />
        <rect x="14" y="6" width="2" height="2" fill="#facc15" />

        {/* Shoulders & crimson-coral Chessoto cardigan with cream collar & bow */}
        <rect x="7" y="23" width="17" height="9" fill="#1b202b" />
        <rect x="8" y="24" width="15" height="8" fill="#d93860" />
        <rect x="8" y="29" width="15" height="3" fill="#a62244" />
        {/* Cream pleated collar + bow tie */}
        <rect x="11" y="23" width="9" height="4" fill="#fff7e2" />
        <rect x="13" y="24" width="5" height="4" fill="#fff7e2" />
        <rect x="14" y="25" width="3" height="2" fill="#2e965b" />
        <rect x="15" y="25" width="1" height="1" fill="#facc15" />
        {/* Satchel strap */}
        <rect x="9" y="24" width="2" height="8" fill="#e8c884" />

        {/* Neck */}
        <rect x="14" y="21" width="3" height="3" fill="#e3ad86" />

        {/* Face with soft bangs */}
        <rect x="10" y="11" width="11" height="10" fill="#fdd9b5" />
        <rect x="11" y="20" width="9" height="1" fill="#eeb990" />
        {/* Swept hair bangs */}
        <rect x="10" y="11" width="11" height="2" fill="#6b341e" />
        <rect x="10" y="12" width="3" height="2" fill="#6b341e" />
        <rect x="18" y="12" width="3" height="2" fill="#6b341e" />
        <rect x="13" y="11" width="4" height="1" fill="#9c5130" />

        {/* Expressive GBA eyes with eyelashes & rosy cheeks */}
        <rect x="11" y="14" width="3" height="1" fill="#1b202b" />
        <rect x="12" y="15" width="2" height="3" fill="#1b202b" />
        <rect x="12" y="15" width="1" height="1" fill="#ffffff" />
        <rect x="12" y="17" width="2" height="1" fill="#2d7a5e" />

        <rect x="17" y="14" width="3" height="1" fill="#1b202b" />
        <rect x="17" y="15" width="2" height="3" fill="#1b202b" />
        <rect x="17" y="15" width="1" height="1" fill="#ffffff" />
        <rect x="17" y="17" width="2" height="1" fill="#2d7a5e" />

        {/* Rosy cheeks & smile */}
        <rect x="10" y="17" width="2" height="1" fill="#f5989d" />
        <rect x="19" y="17" width="2" height="1" fill="#f5989d" />
        <rect x="14" y="19" width="3" height="1" fill="#b85d4b" />
      </svg>
    );
  }

  // Boy player pixel portrait
  return (
    <svg
      viewBox="0 0 32 32"
      shapeRendering="crispEdges"
      className={className}
      role="img"
      aria-label="Boy player pixel portrait"
    >
      {/* Warm Chessoto sky & subtle checkered corner backdrop */}
      <rect width="32" height="32" fill="#dcebf7" />
      <rect x="0" y="0" width="4" height="4" fill="#c7dced" />
      <rect x="4" y="4" width="4" height="4" fill="#c7dced" />
      <rect x="28" y="0" width="4" height="4" fill="#c7dced" />
      <rect x="24" y="4" width="4" height="4" fill="#c7dced" />
      <rect x="0" y="24" width="32" height="8" fill="#c5dec9" />

      {/* Adventure backpack peeking behind shoulders */}
      <rect x="6" y="22" width="20" height="10" fill="#1b202b" />
      <rect x="7" y="23" width="18" height="9" fill="#5e7a48" />

      {/* Royal blue Chessoto jacket & white tee */}
      <rect x="8" y="22" width="16" height="10" fill="#1b202b" />
      <rect x="9" y="23" width="14" height="9" fill="#2864c7" />
      <rect x="9" y="29" width="14" height="3" fill="#1c4791" />
      {/* Jacket collar & golden chess trim */}
      <rect x="13" y="23" width="6" height="9" fill="#f8fafc" />
      <rect x="12" y="23" width="1" height="9" fill="#facc15" />
      <rect x="19" y="23" width="1" height="9" fill="#facc15" />
      <rect x="15" y="25" width="2" height="2" fill="#d93838" />

      {/* Neck */}
      <rect x="14" y="20" width="4" height="3" fill="#e0aa84" />

      {/* Head outline & spiky chestnut hair tufts */}
      <rect x="9" y="9" width="14" height="12" fill="#1b202b" />
      <rect x="8" y="10" width="3" height="6" fill="#1b202b" />
      <rect x="21" y="10" width="3" height="6" fill="#1b202b" />
      <rect x="9" y="11" width="2" height="4" fill="#4a2b19" />
      <rect x="21" y="11" width="2" height="4" fill="#4a2b19" />

      {/* Face */}
      <rect x="10" y="11" width="12" height="9" fill="#fcd5b0" />
      <rect x="11" y="19" width="10" height="1" fill="#ebb78e" />

      {/* Spiky bangs under cap visor */}
      <rect x="10" y="10" width="12" height="2" fill="#4a2b19" />
      <rect x="11" y="12" width="2" height="1" fill="#4a2b19" />
      <rect x="15" y="12" width="2" height="1" fill="#4a2b19" />
      <rect x="19" y="12" width="2" height="1" fill="#4a2b19" />
      <rect x="12" y="11" width="3" height="1" fill="#73452a" />

      {/* Crimson & white Chessoto trainer cap with visor */}
      <rect x="8" y="3" width="16" height="8" fill="#1b202b" />
      <rect x="6" y="8" width="20" height="3" fill="#1b202b" />
      <rect x="9" y="4" width="14" height="5" fill="#d93636" />
      <rect x="11" y="4" width="8" height="2" fill="#f76363" />
      {/* White front cap panel + gold knight/pawn crest */}
      <rect x="12" y="5" width="8" height="4" fill="#f8fafc" />
      <rect x="15" y="6" width="2" height="2" fill="#eab308" />
      {/* Red visor brim */}
      <rect x="7" y="9" width="18" height="1" fill="#b32424" />
      <rect x="9" y="8" width="14" height="1" fill="#d93636" />

      {/* Expressive GBA eyes & grin */}
      <rect x="12" y="14" width="2" height="3" fill="#1b202b" />
      <rect x="12" y="14" width="1" height="1" fill="#ffffff" />
      <rect x="18" y="14" width="2" height="3" fill="#1b202b" />
      <rect x="18" y="14" width="1" height="1" fill="#ffffff" />
      {/* Smile */}
      <rect x="14" y="18" width="4" height="1" fill="#a85543" />
    </svg>
  );
};

/**
 * Handcrafted 32-bit GBA-style Pixel Bust Portrait of Professor Rook,
 * Chessoto's Chess Researcher & Keeper of the Grand Chess Archive.
 */
export const ProfessorRookPortrait: React.FC<{
  className?: string;
}> = ({ className = 'w-full h-full' }) => {
  return (
    <svg
      viewBox="0 0 32 32"
      shapeRendering="crispEdges"
      className={className}
      role="img"
      aria-label="Professor Rook pixel portrait"
    >
      {/* Warm study-hall sky & checkered studio corners */}
      <rect width="32" height="32" fill="#e6efe9" />
      <rect x="0" y="0" width="4" height="4" fill="#d3e3d9" />
      <rect x="4" y="4" width="4" height="4" fill="#d3e3d9" />
      <rect x="28" y="0" width="4" height="4" fill="#d3e3d9" />
      <rect x="24" y="4" width="4" height="4" fill="#d3e3d9" />
      <rect x="0" y="24" width="32" height="8" fill="#cde0d4" />

      {/* Lab coat shoulders & silhouette */}
      <rect x="5" y="21" width="20" height="11" fill="#1b202b" />
      <rect x="6" y="22" width="18" height="10" fill="#f1f5f9" />
      <rect x="6" y="28" width="18" height="4" fill="#cbd5e1" />
      {/* Lapel creases */}
      <rect x="10" y="22" width="1" height="9" fill="#94a3b8" />
      <rect x="19" y="22" width="1" height="9" fill="#94a3b8" />

      {/* Burgundy scholar vest & crisp white shirt collar + crimson tie */}
      <rect x="11" y="22" width="8" height="10" fill="#7f1d1d" />
      <rect x="12" y="22" width="6" height="4" fill="#ffffff" />
      <rect x="14" y="23" width="2" height="8" fill="#b91c1c" />
      <rect x="14" y="23" width="2" height="2" fill="#dc2626" />
      {/* Gold lapel rook pin */}
      <rect x="8" y="25" width="2" height="2" fill="#eab308" />

      {/* Neck */}
      <rect x="13" y="19" width="4" height="3" fill="#dda87e" />

      {/* Distinguished swept silver hair */}
      <rect x="8" y="4" width="14" height="14" fill="#1b202b" />
      <rect x="7" y="7" width="16" height="9" fill="#1b202b" />
      <rect x="9" y="5" width="12" height="5" fill="#cbd5e1" />
      <rect x="10" y="5" width="8" height="2" fill="#f8fafc" />
      <rect x="8" y="8" width="2" height="6" fill="#cbd5e1" />
      <rect x="20" y="8" width="2" height="6" fill="#cbd5e1" />
      <rect x="8" y="8" width="1" height="3" fill="#f8fafc" />
      <rect x="21" y="8" width="1" height="3" fill="#f8fafc" />

      {/* Warm professor face */}
      <rect x="10" y="9" width="10" height="11" fill="#f2c69c" />
      <rect x="11" y="19" width="8" height="1" fill="#dda87e" />
      {/* Silver forehead tufts */}
      <rect x="10" y="8" width="10" height="2" fill="#cbd5e1" />
      <rect x="11" y="9" width="2" height="1" fill="#e2e8f0" />
      <rect x="17" y="9" width="2" height="1" fill="#e2e8f0" />

      {/* Bushy silver eyebrows */}
      <rect x="11" y="11" width="3" height="1" fill="#94a3b8" />
      <rect x="16" y="11" width="3" height="1" fill="#94a3b8" />

      {/* Wire-rimmed spectacles & warm eyes */}
      <rect x="10" y="12" width="4" height="4" fill="#334155" />
      <rect x="16" y="12" width="4" height="4" fill="#334155" />
      <rect x="14" y="13" width="2" height="1" fill="#334155" />
      <rect x="11" y="13" width="2" height="2" fill="#e0f2fe" />
      <rect x="17" y="13" width="2" height="2" fill="#e0f2fe" />
      <rect x="12" y="13" width="1" height="2" fill="#1b202b" />
      <rect x="17" y="13" width="1" height="2" fill="#1b202b" />

      {/* Distinguished silver mustache & warm welcoming smile */}
      <rect x="12" y="16" width="6" height="2" fill="#cbd5e1" />
      <rect x="13" y="16" width="4" height="1" fill="#f8fafc" />
      <rect x="13" y="18" width="4" height="1" fill="#9e4d3b" />

      {/* Iconic Wooden Chess Rook held up on the right! */}
      <rect x="23" y="14" width="7" height="12" fill="#1b202b" />
      {/* Rook battlements */}
      <rect x="24" y="15" width="1" height="2" fill="#fde68a" />
      <rect x="26" y="15" width="1" height="2" fill="#fde68a" />
      <rect x="28" y="15" width="1" height="2" fill="#fde68a" />
      <rect x="24" y="17" width="5" height="1" fill="#eab308" />
      {/* Rook tower & base */}
      <rect x="25" y="18" width="3" height="5" fill="#f5c76b" />
      <rect x="25" y="18" width="1" height="5" fill="#fef08a" />
      <rect x="24" y="23" width="5" height="2" fill="#d97706" />
      {/* Hand holding rook base */}
      <rect x="23" y="25" width="6" height="3" fill="#1b202b" />
      <rect x="24" y="26" width="4" height="2" fill="#f2c69c" />
    </svg>
  );
};

/**
 * Handcrafted 24x24 Chessoto-themed pixel-art inventory item icons.
 * Drawn directly in SVG pixel geometry with crisp dark outlines and Chessoto motifs.
 */
export const ChessotoItemArt: React.FC<{
  itemId: ItemId;
  className?: string;
}> = ({ itemId, className = 'w-12 h-12' }) => {
  switch (itemId) {
    case 'blunder_juice':
      return (
        <svg
          viewBox="0 0 24 24"
          shapeRendering="crispEdges"
          className={className}
          role="img"
          aria-label="Blunder Juice"
        >
          {/* Fizzy citrus sparkles above can */}
          <rect x="14" y="1" width="2" height="2" fill="#fbbf24" />
          <rect x="11" y="2" width="1" height="1" fill="#fef08a" />
          <rect x="16" y="3" width="1" height="1" fill="#f97316" />

          {/* Can outline */}
          <rect x="7" y="4" width="10" height="17" fill="#1b202b" />
          <rect x="6" y="6" width="12" height="13" fill="#1b202b" />
          {/* Silver top rim & pull tab */}
          <rect x="8" y="5" width="8" height="2" fill="#cbd5e1" />
          <rect x="9" y="5" width="4" height="1" fill="#f8fafc" />
          <rect x="13" y="5" width="2" height="1" fill="#475569" />
          {/* Frosty citrus-amber body */}
          <rect x="7" y="7" width="10" height="12" fill="#f59e0b" />
          <rect x="8" y="7" width="2" height="12" fill="#fde047" />
          <rect x="15" y="7" width="2" height="12" fill="#c2590c" />
          {/* Chessoto royal-blue band */}
          <rect x="7" y="10" width="10" height="6" fill="#1e40af" />
          <rect x="7" y="10" width="10" height="1" fill="#60a5fa" />
          <rect x="7" y="15" width="10" height="1" fill="#172554" />
          {/* Mini golden chess Knight silhouette */}
          <rect x="11" y="11" width="3" height="1" fill="#fef08a" />
          <rect x="10" y="12" width="4" height="1" fill="#facc15" />
          <rect x="11" y="13" width="3" height="1" fill="#facc15" />
          <rect x="10" y="14" width="4" height="1" fill="#eab308" />
          {/* Silver base rim */}
          <rect x="8" y="19" width="8" height="1" fill="#94a3b8" />
        </svg>
      );

    case 'white_bracelet':
      return (
        <svg
          viewBox="0 0 24 24"
          shapeRendering="crispEdges"
          className={className}
          role="img"
          aria-label="White Bracelet"
        >
          {/* Band outer silhouette */}
          <rect x="4" y="8" width="16" height="9" fill="#1b202b" />
          <rect x="6" y="7" width="12" height="11" fill="#1b202b" />
          {/* Inner opening */}
          <rect x="7" y="9" width="10" height="3" fill="#2c374b" />
          <rect x="8" y="10" width="8" height="2" fill="#18202c" />
          {/* Ivory-white woven band + gold trim */}
          <rect x="6" y="8" width="12" height="1" fill="#eab308" />
          <rect x="5" y="9" width="2" height="6" fill="#f8fafc" />
          <rect x="17" y="9" width="2" height="6" fill="#e2e8f0" />
          <rect x="5" y="12" width="14" height="4" fill="#f8fafc" />
          <rect x="6" y="15" width="12" height="1" fill="#cbd5e1" />
          <rect x="6" y="16" width="12" height="1" fill="#d99b1e" />
          {/* Woven highlight ticks */}
          <rect x="7" y="13" width="1" height="1" fill="#dbe3ee" />
          <rect x="16" y="13" width="1" height="1" fill="#dbe3ee" />
          {/* Miniature White King Crown Clasp */}
          <rect x="10" y="11" width="4" height="5" fill="#1b202b" />
          <rect x="11" y="10" width="2" height="1" fill="#eab308" />
          <rect x="11" y="12" width="2" height="3" fill="#ffffff" />
          <rect x="10" y="12" width="1" height="2" fill="#facc15" />
          <rect x="13" y="12" width="1" height="2" fill="#facc15" />
        </svg>
      );

    case 'black_bracelet':
      return (
        <svg
          viewBox="0 0 24 24"
          shapeRendering="crispEdges"
          className={className}
          role="img"
          aria-label="Black Bracelet"
        >
          {/* Band outer silhouette */}
          <rect x="4" y="8" width="16" height="9" fill="#0f141e" />
          <rect x="6" y="7" width="12" height="11" fill="#0f141e" />
          {/* Inner opening */}
          <rect x="7" y="9" width="10" height="3" fill="#475569" />
          <rect x="8" y="10" width="8" height="2" fill="#1e293b" />
          {/* Obsidian woven band + silver trim */}
          <rect x="6" y="8" width="12" height="1" fill="#cbd5e1" />
          <rect x="5" y="9" width="2" height="6" fill="#273043" />
          <rect x="17" y="9" width="2" height="6" fill="#1e2536" />
          <rect x="5" y="12" width="14" height="4" fill="#273043" />
          <rect x="6" y="13" width="12" height="2" fill="#334155" />
          <rect x="6" y="16" width="12" height="1" fill="#94a3b8" />
          {/* Miniature Black Rook Crest Clasp */}
          <rect x="10" y="11" width="4" height="5" fill="#cbd5e1" />
          <rect x="10" y="11" width="1" height="1" fill="#0f141e" />
          <rect x="12" y="11" width="1" height="1" fill="#0f141e" />
          <rect x="11" y="12" width="2" height="3" fill="#0f141e" />
        </svg>
      );

    case 'opening_page':
      return (
        <svg
          viewBox="0 0 24 24"
          shapeRendering="crispEdges"
          className={className}
          role="img"
          aria-label="Opening Page"
        >
          {/* Parchment sheet outline & folded corner */}
          <rect x="4" y="2" width="14" height="20" fill="#1b202b" />
          <rect x="4" y="5" width="16" height="17" fill="#1b202b" />
          <rect x="5" y="3" width="12" height="18" fill="#fbf4df" />
          <rect x="5" y="6" width="14" height="15" fill="#fbf4df" />
          {/* Folded top-right dog-ear */}
          <rect x="16" y="3" width="3" height="3" fill="#d9c698" />
          <rect x="17" y="3" width="2" height="2" fill="#1b202b" />
          <rect x="16" y="5" width="3" height="1" fill="#b89f6b" />
          {/* Mini 2x2 chess diagram printed on page */}
          <rect x="7" y="6" width="8" height="8" fill="#2b2016" />
          <rect x="8" y="7" width="3" height="3" fill="#f5e6c8" />
          <rect x="11" y="7" width="3" height="3" fill="#4f7a53" />
          <rect x="8" y="10" width="3" height="3" fill="#4f7a53" />
          <rect x="11" y="10" width="3" height="3" fill="#f5e6c8" />
          {/* Notation lines & golden shimmer */}
          <rect x="7" y="16" width="10" height="1" fill="#8b693c" />
          <rect x="7" y="18" width="7" height="1" fill="#8b693c" />
          <rect x="18" y="14" width="2" height="2" fill="#facc15" />
          <rect x="19" y="13" width="1" height="1" fill="#fef08a" />
        </svg>
      );

    case 'tactics_book':
      return (
        <svg
          viewBox="0 0 24 24"
          shapeRendering="crispEdges"
          className={className}
          role="img"
          aria-label="Tactics Handbook"
        >
          <rect x="4" y="4" width="15" height="16" fill="#1b202b" />
          <rect x="6" y="3" width="14" height="16" fill="#1b202b" />
          {/* Crimson hardcover */}
          <rect x="5" y="5" width="2" height="14" fill="#7f1d1d" />
          <rect x="7" y="4" width="12" height="13" fill="#b91c1c" />
          <rect x="8" y="5" width="10" height="11" fill="#dc2626" />
          {/* Gold Knight emblem */}
          <rect x="9" y="6" width="8" height="1" fill="#fde047" />
          <rect x="11" y="8" width="4" height="1" fill="#fef08a" />
          <rect x="10" y="9" width="5" height="2" fill="#facc15" />
          <rect x="12" y="11" width="3" height="2" fill="#eab308" />
          <rect x="10" y="13" width="6" height="1" fill="#facc15" />
          {/* Cream pages & gold bookmark */}
          <rect x="6" y="17" width="13" height="2" fill="#f5ecd6" />
          <rect x="6" y="18" width="13" height="1" fill="#d9cca9" />
          <rect x="9" y="17" width="3" height="5" fill="#1b202b" />
          <rect x="10" y="17" width="1" height="4" fill="#facc15" />
        </svg>
      );

    case 'puzzle_book':
      return (
        <svg
          viewBox="0 0 24 24"
          shapeRendering="crispEdges"
          className={className}
          role="img"
          aria-label="Pocket Puzzle Book"
        >
          <rect x="4" y="4" width="15" height="16" fill="#1b202b" />
          <rect x="6" y="3" width="14" height="16" fill="#1b202b" />
          {/* Royal blue hardcover */}
          <rect x="5" y="5" width="2" height="14" fill="#1e3a8a" />
          <rect x="7" y="4" width="12" height="13" fill="#2563eb" />
          <rect x="8" y="5" width="10" height="11" fill="#3b82f6" />
          {/* Gold '?' Puzzle crest */}
          <rect x="9" y="6" width="8" height="1" fill="#fde047" />
          <rect x="11" y="8" width="4" height="1" fill="#fef08a" />
          <rect x="14" y="9" width="1" height="1" fill="#facc15" />
          <rect x="12" y="10" width="2" height="1" fill="#facc15" />
          <rect x="12" y="11" width="1" height="1" fill="#eab308" />
          <rect x="12" y="13" width="1" height="1" fill="#fef08a" />
          {/* Cream pages & amber bookmark */}
          <rect x="6" y="17" width="13" height="2" fill="#f5ecd6" />
          <rect x="6" y="18" width="13" height="1" fill="#d9cca9" />
          <rect x="9" y="17" width="3" height="5" fill="#1b202b" />
          <rect x="10" y="17" width="1" height="4" fill="#f59e0b" />
        </svg>
      );

    case 'endgame_book':
    case 'chess_book':
      return (
        <svg
          viewBox="0 0 24 24"
          shapeRendering="crispEdges"
          className={className}
          role="img"
          aria-label={itemId === 'endgame_book' ? 'Endgame Manual' : 'Pocket Strategy Book'}
        >
          {/* Book cover shadow & outline */}
          <rect x="4" y="4" width="15" height="16" fill="#1b202b" />
          <rect x="6" y="3" width="14" height="16" fill="#1b202b" />
          {/* Spine & Forest-green Chessoto hardcover */}
          <rect x="5" y="5" width="2" height="14" fill="#185432" />
          <rect x="7" y="4" width="12" height="13" fill="#257a49" />
          <rect x="8" y="5" width="10" height="11" fill="#2f9459" />
          {/* Gold border & Rook/Pawn emblem */}
          <rect x="9" y="6" width="8" height="1" fill="#facc15" />
          <rect x="10" y="8" width="1" height="2" fill="#fef08a" />
          <rect x="12" y="8" width="2" height="2" fill="#fef08a" />
          <rect x="15" y="8" width="1" height="2" fill="#fef08a" />
          <rect x="11" y="10" width="4" height="3" fill="#facc15" />
          <rect x="10" y="13" width="6" height="1" fill="#eab308" />
          {/* Stacked cream pages */}
          <rect x="6" y="17" width="13" height="2" fill="#f5ecd6" />
          <rect x="6" y="18" width="13" height="1" fill="#d9cca9" />
          {/* Crimson bookmark ribbon */}
          <rect x="9" y="17" width="3" height="5" fill="#1b202b" />
          <rect x="10" y="17" width="1" height="4" fill="#e03131" />
        </svg>
      );

    case 'lucky_ring':
      return (
        <svg
          viewBox="0 0 24 24"
          shapeRendering="crispEdges"
          className={className}
          role="img"
          aria-label="Lucky Ring"
        >
          {/* Ring hoop outline */}
          <rect x="6" y="10" width="12" height="10" fill="#1b202b" />
          <rect x="5" y="12" width="14" height="6" fill="#1b202b" />
          {/* Gold band */}
          <rect x="7" y="11" width="10" height="8" fill="#d99b1e" />
          <rect x="6" y="13" width="12" height="4" fill="#facc15" />
          <rect x="8" y="17" width="8" height="1" fill="#fef08a" />
          {/* Inner ring cutout */}
          <rect x="9" y="13" width="6" height="4" fill="#1b202b" />
          <rect x="10" y="14" width="4" height="2" fill="#eef4fa" />
          {/* Signet bezel with sculpted Knight crest */}
          <rect x="7" y="4" width="10" height="9" fill="#1b202b" />
          <rect x="8" y="5" width="8" height="7" fill="#eab308" />
          <rect x="9" y="6" width="6" height="5" fill="#925e0e" />
          {/* Knight silhouette inside signet */}
          <rect x="11" y="6" width="3" height="1" fill="#fef08a" />
          <rect x="10" y="7" width="4" height="2" fill="#fde047" />
          <rect x="11" y="9" width="2" height="1" fill="#facc15" />
          <rect x="10" y="10" width="4" height="1" fill="#fef08a" />
          {/* Twinkling lucky sparkle */}
          <rect x="18" y="3" width="1" height="3" fill="#ffffff" />
          <rect x="17" y="4" width="3" height="1" fill="#fef08a" />
        </svg>
      );

    case 'pocket_chess_set':
      return (
        <svg
          viewBox="0 0 24 24"
          shapeRendering="crispEdges"
          className={className}
          role="img"
          aria-label="Dad's Travel Chess Set"
        >
          {/* Walnut folding case */}
          <rect x="2" y="5" width="20" height="15" fill="#1b202b" />
          <rect x="3" y="6" width="18" height="13" fill="#6b3e22" />
          <rect x="4" y="7" width="16" height="11" fill="#4a2915" />
          {/* Mini 4x4 Checkered Board */}
          <rect x="4" y="7" width="4" height="3" fill="#f5e6c8" />
          <rect x="8" y="7" width="4" height="3" fill="#4f7a53" />
          <rect x="12" y="7" width="4" height="3" fill="#f5e6c8" />
          <rect x="16" y="7" width="4" height="3" fill="#4f7a53" />

          <rect x="4" y="10" width="4" height="2" fill="#4f7a53" />
          <rect x="8" y="10" width="4" height="2" fill="#f5e6c8" />
          <rect x="12" y="10" width="4" height="2" fill="#4f7a53" />
          <rect x="16" y="10" width="4" height="2" fill="#f5e6c8" />

          {/* Center fold hinge */}
          <rect x="3" y="12" width="18" height="1" fill="#2b180c" />
          <rect x="10" y="12" width="4" height="1" fill="#eab308" />

          <rect x="4" y="13" width="4" height="2" fill="#f5e6c8" />
          <rect x="8" y="13" width="4" height="2" fill="#4f7a53" />
          <rect x="12" y="13" width="4" height="2" fill="#f5e6c8" />
          <rect x="16" y="13" width="4" height="2" fill="#4f7a53" />

          <rect x="4" y="15" width="4" height="3" fill="#4f7a53" />
          <rect x="8" y="15" width="4" height="3" fill="#f5e6c8" />
          <rect x="12" y="15" width="4" height="3" fill="#4f7a53" />
          <rect x="16" y="15" width="4" height="3" fill="#f5e6c8" />

          {/* Mini dark pieces on back rank */}
          <rect x="5" y="6" width="2" height="3" fill="#1e2430" />
          <rect x="9" y="5" width="2" height="4" fill="#1e2430" />
          <rect x="13" y="6" width="2" height="3" fill="#1e2430" />
          <rect x="17" y="6" width="2" height="3" fill="#1e2430" />
          {/* Mini ivory pieces on front rank */}
          <rect x="5" y="14" width="2" height="3" fill="#ffffff" />
          <rect x="9" y="13" width="2" height="4" fill="#ffffff" />
          <rect x="13" y="14" width="2" height="3" fill="#ffffff" />
          <rect x="17" y="14" width="2" height="3" fill="#ffffff" />
          {/* Brass front latch */}
          <rect x="10" y="18" width="4" height="2" fill="#facc15" />
        </svg>
      );
  }
};

/**
 * Handcrafted Chessoto-themed Blunder Juice Commercial / Billboard / Poster / Cooler Art.
 * Built entirely from crisp pixel-grid SVG art with real Chessoto world lore.
 */
export const BlunderJuiceAdArt: React.FC<{
  variant: BlunderAdVariant;
}> = ({ variant }) => {
  const isTv = variant === 'tv';
  const isCooler = variant === 'cooler';

  return (
    <div
      className={`border-4 shadow-[4px_4px_0_rgba(0,0,0,0.65)] p-1.5 ${
        isTv
          ? 'bg-[#3b281c] border-[#1f130c]'
          : variant === 'club_poster'
            ? 'bg-[#254d32] border-[#facc15]'
            : 'bg-[#1b2840] border-[#f5c76b]'
      }`}
    >
      <div className="relative w-full aspect-[16/10] overflow-hidden border-2 border-[#0e1420] bg-[#163466]">
        <svg
          viewBox="0 0 160 100"
          shapeRendering="crispEdges"
          className="w-full h-full block"
          role="img"
          aria-label="Chessoto Blunder Juice Advertisement"
        >
          {/* Royal-blue & sunlit-gold sunburst background */}
          <rect width="160" height="100" fill="#1b438a" />
          <polygon points="80,50 0,0 28,0" fill="#285cb5" />
          <polygon points="80,50 56,0 84,0" fill="#facc15" opacity="0.22" />
          <polygon points="80,50 112,0 140,0" fill="#285cb5" />
          <polygon points="80,50 160,12 160,38" fill="#facc15" opacity="0.22" />
          <polygon points="80,50 0,24 0,52" fill="#facc15" opacity="0.22" />
          <polygon points="80,50 160,55 160,74" fill="#285cb5" />
          <polygon points="80,50 0,62 0,76" fill="#285cb5" />

          {/* Checkered Chessoto horizon floor */}
          <rect x="0" y="74" width="160" height="26" fill="#f6eed8" />
          {Array.from({ length: 10 }).map((_, col) => (
            <React.Fragment key={col}>
              <rect
                x={col * 16}
                y={74}
                width={16}
                height={8}
                fill={col % 2 === 0 ? '#24354f' : '#f6eed8'}
              />
              <rect
                x={col * 16}
                y={82}
                width={16}
                height={9}
                fill={col % 2 === 1 ? '#24354f' : '#f6eed8'}
              />
              <rect
                x={col * 16}
                y={91}
                width={16}
                height={9}
                fill={col % 2 === 0 ? '#24354f' : '#f6eed8'}
              />
            </React.Fragment>
          ))}

          {/* Top Banner Plate */}
          <rect x="8" y="5" width="144" height="19" fill="#141c2c" />
          <rect x="10" y="7" width="140" height="15" fill="#f59e0b" />
          <rect x="10" y="7" width="140" height="3" fill="#fef08a" />
          <rect x="10" y="19" width="140" height="3" fill="#b45309" />

          {/* Center Artwork: Cooler Shelf OR Heroic Splashing Blunder Juice Can */}
          {isCooler ? (
            <g>
              {/* Glass cooler shelves with 3 flavors */}
              <rect x="18" y="29" width="124" height="44" fill="#102033" />
              <rect x="20" y="31" width="120" height="40" fill="#a5d8f3" />
              <rect x="20" y="50" width="120" height="3" fill="#3b536e" />
              {[
                { x: 30, body: '#f59e0b', hi: '#fde047' },
                { x: 54, body: '#f59e0b', hi: '#fde047' },
                { x: 78, body: '#db2777', hi: '#f9a8d4' },
                { x: 102, body: '#10b981', hi: '#86efac' },
                { x: 122, body: '#f59e0b', hi: '#fde047' },
              ].map((can, idx) => (
                <g key={idx}>
                  <rect x={can.x} y={34} width={14} height={16} fill="#1b202b" />
                  <rect x={can.x + 1} y={35} width={12} height={2} fill="#e2e8f0" />
                  <rect x={can.x + 1} y={37} width={12} height={12} fill={can.body} />
                  <rect x={can.x + 2} y={37} width={3} height={12} fill={can.hi} />
                  <rect x={can.x + 1} y={41} width={12} height={4} fill="#1e3a8a" />
                  <rect x={can.x + 6} y={42} width={3} height={2} fill="#facc15" />

                  <rect x={can.x} y={54} width={14} height={16} fill="#1b202b" />
                  <rect x={can.x + 1} y={55} width={12} height={2} fill="#e2e8f0" />
                  <rect x={can.x + 1} y={57} width={12} height={12} fill={can.body} />
                  <rect x={can.x + 2} y={57} width={3} height={12} fill={can.hi} />
                  <rect x={can.x + 1} y={61} width={12} height={4} fill="#1e3a8a" />
                  <rect x={can.x + 6} y={62} width={3} height={2} fill="#facc15" />
                </g>
              ))}
              {/* Frosty glass sheen */}
              <polygon points="24,31 38,31 28,71 20,71" fill="#ffffff" opacity="0.28" />
            </g>
          ) : (
            <g>
              {/* Citrus splash glow behind can */}
              <rect x="44" y="58" width="72" height="18" fill="#fde047" opacity="0.35" />
              <rect x="34" y="48" width="6" height="6" fill="#fef08a" />
              <rect x="118" y="42" width="6" height="6" fill="#fef08a" />
              <rect x="42" y="34" width="4" height="4" fill="#fb923c" />
              <rect x="114" y="60" width="5" height="5" fill="#fb923c" />
              <rect x="26" y="60" width="4" height="4" fill="#ffffff" />
              <rect x="128" y="52" width="4" height="4" fill="#ffffff" />

              {/* Left Knight Pawn Mascot */}
              <rect x="20" y="56" width="14" height="20" fill="#1b202b" />
              <rect x="22" y="58" width="10" height="6" fill="#f8fafc" />
              <rect x="24" y="64" width="6" height="6" fill="#e2e8f0" />
              <rect x="21" y="70" width="12" height="4" fill="#cbd5e1" />
              <rect x="24" y="60" width="2" height="2" fill="#1b202b" />
              <rect x="28" y="60" width="2" height="2" fill="#1b202b" />

              {/* Heroic Center Blunder Juice Can */}
              <rect x="61" y="29" width="38" height="48" fill="#141c2c" />
              <rect x="59" y="33" width="42" height="40" fill="#141c2c" />
              {/* Silver top lid */}
              <rect x="63" y="31" width="34" height="4" fill="#cbd5e1" />
              <rect x="66" y="31" width="16" height="2" fill="#f8fafc" />
              <rect x="82" y="32" width="6" height="2" fill="#475569" />
              {/* Citrus amber body */}
              <rect x="61" y="35" width="38" height="36" fill="#f59e0b" />
              <rect x="63" y="35" width="7" height="36" fill="#fde047" />
              <rect x="91" y="35" width="8" height="36" fill="#c2590c" />
              {/* Royal-blue Chessoto crest band */}
              <rect x="61" y="45" width="38" height="17" fill="#1d4ed8" />
              <rect x="61" y="45" width="38" height="2" fill="#93c5fd" />
              <rect x="61" y="60" width="38" height="2" fill="#172554" />
              {/* Golden Knight Emblem on Can */}
              <rect x="75" y="48" width="9" height="2" fill="#fef08a" />
              <rect x="73" y="50" width="12" height="3" fill="#facc15" />
              <rect x="76" y="53" width="9" height="3" fill="#facc15" />
              <rect x="73" y="56" width="13" height="3" fill="#eab308" />
              <rect x="77" y="50" width="2" height="1" fill="#1b202b" />
              {/* Silver bottom rim */}
              <rect x="63" y="71" width="34" height="4" fill="#94a3b8" />

              {/* Right Badge Seal ("100% LEGAL") */}
              <rect x="115" y="32" width="34" height="24" fill="#141c2c" />
              <rect x="117" y="34" width="30" height="20" fill="#2e965b" />
              <rect x="117" y="34" width="30" height="3" fill="#6ee7b7" />
            </g>
          )}

          {/* Subtle CRT scanlines when viewed on Living Room TV */}
          {isTv &&
            Array.from({ length: 25 }).map((_, i) => (
              <rect
                key={i}
                x="0"
                y={i * 4}
                width="160"
                height="1"
                fill="#000000"
                opacity="0.16"
              />
            ))}
        </svg>

        {/* Crisp Pixel Typography Overlays (100% Chessoto Lore) */}
        <div className="pointer-events-none absolute inset-x-0 top-[7%] text-center font-display text-[11px] sm:text-xs font-bold tracking-wider text-[#1e120a] drop-shadow-[0_1px_0_#fef08a]">
          BLUNDER JUICE
        </div>

        {!isCooler && (
          <div className="pointer-events-none absolute right-[8.5%] top-[36%] w-[18%] text-center font-display text-[7px] sm:text-[8px] leading-tight text-white">
            100%
            <br />
            LEGAL
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-2 bottom-1 bg-[#141c2c]/90 border border-[#f5c76b] px-2 py-0.5 flex items-center justify-between font-display text-[7px] sm:text-[8px] text-[#ffe082]">
          <span>
            {isTv
              ? 'CH-04 CHESSOTO TV'
              : variant === 'club_poster'
                ? 'PAWN VALLEY CHESS CLUB'
                : isCooler
                  ? 'CITRUS · BERRY · MINT'
                  : 'OFFICIAL DRINK OF CHESSOTO'}
          </span>
          <span className="text-[#86efac]">$45 AT BARNABY&apos;S</span>
        </div>
      </div>
    </div>
  );
};
