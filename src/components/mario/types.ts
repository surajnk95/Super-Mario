// Mario Game - Type definitions

export type GameStatus = 'menu' | 'playing' | 'paused' | 'dead' | 'gameover' | 'won' | 'levelcomplete';

export interface Vec2 {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Player extends Rect {
  vx: number;
  vy: number;
  onGround: boolean;
  facing: 1 | -1;
  big: boolean;
  invincibleTimer: number; // seconds remaining of invincibility (after taking damage)
  starTimer: number; // seconds remaining of star power
  jumpHeld: boolean;
  jumpBuffer: number; // jump buffer timer
  coyote: number; // coyote time remaining
  animTime: number;
  alive: boolean;
  deathTimer: number;
}

export interface Enemy extends Rect {
  vx: number;
  vy: number;
  type: 'goomba' | 'koopa';
  alive: boolean;
  squashed: boolean;
  squashTimer: number;
  dir: 1 | -1;
  animTime: number;
}

export interface Coin extends Rect {
  collected: boolean;
  animTime: number;
  fromBlock?: boolean;
  riseTimer?: number;
}

export interface Mushroom extends Rect {
  vx: number;
  vy: number;
  emerging: number; // emerge offset (0..1)
  type: 'mushroom' | 'fireflower' | 'oneup';
  used: boolean;
}

export interface Block extends Rect {
  type: 'brick' | 'question' | 'used' | 'ground' | 'pipe' | 'pipebody' | 'hard';
  bumpY: number; // current bump offset
  bumpV: number; // bump velocity
  content?: 'coin' | 'mushroom' | 'fireflower' | 'oneup' | 'star' | 'none';
  broken?: boolean;
  hit?: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  gravity: number;
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  life: number;
  color: string;
}

export interface FlagPole {
  x: number;
  y: number;
  h: number;
  lowered: number;
}

export interface LevelData {
  name: string;
  width: number; // in tiles
  height: number; // in tiles
  tiles: string[]; // each string is one row, left-to-right
  // tile legend:
  //   ' ' = empty
  //   '#' = ground (solid)
  //   'B' = brick block
  //   '?' = question block with coin
  //   'M' = question block with mushroom (or fireflower if big)
  //   '1' = question block with 1up
  //   'S' = question block with star
  //   'X' = hard block (stone)
  //   'P' = pipe top-left, 'p' = pipe top-right (we use just 'P' for simple pipe, two tiles wide visually via single tile)
  //   'U' = pipe body
  //   'C' = coin (collectible, floating)
  //   'G' = goomba spawn
  //   'K' = koopa spawn
  //   'F' = flagpole
  //   'D' = decoration (cloud/bush handled separately)
  enemies: { x: number; y: number; type: 'goomba' | 'koopa' }[];
  bg: string; // background style id
}

export interface GameState {
  status: GameStatus;
  player: Player;
  enemies: Enemy[];
  coins: Coin[];
  mushrooms: Mushroom[];
  blocks: Block[];
  particles: Particle[];
  floatingTexts: FloatingText[];
  flag: FlagPole | null;
  cameraX: number;
  cameraY: number;
  score: number;
  coinCount: number;
  lives: number;
  time: number; // seconds remaining
  levelIndex: number;
  worldText: string;
  width: number; // pixel width of level
  height: number; // pixel height of level
  levelCompleteTimer: number;
  winTimer: number;
  flashTimer: number;
  starCombo: number;
  inputLeft: boolean;
  inputRight: boolean;
  inputJump: boolean;
  inputRun: boolean;
  paused: boolean;
}
