// Mario Game - Canvas renderer
import { GameState, Block, Player, Enemy, Coin, Mushroom } from './types';
import { TILE, VIEW_W, VIEW_H } from './constants';

const SKY_TOP = '#5c94fc';
const SKY_BOTTOM = '#9bc9ff';

const GROUND_TOP = '#c8702c';
const GROUND_BODY = '#a04020';
const GROUND_DARK = '#702810';

const BRICK_OUTER = '#000000';
const BRICK_MAIN = '#b85a28';
const BRICK_DARK = '#7a3818';
const BRICK_LIGHT = '#e08a4c';

const QUESTION_MAIN = '#fbbf00';
const QUESTION_DARK = '#a06000';
const QUESTION_LIGHT = '#ffd84c';
const QUESTION_USED = '#9a7b3a';

const PIPE_MAIN = '#2dba38';
const PIPE_DARK = '#0e8020';
const PIPE_LIGHT = '#7df080';

const CLOUD_COLOR = '#ffffff';
const HILL_DARK = '#0e8020';
const HILL_LIGHT = '#2dba38';

const BUSH_DARK = '#0e8020';
const BUSH_LIGHT = '#2dba38';

export function render(ctx: CanvasRenderingContext2D, state: GameState, time: number) {
  const w = VIEW_W;
  const h = VIEW_H;

  // Sky gradient
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, SKY_TOP);
  grad.addColorStop(1, SKY_BOTTOM);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Background decorations (parallax)
  drawBackground(ctx, state, time);

  // Translate by camera
  ctx.save();
  ctx.translate(-Math.floor(state.cameraX), -Math.floor(state.cameraY));

  // Draw blocks
  for (const b of state.blocks) {
    if (b.broken) continue;
    if (b.x + b.w < state.cameraX - TILE) continue;
    if (b.x > state.cameraX + VIEW_W + TILE) continue;
    drawBlock(ctx, b, time);
  }

  // Draw flag
  if (state.flag) {
    drawFlag(ctx, state.flag, time);
  }

  // Draw coins
  for (const c of state.coins) {
    if (c.collected) continue;
    if (c.x + c.w < state.cameraX - TILE) continue;
    if (c.x > state.cameraX + VIEW_W + TILE) continue;
    drawCoin(ctx, c, time);
  }

  // Draw mushrooms
  for (const m of state.mushrooms) {
    if (m.used) continue;
    drawMushroom(ctx, m, time);
  }

  // Draw enemies
  for (const e of state.enemies) {
    if (!e.alive && !e.squashed) continue;
    if (e.x + e.w < state.cameraX - TILE) continue;
    if (e.x > state.cameraX + VIEW_W + TILE) continue;
    drawEnemy(ctx, e, time);
  }

  // Draw player
  if (state.player.alive || state.status === 'dead') {
    drawPlayer(ctx, state.player, time);
  }

  // Draw particles
  for (const p of state.particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;

  // Floating text
  for (const t of state.floatingTexts) {
    ctx.globalAlpha = Math.min(1, t.life * 2);
    ctx.fillStyle = t.color;
    ctx.font = 'bold 16px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(t.text, t.x, t.y);
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

function drawBackground(ctx: CanvasRenderingContext2D, state: GameState, time: number) {
  // Parallax clouds
  ctx.fillStyle = CLOUD_COLOR;
  const cloudOffset = state.cameraX * 0.3;
  const cloudSeeds = [
    { x: 100, y: 60, s: 1.2 },
    { x: 380, y: 90, s: 0.9 },
    { x: 700, y: 50, s: 1.1 },
    { x: 1050, y: 80, s: 1.0 },
    { x: 1400, y: 55, s: 1.3 },
    { x: 1750, y: 90, s: 0.9 },
    { x: 2100, y: 65, s: 1.0 },
    { x: 2450, y: 80, s: 1.1 },
    { x: 2800, y: 55, s: 0.9 },
    { x: 3200, y: 70, s: 1.2 },
    { x: 3550, y: 90, s: 1.0 },
    { x: 3900, y: 55, s: 1.1 },
    { x: 4250, y: 80, s: 0.9 },
    { x: 4600, y: 60, s: 1.2 },
    { x: 4950, y: 85, s: 1.0 },
    { x: 5300, y: 70, s: 1.1 },
    { x: 5700, y: 55, s: 0.95 },
    { x: 6100, y: 85, s: 1.0 },
    { x: 6500, y: 70, s: 1.2 },
    { x: 6900, y: 60, s: 0.9 },
  ];
  for (const c of cloudSeeds) {
    const cx = c.x - cloudOffset;
    // wrap
    const wrappedX = ((cx % (VIEW_W + 400)) + (VIEW_W + 400)) % (VIEW_W + 400) - 200;
    drawCloud(ctx, wrappedX, c.y, c.s);
  }

  // Hills (parallax)
  const hillOffset = state.cameraX * 0.5;
  const hillSeeds = [
    { x: 200, h: 80, w: 160 },
    { x: 600, h: 60, w: 130 },
    { x: 1100, h: 100, w: 200 },
    { x: 1600, h: 70, w: 150 },
    { x: 2100, h: 90, w: 180 },
    { x: 2600, h: 65, w: 140 },
    { x: 3100, h: 95, w: 190 },
    { x: 3600, h: 75, w: 160 },
    { x: 4100, h: 85, w: 170 },
    { x: 4600, h: 70, w: 150 },
    { x: 5100, h: 100, w: 200 },
    { x: 5600, h: 65, w: 140 },
    { x: 6100, h: 90, w: 180 },
    { x: 6600, h: 75, w: 160 },
  ];
  const groundY = state.height - TILE * 2;
  for (const hill of hillSeeds) {
    const hx = hill.x - hillOffset;
    if (hx + hill.w < 0 || hx > VIEW_W) continue;
    drawHill(ctx, hx, groundY, hill.w, hill.h);
  }

  // Bushes
  const bushOffset = state.cameraX * 0.8;
  const bushSeeds = [
    { x: 350, s: 1.0 },
    { x: 850, s: 1.2 },
    { x: 1350, s: 0.9 },
    { x: 1850, s: 1.1 },
    { x: 2350, s: 1.0 },
    { x: 2850, s: 1.3 },
    { x: 3350, s: 0.95 },
    { x: 3850, s: 1.0 },
    { x: 4350, s: 1.15 },
    { x: 4850, s: 0.9 },
    { x: 5350, s: 1.1 },
    { x: 5850, s: 1.0 },
    { x: 6350, s: 1.2 },
  ];
  for (const b of bushSeeds) {
    const bx = b.x - bushOffset;
    if (bx < -200 || bx > VIEW_W + 100) continue;
    drawBush(ctx, bx, groundY, b.s);
  }
}

function drawCloud(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.fillStyle = CLOUD_COLOR;
  ctx.beginPath();
  ctx.arc(x, y, 12 * s, 0, Math.PI * 2);
  ctx.arc(x + 16 * s, y - 4 * s, 16 * s, 0, Math.PI * 2);
  ctx.arc(x + 36 * s, y, 14 * s, 0, Math.PI * 2);
  ctx.arc(x + 50 * s, y + 4 * s, 10 * s, 0, Math.PI * 2);
  ctx.arc(x + 22 * s, y + 8 * s, 12 * s, 0, Math.PI * 2);
  ctx.fill();
}

function drawHill(ctx: CanvasRenderingContext2D, x: number, groundY: number, w: number, h: number) {
  // Hill body
  ctx.fillStyle = HILL_DARK;
  ctx.beginPath();
  ctx.moveTo(x, groundY);
  ctx.quadraticCurveTo(x + w / 2, groundY - h, x + w, groundY);
  ctx.fill();
  // lighter inner
  ctx.fillStyle = HILL_LIGHT;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.15, groundY);
  ctx.quadraticCurveTo(x + w / 2, groundY - h * 0.85, x + w * 0.85, groundY);
  ctx.fill();
  // dark dots
  ctx.fillStyle = HILL_DARK;
  ctx.fillRect(x + w * 0.4, groundY - h * 0.3, 4, 4);
  ctx.fillRect(x + w * 0.55, groundY - h * 0.45, 4, 4);
}

function drawBush(ctx: CanvasRenderingContext2D, x: number, groundY: number, s: number) {
  ctx.fillStyle = BUSH_DARK;
  const r = 12 * s;
  const y = groundY - r;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.arc(x + 14 * s, y - 4 * s, r * 1.2, 0, Math.PI * 2);
  ctx.arc(x + 30 * s, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = BUSH_LIGHT;
  ctx.beginPath();
  ctx.arc(x + 6 * s, y - 3 * s, r * 0.7, 0, Math.PI * 2);
  ctx.arc(x + 18 * s, y - 6 * s, r * 0.8, 0, Math.PI * 2);
  ctx.arc(x + 28 * s, y - 2 * s, r * 0.7, 0, Math.PI * 2);
  ctx.fill();
}

function drawBlock(ctx: CanvasRenderingContext2D, b: Block, time: number) {
  const yOff = b.bumpY || 0;
  const x = b.x;
  const y = b.y + yOff;
  const w = b.w;
  const h = b.h;

  if (b.type === 'ground') {
    // Ground block - top edge bright, body darker
    ctx.fillStyle = GROUND_BODY;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = GROUND_TOP;
    ctx.fillRect(x, y, w, 6);
    // texture
    ctx.fillStyle = GROUND_DARK;
    ctx.fillRect(x + 4, y + 8, 4, 4);
    ctx.fillRect(x + 20, y + 8, 4, 4);
    ctx.fillRect(x + 12, y + 16, 4, 4);
    ctx.fillRect(x + 4, y + 24, 4, 4);
    ctx.fillRect(x + 20, y + 24, 4, 4);
    // outline
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  } else if (b.type === 'brick') {
    ctx.fillStyle = BRICK_MAIN;
    ctx.fillRect(x, y, w, h);
    // mortar lines
    ctx.fillStyle = BRICK_DARK;
    ctx.fillRect(x, y + h / 2 - 1, w, 2);
    ctx.fillRect(x + w / 2 - 1, y, 2, h / 2);
    ctx.fillRect(x + w / 4 - 1, y + h / 2, 2, h / 2);
    ctx.fillRect(x + (3 * w) / 4 - 1, y + h / 2, 2, h / 2);
    // highlight
    ctx.fillStyle = BRICK_LIGHT;
    ctx.fillRect(x + 1, y + 1, w - 2, 2);
    ctx.fillRect(x + 1, y + h / 2 + 1, w - 2, 2);
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  } else if (b.type === 'question') {
    // Animated question block - pulsing
    const pulse = Math.sin(time * 5) * 0.5 + 0.5;
    ctx.fillStyle = QUESTION_DARK;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = QUESTION_MAIN;
    ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
    // corner rivets
    ctx.fillStyle = QUESTION_DARK;
    ctx.fillRect(x + 3, y + 3, 3, 3);
    ctx.fillRect(x + w - 6, y + 3, 3, 3);
    ctx.fillRect(x + 3, y + h - 6, 3, 3);
    ctx.fillRect(x + w - 6, y + h - 6, 3, 3);
    // highlight stripe
    ctx.fillStyle = QUESTION_LIGHT;
    ctx.globalAlpha = 0.4 + pulse * 0.4;
    ctx.fillRect(x + 2, y + 2, w - 4, 4);
    ctx.globalAlpha = 1;
    // question mark
    ctx.fillStyle = QUESTION_DARK;
    ctx.font = `bold ${Math.floor(h * 0.6)}px "Courier New", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', x + w / 2, y + h / 2 + 1);
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  } else if (b.type === 'used') {
    ctx.fillStyle = QUESTION_USED;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#6a4f24';
    ctx.fillRect(x + 3, y + 3, 3, 3);
    ctx.fillRect(x + w - 6, y + 3, 3, 3);
    ctx.fillRect(x + 3, y + h - 6, 3, 3);
    ctx.fillRect(x + w - 6, y + h - 6, 3, 3);
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  } else if (b.type === 'hard') {
    // stone block
    ctx.fillStyle = '#9a9a9a';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#bdbdbd';
    ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
    ctx.fillStyle = '#7a7a7a';
    ctx.fillRect(x + 2, y + h - 6, w - 4, 4);
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  } else if (b.type === 'pipe') {
    // pipe top - wider lip
    ctx.fillStyle = PIPE_DARK;
    ctx.fillRect(x - 2, y, w + 4, 10);
    ctx.fillStyle = PIPE_MAIN;
    ctx.fillRect(x - 1, y + 1, w + 2, 8);
    // body
    ctx.fillStyle = PIPE_DARK;
    ctx.fillRect(x, y + 10, w, h - 10);
    ctx.fillStyle = PIPE_MAIN;
    ctx.fillRect(x + 2, y + 10, w - 4, h - 10);
    // highlight stripe
    ctx.fillStyle = PIPE_LIGHT;
    ctx.fillRect(x + 4, y + 2, 4, 6);
    ctx.fillRect(x + 4, y + 12, 4, h - 14);
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1;
    ctx.strokeRect(x - 1.5, y + 0.5, w + 3, h - 1);
  } else if (b.type === 'pipebody') {
    ctx.fillStyle = PIPE_DARK;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = PIPE_MAIN;
    ctx.fillRect(x + 2, y, w - 4, h);
    ctx.fillStyle = PIPE_LIGHT;
    ctx.fillRect(x + 4, y, 4, h);
  }
}

function drawCoin(ctx: CanvasRenderingContext2D, c: Coin, time: number) {
  const cx = c.x + c.w / 2;
  const cy = c.y + c.h / 2;
  // Spin animation - use animTime
  const t = c.animTime;
  const phase = Math.sin(t * 6);
  const halfW = Math.max(2, Math.abs(phase) * (c.w / 2));
  // outline
  ctx.fillStyle = '#a06000';
  ctx.beginPath();
  ctx.ellipse(cx, cy, halfW + 1, c.h / 2 + 1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fbbf00';
  ctx.beginPath();
  ctx.ellipse(cx, cy, halfW, c.h / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  // highlight
  ctx.fillStyle = '#ffd84c';
  ctx.beginPath();
  ctx.ellipse(cx - halfW * 0.3, cy, halfW * 0.5, c.h / 3, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawMushroom(ctx: CanvasRenderingContext2D, m: Mushroom, time: number) {
  if (m.type === 'oneup') {
    drawMushroomSprite(ctx, m.x, m.y, m.w, m.h, '#1f8b3a', '#7df080');
  } else if (m.type === 'fireflower') {
    drawFireFlower(ctx, m.x, m.y, m.w, m.h, time);
  } else {
    drawMushroomSprite(ctx, m.x, m.y, m.w, m.h, '#e23838', '#ffffff');
  }
}

function drawMushroomSprite(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, capColor: string, spotColor: string) {
  // stem
  ctx.fillStyle = '#f8d8a0';
  ctx.fillRect(x + w * 0.2, y + h * 0.5, w * 0.6, h * 0.5);
  ctx.fillStyle = '#c8a070';
  ctx.fillRect(x + w * 0.2, y + h * 0.5, w * 0.1, h * 0.5);
  // cap
  ctx.fillStyle = capColor;
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h * 0.5, w * 0.5, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(x, y + h * 0.45, w, h * 0.1);
  // spots
  ctx.fillStyle = spotColor;
  ctx.beginPath();
  ctx.arc(x + w * 0.25, y + h * 0.3, w * 0.12, 0, Math.PI * 2);
  ctx.arc(x + w * 0.75, y + h * 0.3, w * 0.12, 0, Math.PI * 2);
  ctx.arc(x + w * 0.5, y + h * 0.18, w * 0.13, 0, Math.PI * 2);
  ctx.fill();
  // eyes
  ctx.fillStyle = '#000';
  ctx.fillRect(x + w * 0.35, y + h * 0.6, 2, 5);
  ctx.fillRect(x + w * 0.6, y + h * 0.6, 2, 5);
  // outline
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + w * 0.2 + 0.5, y + h * 0.5 + 0.5, w * 0.6 - 1, h * 0.5 - 1);
}

function drawFireFlower(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, time: number) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  // petals
  ctx.fillStyle = '#ff6b1f';
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + time * 2;
    const px = cx + Math.cos(a) * w * 0.3;
    const py = cy + Math.sin(a) * w * 0.3;
    ctx.beginPath();
    ctx.arc(px, py, w * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }
  // center
  ctx.fillStyle = '#ffd84c';
  ctx.beginPath();
  ctx.arc(cx, cy, w * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(cx - 2, cy - 2, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy, time: number) {
  if (e.type === 'goomba') {
    drawGoomba(ctx, e, time);
  } else {
    drawKoopa(ctx, e, time);
  }
}

function drawGoomba(ctx: CanvasRenderingContext2D, e: Enemy, time: number) {
  const x = e.x;
  const y = e.y;
  const w = e.w;
  const h = e.h;

  if (e.squashed) {
    // squashed goomba - flat
    ctx.fillStyle = '#7a4810';
    ctx.fillRect(x, y + h - 8, w, 8);
    ctx.fillStyle = '#a05020';
    ctx.fillRect(x + 2, y + h - 6, w - 4, 4);
    ctx.fillStyle = '#fff';
    ctx.fillRect(x + 4, y + h - 4, 4, 2);
    ctx.fillRect(x + w - 8, y + h - 4, 4, 2);
    return;
  }

  const walkPhase = Math.sin(e.animTime * 8);
  // feet
  ctx.fillStyle = '#3a1a08';
  if (walkPhase > 0) {
    ctx.fillRect(x + 2, y + h - 4, 10, 4);
    ctx.fillRect(x + w - 12, y + h - 6, 10, 4);
  } else {
    ctx.fillRect(x + 2, y + h - 6, 10, 4);
    ctx.fillRect(x + w - 12, y + h - 4, 10, 4);
  }
  // body (mushroom cap)
  ctx.fillStyle = '#7a3818';
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h * 0.4, w * 0.5, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(x, y + h * 0.35, w, h * 0.25);
  // lighter top
  ctx.fillStyle = '#a05020';
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h * 0.35, w * 0.4, Math.PI, 0);
  ctx.fill();
  // face area (lighter)
  ctx.fillStyle = '#f0c898';
  ctx.fillRect(x + w * 0.2, y + h * 0.55, w * 0.6, h * 0.35);
  // eyes
  ctx.fillStyle = '#fff';
  ctx.fillRect(x + w * 0.28, y + h * 0.55, 6, 8);
  ctx.fillRect(x + w * 0.6, y + h * 0.55, 6, 8);
  ctx.fillStyle = '#000';
  ctx.fillRect(x + w * 0.32, y + h * 0.58, 3, 5);
  ctx.fillRect(x + w * 0.64, y + h * 0.58, 3, 5);
  // eyebrows (angry)
  ctx.fillStyle = '#000';
  ctx.fillRect(x + w * 0.24, y + h * 0.5, 8, 2);
  ctx.fillRect(x + w * 0.6, y + h * 0.5, 8, 2);
}

function drawKoopa(ctx: CanvasRenderingContext2D, e: Enemy, time: number) {
  const x = e.x;
  const y = e.y;
  const w = e.w;
  const h = e.h;

  const walkPhase = Math.sin(e.animTime * 8);
  // feet
  ctx.fillStyle = '#e23838';
  if (walkPhase > 0) {
    ctx.fillRect(x + 2, y + h - 4, 8, 4);
    ctx.fillRect(x + w - 10, y + h - 6, 8, 4);
  } else {
    ctx.fillRect(x + 2, y + h - 6, 8, 4);
    ctx.fillRect(x + w - 10, y + h - 4, 8, 4);
  }
  // shell
  ctx.fillStyle = '#1f8b3a';
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + h * 0.55, w * 0.5, h * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  // shell pattern
  ctx.fillStyle = '#0e8020';
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + h * 0.55, w * 0.35, h * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7df080';
  ctx.fillRect(x + w * 0.45, y + h * 0.5, w * 0.1, h * 0.1);
  // body/head
  ctx.fillStyle = '#f8d8a0';
  ctx.fillRect(x + w * 0.1, y + h * 0.7, w * 0.8, h * 0.2);
  // head
  ctx.fillStyle = '#1f8b3a';
  ctx.beginPath();
  ctx.arc(x + (e.dir > 0 ? w * 0.7 : w * 0.3), y + h * 0.25, w * 0.3, 0, Math.PI * 2);
  ctx.fill();
  // eye
  ctx.fillStyle = '#fff';
  const eyeX = e.dir > 0 ? x + w * 0.78 : x + w * 0.18;
  ctx.fillRect(eyeX, y + h * 0.15, 6, 8);
  ctx.fillStyle = '#000';
  ctx.fillRect(eyeX + (e.dir > 0 ? 3 : 0), y + h * 0.18, 3, 5);
}

function drawPlayer(ctx: CanvasRenderingContext2D, p: Player, time: number) {
  if (!p.alive) {
    drawPlayerDead(ctx, p, time);
    return;
  }

  // flicker if invincible
  if (p.invincibleTimer > 0) {
    const flick = Math.floor(p.invincibleTimer * 12) % 2;
    if (flick === 0) return;
  }
  // rainbow flicker if star
  let tint: string | null = null;
  if (p.starTimer > 0) {
    const colors = ['#ff5555', '#ffaa00', '#ffff00', '#00ff00', '#00aaff', '#aa00ff'];
    tint = colors[Math.floor(time * 12) % colors.length];
  }

  const x = p.x;
  const y = p.y;
  const w = p.w;
  const h = p.h;

  if (p.big) {
    drawMarioBig(ctx, x, y, w, h, p, time, tint);
  } else {
    drawMarioSmall(ctx, x, y, w, h, p, time, tint);
  }
}

function drawMarioSmall(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  p: Player,
  time: number,
  tint: string | null,
) {
  const facing = p.facing;
  const walking = Math.abs(p.vx) > 5 && p.onGround;
  const jumpFrame = !p.onGround;
  const animPhase = Math.floor(p.animTime * 10) % 2;

  // shoes
  ctx.fillStyle = tint ?? '#6a3818';
  if (jumpFrame) {
    // both feet up
    ctx.fillRect(x + 2, y + h - 6, 10, 6);
    ctx.fillRect(x + w - 12, y + h - 6, 10, 6);
  } else if (walking) {
    if (animPhase === 0) {
      ctx.fillRect(x + 2, y + h - 4, 10, 4);
      ctx.fillRect(x + w - 12, y + h - 6, 10, 6);
    } else {
      ctx.fillRect(x + 2, y + h - 6, 10, 6);
      ctx.fillRect(x + w - 12, y + h - 4, 10, 4);
    }
  } else {
    ctx.fillRect(x + 2, y + h - 4, 10, 4);
    ctx.fillRect(x + w - 12, y + h - 4, 10, 4);
  }

  // overalls (blue)
  ctx.fillStyle = tint ?? '#2050d8';
  ctx.fillRect(x + 4, y + h * 0.5, w - 8, h * 0.3);
  // overall straps
  ctx.fillStyle = tint ?? '#2050d8';
  ctx.fillRect(x + 6, y + h * 0.35, 3, h * 0.18);
  ctx.fillRect(x + w - 9, y + h * 0.35, 3, h * 0.18);
  // buttons
  ctx.fillStyle = '#ffd84c';
  ctx.fillRect(x + 6, y + h * 0.55, 2, 2);
  ctx.fillRect(x + w - 8, y + h * 0.55, 2, 2);

  // shirt (red) - arms and upper body
  ctx.fillStyle = tint ?? '#e23838';
  ctx.fillRect(x + 2, y + h * 0.35, w - 4, h * 0.18);
  // arms
  if (jumpFrame) {
    ctx.fillRect(x - 1, y + h * 0.35, 4, h * 0.15);
    ctx.fillRect(x + w - 3, y + h * 0.35, 4, h * 0.15);
  } else {
    ctx.fillRect(x - 1, y + h * 0.4, 4, h * 0.15);
    ctx.fillRect(x + w - 3, y + h * 0.4, 4, h * 0.15);
  }
  // hands (white)
  ctx.fillStyle = '#ffe0b0';
  ctx.fillRect(x - 2, y + h * 0.55, 5, 4);
  ctx.fillRect(x + w - 3, y + h * 0.55, 5, 4);

  // head (skin)
  ctx.fillStyle = '#ffd0a0';
  ctx.fillRect(x + 4, y + h * 0.15, w - 8, h * 0.25);

  // hair sideburn
  ctx.fillStyle = '#5a2810';
  if (facing > 0) {
    ctx.fillRect(x + 3, y + h * 0.18, 3, h * 0.2);
  } else {
    ctx.fillRect(x + w - 6, y + h * 0.18, 3, h * 0.2);
  }
  // eye
  ctx.fillStyle = '#000';
  if (facing > 0) {
    ctx.fillRect(x + w * 0.6, y + h * 0.22, 2, 4);
  } else {
    ctx.fillRect(x + w * 0.35, y + h * 0.22, 2, 4);
  }
  // nose
  ctx.fillStyle = '#e0a070';
  if (facing > 0) {
    ctx.fillRect(x + w - 5, y + h * 0.27, 4, 3);
  } else {
    ctx.fillRect(x + 1, y + h * 0.27, 4, 3);
  }
  // mustache
  ctx.fillStyle = '#5a2810';
  if (facing > 0) {
    ctx.fillRect(x + w - 8, y + h * 0.32, 8, 2);
  } else {
    ctx.fillRect(x, y + h * 0.32, 8, 2);
  }

  // hat (red)
  ctx.fillStyle = tint ?? '#e23838';
  ctx.fillRect(x + 2, y + h * 0.08, w - 4, h * 0.1);
  // hat brim
  if (facing > 0) {
    ctx.fillRect(x + w * 0.5, y + h * 0.15, w * 0.5, 3);
  } else {
    ctx.fillRect(x, y + h * 0.15, w * 0.5, 3);
  }
  // hat M emblem
  ctx.fillStyle = '#fff';
  ctx.font = `bold ${Math.floor(h * 0.1)}px "Courier New", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('M', x + w / 2, y + h * 0.13);
}

function drawMarioBig(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  p: Player,
  time: number,
  tint: string | null,
) {
  const facing = p.facing;
  const walking = Math.abs(p.vx) > 5 && p.onGround;
  const jumpFrame = !p.onGround;
  const animPhase = Math.floor(p.animTime * 10) % 2;

  // shoes
  ctx.fillStyle = tint ?? '#6a3818';
  if (jumpFrame) {
    ctx.fillRect(x + 2, y + h - 8, 12, 8);
    ctx.fillRect(x + w - 14, y + h - 8, 12, 8);
  } else if (walking) {
    if (animPhase === 0) {
      ctx.fillRect(x + 2, y + h - 5, 12, 5);
      ctx.fillRect(x + w - 14, y + h - 8, 12, 8);
    } else {
      ctx.fillRect(x + 2, y + h - 8, 12, 8);
      ctx.fillRect(x + w - 14, y + h - 5, 12, 5);
    }
  } else {
    ctx.fillRect(x + 2, y + h - 5, 12, 5);
    ctx.fillRect(x + w - 14, y + h - 5, 12, 5);
  }

  // overalls (blue)
  ctx.fillStyle = tint ?? '#2050d8';
  ctx.fillRect(x + 4, y + h * 0.45, w - 8, h * 0.35);
  // straps
  ctx.fillRect(x + 7, y + h * 0.3, 3, h * 0.18);
  ctx.fillRect(x + w - 10, y + h * 0.3, 3, h * 0.18);
  // buttons
  ctx.fillStyle = '#ffd84c';
  ctx.fillRect(x + 7, y + h * 0.52, 2, 2);
  ctx.fillRect(x + w - 9, y + h * 0.52, 2, 2);

  // shirt (red) - upper torso + arms
  ctx.fillStyle = tint ?? '#e23838';
  ctx.fillRect(x + 2, y + h * 0.3, w - 4, h * 0.18);
  // arms
  if (jumpFrame) {
    ctx.fillRect(x - 2, y + h * 0.3, 5, h * 0.18);
    ctx.fillRect(x + w - 3, y + h * 0.3, 5, h * 0.18);
  } else {
    ctx.fillRect(x - 2, y + h * 0.36, 5, h * 0.15);
    ctx.fillRect(x + w - 3, y + h * 0.36, 5, h * 0.15);
  }
  // hands
  ctx.fillStyle = '#ffe0b0';
  ctx.fillRect(x - 3, y + h * 0.5, 6, 5);
  ctx.fillRect(x + w - 3, y + h * 0.5, 6, 5);

  // head
  ctx.fillStyle = '#ffd0a0';
  ctx.fillRect(x + 5, y + h * 0.1, w - 10, h * 0.22);

  // sideburn
  ctx.fillStyle = '#5a2810';
  if (facing > 0) {
    ctx.fillRect(x + 4, y + h * 0.13, 3, h * 0.18);
  } else {
    ctx.fillRect(x + w - 7, y + h * 0.13, 3, h * 0.18);
  }
  // eye
  ctx.fillStyle = '#000';
  if (facing > 0) {
    ctx.fillRect(x + w * 0.62, y + h * 0.16, 2, 5);
  } else {
    ctx.fillRect(x + w * 0.33, y + h * 0.16, 2, 5);
  }
  // nose
  ctx.fillStyle = '#e0a070';
  if (facing > 0) {
    ctx.fillRect(x + w - 6, y + h * 0.2, 5, 4);
  } else {
    ctx.fillRect(x + 1, y + h * 0.2, 5, 4);
  }
  // mustache
  ctx.fillStyle = '#5a2810';
  if (facing > 0) {
    ctx.fillRect(x + w - 9, y + h * 0.27, 9, 3);
  } else {
    ctx.fillRect(x, y + h * 0.27, 9, 3);
  }

  // hat
  ctx.fillStyle = tint ?? '#e23838';
  ctx.fillRect(x + 3, y + h * 0.04, w - 6, h * 0.08);
  if (facing > 0) {
    ctx.fillRect(x + w * 0.5, y + h * 0.1, w * 0.5, 3);
  } else {
    ctx.fillRect(x, y + h * 0.1, w * 0.5, 3);
  }
  // M emblem
  ctx.fillStyle = '#fff';
  ctx.font = `bold ${Math.floor(h * 0.07)}px "Courier New", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('M', x + w / 2, y + h * 0.08);
}

function drawPlayerDead(ctx: CanvasRenderingContext2D, p: Player, time: number) {
  const x = p.x;
  const y = p.y;
  const w = p.w;
  const h = p.h;

  // simplified dead pose
  ctx.fillStyle = '#e23838';
  ctx.fillRect(x + 2, y + h * 0.08, w - 4, h * 0.1);
  if (p.facing > 0) {
    ctx.fillRect(x + w * 0.5, y + h * 0.15, w * 0.5, 3);
  } else {
    ctx.fillRect(x, y + h * 0.15, w * 0.5, 3);
  }
  // body
  ctx.fillStyle = '#2050d8';
  ctx.fillRect(x + 4, y + h * 0.4, w - 8, h * 0.4);
  // head
  ctx.fillStyle = '#ffd0a0';
  ctx.fillRect(x + 4, y + h * 0.15, w - 8, h * 0.25);
  // X eyes
  ctx.fillStyle = '#000';
  ctx.fillRect(x + w * 0.35, y + h * 0.22, 2, 4);
  ctx.fillRect(x + w * 0.6, y + h * 0.22, 2, 4);
  // mustache
  ctx.fillStyle = '#5a2810';
  ctx.fillRect(x + w * 0.25, y + h * 0.3, w * 0.5, 2);
}

function drawFlag(ctx: CanvasRenderingContext2D, flag: { x: number; y: number; h: number; lowered: number }, time: number) {
  // pole
  ctx.fillStyle = '#bdbdbd';
  ctx.fillRect(flag.x - 2, flag.y, 4, flag.h);
  // ball on top
  ctx.fillStyle = '#1f8b3a';
  ctx.beginPath();
  ctx.arc(flag.x, flag.y - 2, 6, 0, Math.PI * 2);
  ctx.fill();
  // flag triangle - lowered position based on `lowered`
  const flagY = flag.y + 10 + flag.lowered;
  const wave = Math.sin(time * 4) * 2;
  ctx.fillStyle = '#1f8b3a';
  ctx.beginPath();
  ctx.moveTo(flag.x, flagY);
  ctx.lineTo(flag.x - 30 + wave, flagY + 10);
  ctx.lineTo(flag.x, flagY + 20);
  ctx.fill();
  ctx.fillStyle = '#7df080';
  ctx.beginPath();
  ctx.moveTo(flag.x, flagY + 2);
  ctx.lineTo(flag.x - 24 + wave, flagY + 10);
  ctx.lineTo(flag.x, flagY + 18);
  ctx.fill();

  // base (castle-style block)
  ctx.fillStyle = '#9a7b3a';
  const baseY = flag.y + flag.h;
  ctx.fillRect(flag.x - 12, baseY, 24, 8);
  ctx.fillStyle = '#7a5b1a';
  ctx.fillRect(flag.x - 12, baseY, 4, 8);
  ctx.fillRect(flag.x + 8, baseY, 4, 8);
}
