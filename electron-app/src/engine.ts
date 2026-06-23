// Mario Game - Core engine (physics, collisions, update logic)
import {
  GameState,
  Player,
  Enemy,
  Coin,
  Mushroom,
  Block,
  Particle,
  FloatingText,
  LevelData,
} from './types';
import {
  TILE,
  GRAVITY,
  MAX_FALL,
  MOVE_ACCEL,
  AIR_ACCEL,
  FRICTION,
  AIR_FRICTION,
  MAX_WALK,
  MAX_RUN,
  JUMP_VEL,
  JUMP_VEL_RUN,
  JUMP_HOLD_GRAVITY,
  JUMP_CUTOFF,
  COYOTE_TIME,
  JUMP_BUFFER,
  ENEMY_SPEED,
  KOOPA_SPEED,
  ENEMY_GRAVITY,
  MUSHROOM_SPEED,
  MUSHROOM_GRAVITY,
  INVINCIBLE_TIME,
  STAR_TIME,
  STARTING_LIVES,
  LEVEL_TIME,
  SCORE_COIN,
  SCORE_GOOMBA,
  SCORE_KOOPA,
  SCORE_MUSHROOM,
  SCORE_TIME_BONUS,
  COINS_PER_LIFE,
  VIEW_W,
  VIEW_H,
} from './constants';
import { audio } from './audio';

export interface EngineCallbacks {
  onSound: (name: string) => void;
}

const PLAYER_W_SMALL = 24;
const PLAYER_H_SMALL = 28;
const PLAYER_W_BIG = 28;
const PLAYER_H_BIG = 52;

const GOOMBA_W = 28;
const GOOMBA_H = 28;
const KOOPA_W = 28;
const KOOPA_H = 44;

export function createInitialState(level: LevelData, levelIndex: number, lives: number, score: number, prevCoins: number): GameState {
  const widthPx = level.width * TILE;
  const heightPx = level.height * TILE;

  const blocks: Block[] = [];
  const coins: Coin[] = [];
  const flagPositions: { x: number; y: number; h: number }[] = [];

  for (let r = 0; r < level.tiles.length; r++) {
    const row = level.tiles[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      const x = c * TILE;
      const y = r * TILE;
      if (ch === '#') {
        blocks.push(makeBlock(x, y, 'ground'));
      } else if (ch === 'B') {
        blocks.push(makeBlock(x, y, 'brick', 'none'));
      } else if (ch === '?') {
        blocks.push(makeBlock(x, y, 'question', 'coin'));
      } else if (ch === 'M') {
        blocks.push(makeBlock(x, y, 'question', 'mushroom'));
      } else if (ch === '1') {
        blocks.push(makeBlock(x, y, 'question', 'oneup'));
      } else if (ch === 'S') {
        blocks.push(makeBlock(x, y, 'question', 'star'));
      } else if (ch === 'X') {
        blocks.push(makeBlock(x, y, 'hard'));
      } else if (ch === 'P') {
        blocks.push(makeBlock(x, y, 'pipe'));
      } else if (ch === 'U') {
        blocks.push(makeBlock(x, y, 'pipebody'));
      } else if (ch === 'C') {
        coins.push({
          x: x + 8,
          y: y + 8,
          w: 16,
          h: 16,
          collected: false,
          animTime: Math.random() * 2,
        });
      } else if (ch === 'F') {
        flagPositions.push({ x: x + TILE / 2, y: y, h: TILE });
        // also make a hard block under the flagpole base
      }
    }
  }

  // Build flag (combine all F tiles into one tall flag)
  let flag = null;
  if (flagPositions.length > 0) {
    const minX = Math.min(...flagPositions.map((p) => p.x));
    const minY = Math.min(...flagPositions.map((p) => p.y));
    const maxY = Math.max(...flagPositions.map((p) => p.y));
    flag = {
      x: minX,
      y: minY,
      h: maxY - minY + TILE,
      lowered: 0,
    };
  }

  // Enemies from level data + 'G'/'K' tiles
  const enemies: Enemy[] = [];
  for (const e of level.enemies) {
    enemies.push(makeEnemy(e.x * TILE, e.y * TILE, e.type));
  }
  // scan tiles for G/K (kept for compatibility)
  for (let r = 0; r < level.tiles.length; r++) {
    const row = level.tiles[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      if (ch === 'G') enemies.push(makeEnemy(c * TILE, r * TILE, 'goomba'));
      else if (ch === 'K') enemies.push(makeEnemy(c * TILE, r * TILE, 'koopa'));
    }
  }

  const player: Player = {
    x: 3 * TILE,
    y: 12 * TILE - PLAYER_H_SMALL,
    w: PLAYER_W_SMALL,
    h: PLAYER_H_SMALL,
    vx: 0,
    vy: 0,
    onGround: false,
    facing: 1,
    big: false,
    invincibleTimer: 0,
    starTimer: 0,
    jumpHeld: false,
    jumpBuffer: 0,
    coyote: 0,
    animTime: 0,
    alive: true,
    deathTimer: 0,
  };

  return {
    status: 'playing',
    player,
    enemies,
    coins,
    mushrooms: [],
    blocks,
    particles: [],
    floatingTexts: [],
    flag,
    cameraX: 0,
    cameraY: 0,
    score,
    coinCount: prevCoins,
    lives,
    time: LEVEL_TIME,
    levelIndex,
    worldText: level.name,
    width: widthPx,
    height: heightPx,
    levelCompleteTimer: 0,
    winTimer: 0,
    flashTimer: 0,
    starCombo: 0,
    inputLeft: false,
    inputRight: false,
    inputJump: false,
    inputRun: false,
    paused: false,
  };
}

function makeBlock(x: number, y: number, type: Block['type'], content?: Block['content']): Block {
  return {
    x,
    y,
    w: TILE,
    h: TILE,
    type,
    bumpY: 0,
    bumpV: 0,
    content,
    broken: false,
    hit: false,
  };
}

function makeEnemy(x: number, y: number, type: 'goomba' | 'koopa'): Enemy {
  if (type === 'goomba') {
    return {
      x,
      y: y + (TILE - GOOMBA_H),
      w: GOOMBA_W,
      h: GOOMBA_H,
      vx: -ENEMY_SPEED,
      vy: 0,
      type,
      alive: true,
      squashed: false,
      squashTimer: 0,
      dir: -1,
      animTime: 0,
    };
  } else {
    return {
      x,
      y: y + (TILE - KOOPA_H),
      w: KOOPA_W,
      h: KOOPA_H,
      vx: -KOOPA_SPEED,
      vy: 0,
      type,
      alive: true,
      squashed: false,
      squashTimer: 0,
      dir: -1,
      animTime: 0,
    };
  }
}

export function resetPlayer(state: GameState) {
  state.player.x = 3 * TILE;
  state.player.y = 12 * TILE - PLAYER_H_SMALL;
  state.player.vx = 0;
  state.player.vy = 0;
  state.player.big = false;
  state.player.invincibleTimer = 2.0; // brief spawn invincibility
  state.player.starTimer = 0;
  state.player.w = PLAYER_W_SMALL;
  state.player.h = PLAYER_H_SMALL;
  state.player.alive = true;
  state.player.deathTimer = 0;
  state.player.onGround = false;
  state.cameraX = 0;
  state.time = LEVEL_TIME;

  // Reset enemies near the spawn area so the player doesn't die instantly on respawn
  const spawnLeftX = 0;
  const spawnRightX = 12 * TILE; // first 12 tiles
  for (const e of state.enemies) {
    if (e.x < spawnRightX && e.x + e.w > spawnLeftX) {
      // remove this enemy - it strayed into the spawn area
      e.alive = false;
      e.squashTimer = 0;
    }
  }
  state.enemies = state.enemies.filter((e) => e.alive || e.squashTimer > 0);
}

// AABB overlap test
function overlap(a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

// Solid blocks for collision (excluding broken bricks)
function solidBlocks(state: GameState): Block[] {
  return state.blocks.filter((b) => !b.broken && isSolid(b));
}

function isSolid(b: Block): boolean {
  return b.type === 'ground' || b.type === 'brick' || b.type === 'question' || b.type === 'used' || b.type === 'pipe' || b.type === 'pipebody' || b.type === 'hard';
}

function emitParticles(state: GameState, x: number, y: number, count: number, color: string, speed = 200, gravity = 800, size = 4) {
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const sp = speed * (0.4 + Math.random() * 0.6);
    state.particles.push({
      x,
      y,
      vx: Math.cos(ang) * sp,
      vy: Math.sin(ang) * sp - 100,
      life: 0.6 + Math.random() * 0.4,
      maxLife: 1,
      color,
      size: size + Math.random() * 2,
      gravity,
    });
  }
}

function emitImpactSplash(state: GameState, x: number, y: number, heavy = false) {
  emitParticles(state, x, y, heavy ? 18 : 12, '#b91c1c', heavy ? 320 : 240, 900, heavy ? 5 : 4);
  emitParticles(state, x, y, heavy ? 10 : 6, '#f97316', heavy ? 220 : 160, 700, 3);
  floatText(state, x, y - 12, heavy ? 'IMPACT!' : 'HIT!', '#ef4444');
}

function floatText(state: GameState, x: number, y: number, text: string, color = '#ffffff') {
  state.floatingTexts.push({ x, y, text, life: 1, color });
}

function addScore(state: GameState, amount: number, x?: number, y?: number) {
  state.score += amount;
  if (x !== undefined && y !== undefined) {
    floatText(state, x, y, String(amount), '#ffffff');
  }
}

function addCoins(state: GameState, n: number, x?: number, y?: number) {
  state.coinCount += n;
  while (state.coinCount >= COINS_PER_LIFE) {
    state.coinCount -= COINS_PER_LIFE;
    state.lives += 1;
    audio.play('oneup');
    if (x !== undefined && y !== undefined) floatText(state, x, y - 20, '1UP', '#00ff00');
  }
}

// Make player big
function powerUpPlayer(state: GameState) {
  if (!state.player.big) {
    const cx = state.player.x + state.player.w / 2;
    state.player.big = true;
    state.player.w = PLAYER_W_BIG;
    state.player.h = PLAYER_H_BIG;
    state.player.x = cx - state.player.w / 2;
    state.player.y -= PLAYER_H_BIG - PLAYER_H_SMALL;
    audio.play('powerup');
  } else {
    addScore(state, 1000, state.player.x, state.player.y);
    audio.play('powerup');
  }
}

// Player takes damage
function damagePlayer(state: GameState) {
  if (state.player.invincibleTimer > 0 || state.player.starTimer > 0) return;
  emitImpactSplash(state, state.player.x + state.player.w / 2, state.player.y + state.player.h / 2, false);
  if (state.player.big) {
    state.player.big = false;
    state.player.w = PLAYER_W_SMALL;
    state.player.h = PLAYER_H_SMALL;
    state.player.y += PLAYER_H_BIG - PLAYER_H_SMALL;
    state.player.invincibleTimer = INVINCIBLE_TIME;
    audio.play('pipe');
  } else {
    killPlayer(state, 'damage-small');
  }
}

function killPlayer(state: GameState, reason: string = 'unknown') {
  if (!state.player.alive) return;
  state.player.alive = false;
  state.player.vy = -520;
  state.player.vx = 0;
  state.player.deathTimer = 2.5;
  state.status = 'dead';
  (state as any).killReason = reason;
  emitImpactSplash(state, state.player.x + state.player.w / 2, state.player.y + state.player.h / 2, true);
  audio.play('death');
  audio.stopMusic();
}

// Update a body's vertical movement against solid blocks
// Returns the collision flags
function moveAndCollideY(body: { x: number; y: number; w: number; h: number; vy: number; onGround?: boolean }, state: GameState, isPlayer: boolean): { hitHead: Block | null; landed: boolean } {
  let hitHead: Block | null = null;
  let landed = false;
  body.y += body.vy * dt_global;

  const solids = solidBlocks(state);
  for (const b of solids) {
    if (overlap(body, b)) {
      if (body.vy > 0) {
        // moving down - landed on top
        body.y = b.y - body.h;
        body.vy = 0;
        if (body.onGround !== undefined) body.onGround = true;
        landed = true;
      } else if (body.vy < 0) {
        // moving up - hit head from below
        body.y = b.y + b.h;
        body.vy = 0;
        hitHead = b;
      }
    }
  }
  // Bottom of level
  if (body.y + body.h > state.height) {
    body.y = state.height - body.h;
    body.vy = 0;
    if (body.onGround !== undefined) body.onGround = true;
    landed = true;
  }
  if (isPlayer && body.y > state.height + 50) {
    killPlayer(state, 'fell-below-level');
  }
  return { hitHead, landed };
}

function moveAndCollideX(body: { x: number; y: number; w: number; h: number; vx: number }, state: GameState, isPlayer: boolean): { hitWall: Block | null } {
  let hitWall: Block | null = null;
  body.x += body.vx * dt_global;
  if (body.x < 0) {
    body.x = 0;
    body.vx = 0;
  }
  const solids = solidBlocks(state);
  for (const b of solids) {
    if (overlap(body, b)) {
      if (body.vx > 0) {
        body.x = b.x - body.w;
      } else if (body.vx < 0) {
        body.x = b.x + b.w;
      }
      body.vx = 0;
      hitWall = b;
    }
  }
  return { hitWall };
}

// Global dt variable for use inside move helpers (set each frame)
let dt_global = 1 / 60;

export function update(state: GameState, dtRaw: number, input: { left: boolean; right: boolean; jump: boolean; run: boolean; jumpPressed: boolean }) {
  dt_global = Math.min(dtRaw, 1 / 30); // clamp dt to prevent tunneling
  (state as any).__frameCount = ((state as any).__frameCount || 0) + 1;
  (state as any).__lastDt = dt_global;
  (state as any).__lastDtRaw = dtRaw;

  if (state.paused) return;
  if (state.status !== 'playing' && state.status !== 'dead' && state.status !== 'levelcomplete' && state.status !== 'won') return;

  // Tick timer
  if (state.status === 'playing') {
    state.time -= dt_global;
    if (state.time <= 0) {
      state.time = 0;
      killPlayer(state, 'time-out');
    }
  }

  // Update particles
  for (const p of state.particles) {
    p.vy += p.gravity * dt_global;
    p.x += p.vx * dt_global;
    p.y += p.vy * dt_global;
    p.life -= dt_global;
  }
  state.particles = state.particles.filter((p) => p.life > 0);

  for (const t of state.floatingTexts) {
    t.y -= 30 * dt_global;
    t.life -= dt_global;
  }
  state.floatingTexts = state.floatingTexts.filter((t) => t.life > 0);

  // Update block bump animations
  for (const b of state.blocks) {
    if (b.bumpY !== 0 || b.bumpV !== 0) {
      b.bumpV += 1800 * dt_global; // gravity on bump
      b.bumpY += b.bumpV * dt_global;
      if (b.bumpY > 0) {
        b.bumpY = 0;
        b.bumpV = 0;
      }
    }
  }

  // Player update
  if (state.status === 'playing' && state.player.alive) {
    updatePlayer(state, input);
  } else if (state.status === 'dead') {
    // death animation - fall through floor
    state.player.vy += GRAVITY * dt_global;
    state.player.y += state.player.vy * dt_global;
    state.player.deathTimer -= dt_global;
    if (state.player.deathTimer <= 0) {
      state.lives -= 1;
      if (state.lives <= 0) {
        state.status = 'gameover';
        audio.play('gameover');
      } else {
        resetPlayer(state);
        state.status = 'playing';
        audio.startMusic();
      }
    }
  } else if (state.status === 'levelcomplete') {
    state.levelCompleteTimer -= dt_global;
    // slide down flag then walk to right
    if (state.flag) {
      if (state.flag.lowered < state.flag.h - TILE * 2) {
        state.flag.lowered += 80 * dt_global;
        state.player.y += 80 * dt_global;
        state.player.x = state.flag.x + 4;
      } else {
        // walk right
        state.player.vx = 100;
        state.player.facing = 1;
        state.player.x += state.player.vx * dt_global;
        state.player.animTime += dt_global;
        // apply gravity
        state.player.vy += GRAVITY * dt_global;
        const res = moveAndCollideY(state.player, state, true);
        state.player.onGround = res.landed;
        moveAndCollideX(state.player, state, true);
      }
    }
    if (state.levelCompleteTimer <= 0) {
      state.status = 'won';
    }
  }

  // Update enemies
  for (const e of state.enemies) {
    if (!e.alive) continue;
    if (e.squashed) {
      e.squashTimer -= dt_global;
      if (e.squashTimer <= 0) e.alive = false;
      continue;
    }
    e.animTime += dt_global;

    // gravity
    e.vy += ENEMY_GRAVITY * dt_global;
    if (e.vy > MAX_FALL) e.vy = MAX_FALL;

    // horizontal move
    e.x += e.vx * dt_global;
    // collide horizontally - if hit wall, reverse direction
    const solids = solidBlocks(state);
    let hitWall = false;
    for (const b of solids) {
      if (overlap(e, b)) {
        if (e.vx > 0) e.x = b.x - e.w;
        else e.x = b.x + b.w;
        e.vx = -e.vx;
        e.dir = e.vx > 0 ? 1 : -1;
        hitWall = true;
        break;
      }
    }

    // vertical move
    e.y += e.vy * dt_global;
    let landed = false;
    for (const b of solids) {
      if (overlap(e, b)) {
        if (e.vy > 0) {
          e.y = b.y - e.h;
          e.vy = 0;
          landed = true;
        } else if (e.vy < 0) {
          e.y = b.y + b.h;
          e.vy = 0;
        }
      }
    }
    // floor of level
    if (e.y + e.h > state.height) {
      e.y = state.height - e.h;
      e.vy = 0;
      landed = true;
    }

    // Edge detection - turn around at ledges (only if landed) - makes enemies smarter
    if (landed) {
      const aheadX = e.dir > 0 ? e.x + e.w + 2 : e.x - 2;
      const footY = e.y + e.h + 2;
      let groundAhead = false;
      for (const b of solids) {
        if (aheadX >= b.x && aheadX <= b.x + b.w && footY >= b.y && footY <= b.y + b.h) {
          groundAhead = true;
          break;
        }
      }
      if (!groundAhead && Math.abs(e.vx) > 0) {
        // also check if at edge of level
        if (aheadX < 0 || aheadX > state.width) {
          // turn around
        } else {
          e.vx = -e.vx;
          e.dir = e.vx > 0 ? 1 : -1;
        }
      }
    }

    // fell out of level
    if (e.y > state.height + 50) {
      e.alive = false;
    }

    // Player collision
    if (state.player.alive && state.status === 'playing' && overlap(state.player, e)) {
      handlePlayerEnemyCollision(state, e);
    }
  }
  state.enemies = state.enemies.filter((e) => e.alive || e.squashTimer > 0);

  // Update mushrooms
  for (const m of state.mushrooms) {
    if (m.used) continue;
    if (m.emerging < 1) {
      m.emerging += dt_global * 1.5;
      m.y -= 18 * dt_global;
      if (m.emerging >= 1) {
        m.emerging = 1;
        m.vx = m.type === 'fireflower' ? 0 : MUSHROOM_SPEED;
      }
      continue;
    }
    // physics
    m.vy += MUSHROOM_GRAVITY * dt_global;
    if (m.vy > MAX_FALL) m.vy = MAX_FALL;
    m.x += m.vx * dt_global;
    const solids = solidBlocks(state);
    for (const b of solids) {
      if (overlap(m, b)) {
        if (m.vx > 0) {
          m.x = b.x - m.w;
          m.vx = -m.vx;
        } else if (m.vx < 0) {
          m.x = b.x + b.w;
          m.vx = -m.vx;
        }
      }
    }
    m.y += m.vy * dt_global;
    for (const b of solids) {
      if (overlap(m, b)) {
        if (m.vy > 0) {
          m.y = b.y - m.h;
          m.vy = 0;
        } else if (m.vy < 0) {
          m.y = b.y + b.h;
          m.vy = 0;
        }
      }
    }
    if (m.y > state.height + 50) m.used = true;

    // Collect
    if (state.player.alive && state.status === 'playing' && overlap(state.player, m)) {
      if (m.type === 'mushroom') {
        powerUpPlayer(state);
        addScore(state, 1000, m.x, m.y);
      } else if (m.type === 'oneup') {
        state.lives += 1;
        floatText(state, m.x, m.y, '1UP', '#00ff00');
        audio.play('oneup');
      } else if (m.type === 'fireflower') {
        // simple: just power up
        powerUpPlayer(state);
        addScore(state, 1000, m.x, m.y);
      }
      m.used = true;
    }
  }
  state.mushrooms = state.mushrooms.filter((m) => !m.used);

  // Update coins (block-popped coins)
  for (const c of state.coins) {
    if (c.collected) continue;
    c.animTime += dt_global;
    if (c.fromBlock && c.riseTimer !== undefined) {
      c.riseTimer -= dt_global;
      c.y -= 200 * dt_global;
      if (c.riseTimer <= 0) {
        c.collected = true;
      }
      continue;
    }
    // collect
    if (state.player.alive && state.status === 'playing' && overlap(state.player, c)) {
      c.collected = true;
      addCoins(state, 1, c.x, c.y);
      addScore(state, SCORE_COIN);
      audio.play('coin');
    }
  }
  state.coins = state.coins.filter((c) => !c.collected || (c.fromBlock && c.riseTimer !== undefined && c.riseTimer > 0));

  // Camera follows player
  const targetCamX = state.player.x + state.player.w / 2 - VIEW_W / 2;
  state.cameraX = Math.max(0, Math.min(state.width - VIEW_W, targetCamX));
  if (state.cameraX < 0) state.cameraX = 0;
  // keep camera y mostly at bottom (level is 15 tiles = 480px tall, matches view)
  state.cameraY = Math.max(0, state.height - VIEW_H);

  // Check flag
  if (state.flag && state.status === 'playing' && state.player.alive) {
    // touching flag
    const flagRect = { x: state.flag.x - 4, y: state.flag.y, w: 8, h: state.flag.h };
    if (overlap(state.player, flagRect)) {
      state.status = 'levelcomplete';
      state.levelCompleteTimer = 3.5;
      audio.play('flag');
      audio.stopMusic();
      // time bonus
      const bonus = Math.floor(state.time) * SCORE_TIME_BONUS;
      addScore(state, bonus, state.player.x, state.player.y - 30);
      // also count remaining time as score
      state.time = 0;
    }
  }

  // tick player invincible
  if (state.player.invincibleTimer > 0) {
    state.player.invincibleTimer -= dt_global;
    if (state.player.invincibleTimer < 0) state.player.invincibleTimer = 0;
  }
  if (state.player.starTimer > 0) {
    state.player.starTimer -= dt_global;
    if (state.player.starTimer < 0) {
      state.player.starTimer = 0;
      state.starCombo = 0;
    }
  }

  state.player.animTime += dt_global;
}

function updatePlayer(state: GameState, input: { left: boolean; right: boolean; jump: boolean; run: boolean; jumpPressed: boolean }) {
  const p = state.player;
  state.inputLeft = input.left;
  state.inputRight = input.right;
  state.inputJump = input.jump;
  state.inputRun = input.run;

  const maxSpeed = input.run ? MAX_RUN : MAX_WALK;
  const accel = p.onGround ? MOVE_ACCEL : AIR_ACCEL;
  const friction = p.onGround ? FRICTION : AIR_FRICTION;

  // horizontal input
  let dir = 0;
  if (input.left) dir -= 1;
  if (input.right) dir += 1;

  if (dir !== 0) {
    p.vx += dir * accel * dt_global;
    if (p.vx > maxSpeed) p.vx = maxSpeed;
    if (p.vx < -maxSpeed) p.vx = -maxSpeed;
    p.facing = dir > 0 ? 1 : -1;
  } else {
    // apply friction
    if (p.vx > 0) {
      p.vx -= friction * dt_global;
      if (p.vx < 0) p.vx = 0;
    } else if (p.vx < 0) {
      p.vx += friction * dt_global;
      if (p.vx > 0) p.vx = 0;
    }
  }

  // jump buffer
  if (input.jumpPressed) {
    p.jumpBuffer = JUMP_BUFFER;
  } else if (p.jumpBuffer > 0) {
    p.jumpBuffer -= dt_global;
  }

  // coyote
  if (p.onGround) {
    p.coyote = COYOTE_TIME;
  } else if (p.coyote > 0) {
    p.coyote -= dt_global;
  }

  // execute jump
  const canJump = p.onGround || p.coyote > 0;
  if (p.jumpBuffer > 0 && canJump) {
    const v = Math.abs(p.vx) > MAX_WALK * 0.9 ? JUMP_VEL_RUN : JUMP_VEL;
    p.vy = v;
    p.onGround = false;
    p.coyote = 0;
    p.jumpBuffer = 0;
    p.jumpHeld = true;
    audio.play('jump');
  }

  // variable jump height
  if (!input.jump && p.vy < 0 && p.jumpHeld) {
    p.vy *= JUMP_CUTOFF;
    p.jumpHeld = false;
  }
  if (p.vy >= 0) p.jumpHeld = false;

  // gravity
  const g = (p.vy < 0 && input.jump) ? JUMP_HOLD_GRAVITY : GRAVITY;
  p.vy += g * dt_global;
  if (p.vy > MAX_FALL) p.vy = MAX_FALL;

  // move and collide
  // First Y
  p.onGround = false;
  const yRes = moveAndCollideY(p, state, true);
  if (yRes.hitHead) {
    handleHeadBump(state, yRes.hitHead);
  }
  if (yRes.landed) {
    p.onGround = true;
  }
  // Then X
  moveAndCollideX(p, state, true);

  // Star power - kill enemies on contact
  if (p.starTimer > 0) {
    for (const e of state.enemies) {
      if (e.alive && !e.squashed && overlap(p, e)) {
        killEnemy(state, e, true);
      }
    }
  }
}

function handleHeadBump(state: GameState, b: Block) {
  if (b.type === 'question' && !b.hit) {
    b.hit = true;
    b.bumpV = -200;
    b.type = 'used';
    audio.play('bump');
    popBlockContent(state, b);
  } else if (b.type === 'brick') {
    if (state.player.big) {
      // break brick
      b.broken = true;
      audio.play('brick');
      emitParticles(state, b.x + b.w / 2, b.y + b.h / 2, 12, '#c8702c', 250, 900, 5);
      addScore(state, 50, b.x, b.y);
    } else {
      audio.play('bump');
      b.bumpV = -200;
    }
  } else if (b.type === 'used' || b.type === 'hard' || b.type === 'pipe' || b.type === 'pipebody' || b.type === 'ground') {
    audio.play('bump');
    b.bumpV = -180;
  }
}

function popBlockContent(state: GameState, b: Block) {
  if (!b.content || b.content === 'none') return;
  if (b.content === 'coin') {
    // pop coin
    state.coins.push({
      x: b.x + 8,
      y: b.y - 20,
      w: 16,
      h: 16,
      collected: false,
      animTime: 0,
      fromBlock: true,
      riseTimer: 0.4,
    });
    addCoins(state, 1, b.x, b.y);
    addScore(state, SCORE_COIN);
    audio.play('coin');
  } else if (b.content === 'mushroom' || b.content === 'fireflower') {
    // spawn mushroom (or fireflower if big)
    const type = state.player.big ? 'fireflower' : 'mushroom';
    state.mushrooms.push({
      x: b.x + 4,
      y: b.y - 4,
      w: 24,
      h: 24,
      vx: 0,
      vy: 0,
      emerging: 0,
      type,
      used: false,
    });
    audio.play('powerup_appear');
  } else if (b.content === 'oneup') {
    state.mushrooms.push({
      x: b.x + 4,
      y: b.y - 4,
      w: 24,
      h: 24,
      vx: 0,
      vy: 0,
      emerging: 0,
      type: 'oneup',
      used: false,
    });
    audio.play('powerup_appear');
  } else if (b.content === 'star') {
    // grant star power
    state.player.starTimer = STAR_TIME;
    state.starCombo = 0;
    audio.play('powerup');
    addScore(state, 1000, b.x, b.y);
    floatText(state, b.x, b.y, 'STAR', '#ffff00');
  }
}

function handlePlayerEnemyCollision(state: GameState, e: Enemy) {
  const p = state.player;
  if (p.starTimer > 0) {
    killEnemy(state, e, true);
    return;
  }
  if (p.invincibleTimer > 0) return;

  // Determine if player is stomping
  // Player must be falling and his bottom is above enemy's middle
  const playerBottom = p.y + p.h;
  const enemyMiddle = e.y + e.h * 0.5;
  if (p.vy > 0 && playerBottom < enemyMiddle + 8) {
    // stomp
    killEnemy(state, e, false);
    // bounce
    p.vy = -280;
    p.jumpHeld = true;
  } else {
    // damage
    damagePlayer(state);
  }
}

function killEnemy(state: GameState, e: Enemy, fromStar: boolean) {
  emitImpactSplash(state, e.x + e.w / 2, e.y + e.h / 2, fromStar);
  if (e.type === 'goomba') {
    e.squashed = true;
    e.squashTimer = 0.5;
    e.vx = 0;
    audio.play('stomp');
  } else {
    // koopa - flatten for now, just kill
    e.alive = false;
    audio.play('stomp');
  }
  if (fromStar) {
    // give more points and combo
    state.starCombo += 1;
    const points = Math.min(800 * state.starCombo, 8000);
    addScore(state, points, e.x, e.y);
    emitParticles(state, e.x + e.w / 2, e.y + e.h / 2, 8, '#ffff00', 200, 500, 3);
  } else {
    addScore(state, e.type === 'goomba' ? SCORE_GOOMBA : SCORE_KOOPA, e.x, e.y);
  }
}

export function getStartLives() {
  return STARTING_LIVES;
}
