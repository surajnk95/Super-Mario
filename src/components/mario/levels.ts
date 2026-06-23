// Mario Game - Level definitions (rebuilt with consistent widths)
import { LevelData } from './types';

// Tile legend:
//   ' ' empty | '#' ground | 'B' brick | '?' question(coin) | 'M' question(mushroom)
//   '1' question(1up) | 'S' question(star) | 'X' hard stone
//   'P' pipe top | 'U' pipe body | 'C' coin | 'G' goomba | 'K' koopa | 'F' flagpole

type Grid = string[][];

function makeGrid(w: number, h: number, fill = ' '): Grid {
  const g: Grid = [];
  for (let r = 0; r < h; r++) {
    g.push(new Array(w).fill(fill));
  }
  return g;
}

function setRow(g: Grid, r: number, fill: string, overlays: { at: number; str: string }[] = []) {
  for (let c = 0; c < g[r].length; c++) g[r][c] = fill;
  for (const o of overlays) {
    for (let i = 0; i < o.str.length; i++) {
      const idx = o.at + i;
      if (idx >= 0 && idx < g[r].length) g[r][idx] = o.str[i];
    }
  }
}

function placePipe(g: Grid, c: number, topRow: number, bottomRow: number) {
  for (let r = topRow; r <= bottomRow; r++) {
    if (r === topRow) {
      g[r][c] = 'P'; g[r][c + 1] = 'P';
    } else {
      g[r][c] = 'U'; g[r][c + 1] = 'U';
    }
  }
}

function placeStairUp(g: Grid, startCol: number, height: number, bottomRow: number) {
  for (let i = 0; i < height; i++) {
    for (let j = 0; j <= i; j++) {
      const r = bottomRow - j;
      if (r >= 0 && r < g.length) g[r][startCol + i] = 'X';
    }
  }
}

function placeStairDown(g: Grid, startCol: number, height: number, bottomRow: number) {
  for (let i = 0; i < height; i++) {
    for (let j = 0; j <= (height - 1 - i); j++) {
      const r = bottomRow - j;
      if (r >= 0 && r < g.length) g[r][startCol + i] = 'X';
    }
  }
}

function placeFlag(g: Grid, c: number, topRow: number, bottomRow: number) {
  for (let r = topRow; r <= bottomRow; r++) g[r][c] = 'F';
}

function toTiles(g: Grid): string[] {
  return g.map((row) => row.join(''));
}

const H = 15;

function buildLevel1(): LevelData {
  const W = 220;
  const g = makeGrid(W, H);
  setRow(g, 14, '#');
  setRow(g, 13, '#', [
    { at: 69, str: '  ' },
    { at: 86, str: '  ' },
    { at: 153, str: '  ' },
  ]);
  setRow(g, 8, ' ', [
    { at: 16, str: '?' },
    { at: 20, str: 'B?BM' },
    { at: 78, str: 'BBBB' },
    { at: 94, str: '?' },
    { at: 109, str: 'BBBB' },
    { at: 129, str: '?B?B?B?' },
    { at: 170, str: 'B?B' },
  ]);
  setRow(g, 6, ' ', [
    { at: 22, str: 'C C' },
    { at: 80, str: 'C C' },
    { at: 130, str: 'C C C' },
  ]);
  for (const c of [28, 38, 46, 57]) placePipe(g, c, 10, 13);
  placeStairUp(g, 177, 4, 13);
  placeStairDown(g, 185, 4, 13);
  placeFlag(g, 200, 8, 13);

  return {
    name: 'WORLD 1-1',
    width: W,
    height: H,
    bg: 'overworld',
    tiles: toTiles(g),
    enemies: [
      { x: 22, y: 12, type: 'goomba' },
      { x: 40, y: 12, type: 'goomba' },
      { x: 51, y: 12, type: 'goomba' },
      { x: 53, y: 12, type: 'goomba' },
      { x: 80, y: 12, type: 'goomba' },
      { x: 82, y: 12, type: 'goomba' },
      { x: 98, y: 8, type: 'goomba' },
      { x: 112, y: 12, type: 'koopa' },
      { x: 124, y: 12, type: 'goomba' },
      { x: 138, y: 12, type: 'goomba' },
      { x: 165, y: 12, type: 'goomba' },
    ],
  };
}

function buildLevel2(): LevelData {
  const W = 220;
  const g = makeGrid(W, H);
  setRow(g, 14, '#');
  setRow(g, 13, '#', [
    { at: 25, str: '  ' },
    { at: 45, str: '  ' },
    { at: 75, str: '  ' },
    { at: 95, str: '  ' },
    { at: 125, str: '  ' },
    { at: 145, str: '  ' },
    { at: 175, str: '  ' },
  ]);
  setRow(g, 8, ' ', [
    { at: 15, str: '?B?B?' },
    { at: 35, str: 'BM' },
    { at: 45, str: 'BB' },
    { at: 60, str: 'BBBB' },
    { at: 75, str: 'BB?BB' },
    { at: 95, str: 'BB' },
    { at: 115, str: 'BB' },
    { at: 135, str: 'BBBBBB' },
    { at: 155, str: 'B?B' },
  ]);
  setRow(g, 6, ' ', [
    { at: 16, str: 'C C' },
    { at: 50, str: 'CC' },
    { at: 100, str: 'C C' },
    { at: 140, str: 'C C C' },
  ]);
  for (const c of [12, 30, 55, 70, 90, 110, 130, 150]) placePipe(g, c, 10, 13);
  placeStairUp(g, 180, 5, 13);
  placeStairDown(g, 190, 5, 13);
  placeFlag(g, 205, 8, 13);

  return {
    name: 'WORLD 1-2',
    width: W,
    height: H,
    bg: 'overworld',
    tiles: toTiles(g),
    enemies: [
      { x: 18, y: 12, type: 'goomba' },
      { x: 24, y: 12, type: 'goomba' },
      { x: 40, y: 12, type: 'koopa' },
      { x: 50, y: 12, type: 'goomba' },
      { x: 60, y: 12, type: 'goomba' },
      { x: 80, y: 12, type: 'goomba' },
      { x: 88, y: 12, type: 'koopa' },
      { x: 100, y: 12, type: 'goomba' },
      { x: 108, y: 12, type: 'goomba' },
      { x: 118, y: 12, type: 'goomba' },
      { x: 128, y: 12, type: 'koopa' },
      { x: 138, y: 12, type: 'goomba' },
      { x: 148, y: 12, type: 'goomba' },
      { x: 158, y: 12, type: 'goomba' },
      { x: 168, y: 12, type: 'goomba' },
    ],
  };
}

function buildLevel3(): LevelData {
  const W = 230;
  const g = makeGrid(W, H);
  setRow(g, 14, '#');
  setRow(g, 13, '#', [
    { at: 18, str: '  ' },
    { at: 38, str: '  ' },
    { at: 58, str: '  ' },
    { at: 78, str: '  ' },
    { at: 98, str: '  ' },
    { at: 118, str: '  ' },
    { at: 138, str: '  ' },
    { at: 158, str: '  ' },
    { at: 178, str: '  ' },
  ]);
  setRow(g, 8, ' ', [
    { at: 10, str: 'B?BM' },
    { at: 25, str: 'BB?B' },
    { at: 40, str: 'BBBB' },
    { at: 55, str: 'BBBBBB' },
    { at: 75, str: 'BB?BBB' },
    { at: 90, str: 'BB' },
    { at: 110, str: 'BBBB' },
    { at: 125, str: '?B?B?' },
    { at: 145, str: 'BBBBBB' },
    { at: 165, str: 'BB?B' },
  ]);
  setRow(g, 6, ' ', [
    { at: 11, str: 'C C' },
    { at: 26, str: 'CC' },
    { at: 42, str: 'C C' },
    { at: 56, str: 'C C C' },
    { at: 90, str: 'C C' },
    { at: 110, str: 'C C' },
    { at: 126, str: 'C C C' },
    { at: 166, str: 'CC' },
  ]);
  for (const c of [15, 35, 55, 75, 95, 115, 135, 155, 175]) placePipe(g, c, 10, 13);
  placeStairUp(g, 195, 6, 13);
  placeFlag(g, 212, 8, 13);

  return {
    name: 'WORLD 1-3',
    width: W,
    height: H,
    bg: 'overworld',
    tiles: toTiles(g),
    enemies: [
      { x: 14, y: 12, type: 'goomba' },
      { x: 18, y: 12, type: 'goomba' },
      { x: 28, y: 12, type: 'koopa' },
      { x: 38, y: 12, type: 'goomba' },
      { x: 48, y: 12, type: 'goomba' },
      { x: 58, y: 12, type: 'koopa' },
      { x: 68, y: 12, type: 'goomba' },
      { x: 78, y: 12, type: 'goomba' },
      { x: 88, y: 12, type: 'goomba' },
      { x: 98, y: 12, type: 'koopa' },
      { x: 108, y: 12, type: 'goomba' },
      { x: 118, y: 12, type: 'goomba' },
      { x: 128, y: 12, type: 'goomba' },
      { x: 138, y: 12, type: 'koopa' },
      { x: 148, y: 12, type: 'goomba' },
      { x: 158, y: 12, type: 'goomba' },
      { x: 168, y: 12, type: 'goomba' },
    ],
  };
}

export const LEVELS: LevelData[] = [buildLevel1(), buildLevel2(), buildLevel3()];
