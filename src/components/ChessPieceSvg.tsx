import React from 'react';

interface ChessPieceSvgProps {
  type: 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
  color: 'w' | 'b';
  className?: string;
}

/**
 * Handcrafted 16x16 pixel-art chess pieces matching Chessoto's FireRed/LeafGreen GBA aesthetic.
 * Each piece uses a 1-character pixel matrix with 5-tone shading:
 *   '.' transparent
 *   'O' crisp dark outline
 *   'H' specular highlight
 *   'M' main body tone
 *   'S' deep shadow tone
 *   'G' subtle gold/silver royal trim
 */
const PIECE_GRIDS: Record<'p' | 'n' | 'b' | 'r' | 'q' | 'k', string[]> = {
  p: [
    '................',
    '................',
    '......OOOO......',
    '.....OHMMMO.....',
    '.....OHMMSO.....',
    '.....OMMSSO.....',
    '......OOOO......',
    '.....OHMMSO.....',
    '......OOOO......',
    '.....OHMMSO.....',
    '.....OMMSSO.....',
    '....OHMMMSSO....',
    '...OHMMMMMSSO...',
    '...OSSSSSSSSO...',
    '...OOOOOOOOOO...',
    '................',
  ],
  r: [
    '................',
    '..OOO..OO..OOO..',
    '..OHMOOHMOOHMO..',
    '..OHMMMMMMMMOO..',
    '..OOMMMMMMMSSO..',
    '...OOOOOOOOOO...',
    '....OHMMMMSSO...',
    '....OHMMMSSO....',
    '....OHMMMSSO....',
    '....OHMMMSSO....',
    '....OMMMMSSO....',
    '...OHMMMMMSSO...',
    '..OHMMMMMMMSSO..',
    '..OSSSSSSSSSSO..',
    '..OOOOOOOOOOOO..',
    '................',
  ],
  n: [
    '................',
    '.....OOOOO......',
    '....OHMMMOO.....',
    '...OHMMGMMMOO...',
    '..OHMOMMMMMMOO..',
    '.OHMMMMMMMSMMO..',
    '.OOMMOOOMMMSSO..',
    '..OOO..OHMMSSO..',
    '......OHMMMSSO..',
    '.....OHMMMMSSO..',
    '....OHMMMMMSSO..',
    '...OHMMMMMMSSO..',
    '..OHMMMMMMMSSO..',
    '..OSSSSSSSSSSO..',
    '..OOOOOOOOOOOO..',
    '................',
  ],
  b: [
    '................',
    '.......OO.......',
    '......OGGO......',
    '......OOOO......',
    '.....OHMMSO.....',
    '....OHMGMMOO....',
    '....OHGGMMSO....',
    '....OHMGMMOO....',
    '.....OMMSSO.....',
    '.....OOOOOO.....',
    '....OHMMMSSO....',
    '...OHMMMMMSSO...',
    '..OHMMMMMMMSSO..',
    '..OSSSSSSSSSSO..',
    '..OOOOOOOOOOOO..',
    '................',
  ],
  q: [
    '................',
    '.OO...OOOO...OO.',
    '.OGO.OOGGOO.OGO.',
    '..OO..OOOO..OO..',
    '..OHMOOHMOOHMO..',
    '..OHMMOHMMOMSO..',
    '...OHMMMMMSSO...',
    '...OHMGMMGSSO...',
    '....OHMMMMSSO...',
    '....OOOOOOOO....',
    '....OHMMMSSO....',
    '...OHMMMMMSSO...',
    '..OHMMMMMMMSSO..',
    '..OSSSSSSSSSSO..',
    '..OOOOOOOOOOOO..',
    '................',
  ],
  k: [
    '.......OO.......',
    '......OGGO......',
    '.....OGGGGO.....',
    '......OGGO......',
    '....OOOOOOOO....',
    '...OHMMGGMMOO...',
    '..OHMMMGMMMSSO..',
    '..OHMMMMMMMSSO..',
    '...OMMMMMMSSO...',
    '....OOOOOOOO....',
    '....OHMMMSSO....',
    '...OHMMMMMSSO...',
    '..OHMMMMMMMSSO..',
    '..OSSSSSSSSSSO..',
    '..OOOOOOOOOOOO..',
    '................',
  ],
};

const PALETTES = {
  w: {
    O: '#1c212b',
    H: '#ffffff',
    M: '#f7eed7',
    S: '#c7b593',
    G: '#f2b830',
  },
  b: {
    O: '#0b0e14',
    H: '#7185a6',
    M: '#333e54',
    S: '#1b2230',
    G: '#e0ad38',
  },
} as const;

export const ChessPieceSvg: React.FC<ChessPieceSvgProps> = ({
  type,
  color,
  className = 'w-full h-full',
}) => {
  const grid = PIECE_GRIDS[type];
  const palette = PALETTES[color];

  const rects: React.ReactNode[] = [];
  for (let y = 0; y < grid.length; y++) {
    const row = grid[y];
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      if (ch === '.') {
        x++;
        continue;
      }
      let w = 1;
      while (x + w < row.length && row[x + w] === ch) {
        w++;
      }
      const fill = palette[ch as keyof typeof palette];
      if (fill) {
        rects.push(<rect key={`${x}-${y}`} x={x} y={y} width={w} height={1} fill={fill} />);
      }
      x += w;
    }
  }

  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={`block ${className}`}
      aria-hidden="true"
    >
      {rects}
    </svg>
  );
};
