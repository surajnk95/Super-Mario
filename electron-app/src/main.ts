// Standalone game entry — vanilla JS, no React/Next.js
// Mirrors the MarioGame.tsx React component but as plain DOM.
import { GameState, GameStatus } from './types';
import { VIEW_W, VIEW_H, STARTING_LIVES } from './constants';
import { LEVELS } from './levels';
import { createInitialState, update } from './engine';
import { render as renderCanvas } from './game-renderer';
import { audio } from './audio';

interface InputState {
  left: boolean;
  right: boolean;
  jump: boolean;
  run: boolean;
  jumpPressed: boolean;
}

export function mountGame(root: HTMLElement) {
  root.innerHTML = `
    <div class="mario-root">
      <div class="mario-hud">
        <div class="mario-hud-item"><span class="lbl">MARIO</span><span class="val" data-score>000000</span></div>
        <div class="mario-hud-item"><span class="coin-icon"></span><span class="val" data-coins>×00</span></div>
        <div class="mario-hud-item"><span class="lbl">WORLD</span><span class="val" data-world>WORLD 1-1</span></div>
        <div class="mario-hud-item"><span class="lbl">TIME</span><span class="val" data-time>300</span></div>
        <div class="mario-hud-item"><span class="lbl">LIVES</span><span class="val" data-lives>×3</span></div>
        <div class="mario-hud-spacer"></div>
        <button class="mario-btn" data-restart>RESTART</button>
        <button class="mario-btn" data-pause>PAUSE</button>
        <button class="mario-btn" data-mute>🔊</button>
        <button class="mario-btn" data-fullscreen>FULL</button>
      </div>
      <div class="mario-canvas-wrap">
        <canvas width="${VIEW_W}" height="${VIEW_H}" data-canvas></canvas>
        <div class="mario-overlay" data-overlay></div>
      </div>
      <div class="mario-touch">
        <div class="mario-touch-left">
          <button class="mario-tbtn" data-tbtn="left">◀</button>
          <button class="mario-tbtn" data-tbtn="right">▶</button>
        </div>
        <div class="mario-touch-right">
          <button class="mario-tbtn small" data-tbtn="run">RUN</button>
          <button class="mario-tbtn" data-tbtn="jump">JUMP</button>
        </div>
      </div>
      <div class="mario-hint">Arrow keys to move · Space/Up to jump · Shift to run · P pause · M mute · R restart · F fullscreen</div>
    </div>
  `;

  const canvas = root.querySelector<HTMLCanvasElement>('[data-canvas]')!;
  const ctx = canvas.getContext('2d')!;
  const overlay = root.querySelector<HTMLDivElement>('[data-overlay]')!;
  const scoreEl = root.querySelector<HTMLElement>('[data-score]')!;
  const coinsEl = root.querySelector<HTMLElement>('[data-coins]')!;
  const worldEl = root.querySelector<HTMLElement>('[data-world]')!;
  const timeEl = root.querySelector<HTMLElement>('[data-time]')!;
  const livesEl = root.querySelector<HTMLElement>('[data-lives]')!;
  const restartBtn = root.querySelector<HTMLButtonElement>('[data-restart]')!;
  const pauseBtn = root.querySelector<HTMLButtonElement>('[data-pause]')!;
  const muteBtn = root.querySelector<HTMLButtonElement>('[data-mute]')!;
  const fullscreenBtn = root.querySelector<HTMLButtonElement>('[data-fullscreen]')!;

  const stateRef: { current: GameState | null } = { current: null };
  const input: InputState = { left: false, right: false, jump: false, run: false, jumpPressed: false };
  let lastTime = 0;
  let rafId: number | null = null;
  let muted = false;
  let uiStatus: GameStatus = 'menu';

  const syncUI = () => {
    const s = stateRef.current;
    if (!s) return;
    scoreEl.textContent = String(s.score).padStart(6, '0');
    coinsEl.textContent = '×' + String(s.coinCount).padStart(2, '0');
    worldEl.textContent = s.worldText;
    const t = Math.ceil(s.time);
    timeEl.textContent = String(t).padStart(3, '0');
    timeEl.style.color = t <= 50 ? '#ef4444' : '';
    livesEl.textContent = '×' + s.lives;
    if (s.status !== uiStatus) {
      uiStatus = s.status;
      renderOverlay();
    }
  };

  const startGame = () => {
    audio.init();
    audio.resume();
    audio.setMuted(muted);
    stateRef.current = createInitialState(LEVELS[0], 0, STARTING_LIVES, 0, 0);
    audio.startMusic();
    syncUI();
  };

  const restartGame = () => {
    audio.init();
    audio.resume();
    stateRef.current = createInitialState(LEVELS[0], 0, STARTING_LIVES, 0, 0);
    audio.startMusic();
    syncUI();
  };

  const restartLevel = () => {
    const s = stateRef.current;
    if (!s || s.status === 'menu' || s.status === 'gameover') {
      restartGame();
      return;
    }
    audio.init();
    audio.resume();
    stateRef.current = createInitialState(LEVELS[s.levelIndex], s.levelIndex, s.lives, s.score, s.coinCount);
    audio.startMusic();
    syncUI();
  };

  const nextLevel = () => {
    const s = stateRef.current;
    if (!s) return;
    const nextIdx = s.levelIndex + 1;
    if (nextIdx >= LEVELS.length) return;
    stateRef.current = createInitialState(LEVELS[nextIdx], nextIdx, s.lives, s.score, s.coinCount);
    audio.startMusic();
    syncUI();
  };

  const togglePause = () => {
    const s = stateRef.current;
    if (!s || s.status !== 'playing') return;
    s.paused = !s.paused;
    if (s.paused) audio.stopMusic();
    else audio.startMusic();
  };

  const toggleMute = () => {
    muted = !muted;
    audio.setMuted(muted);
    muteBtn.textContent = muted ? '🔇' : '🔊';
  };

  const toggleFullscreen = () => {
    const gameRoot = root.querySelector<HTMLElement>('.mario-root');
    if (!gameRoot) return;
    if (document.fullscreenElement || gameRoot.classList.contains('mario-fullscreen-fallback')) {
      gameRoot.classList.remove('mario-fullscreen-fallback');
      fullscreenBtn.textContent = 'FULL';
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    } else {
      gameRoot.requestFullscreen().catch(() => {
        gameRoot.classList.add('mario-fullscreen-fallback');
        fullscreenBtn.textContent = 'EXIT';
      });
    }
  };

  const onFullscreenChange = () => {
    fullscreenBtn.textContent = document.fullscreenElement ? 'EXIT' : 'FULL';
    if (document.fullscreenElement) {
      root.querySelector<HTMLElement>('.mario-root')?.classList.remove('mario-fullscreen-fallback');
    }
  };
  document.addEventListener('fullscreenchange', onFullscreenChange);

  restartBtn.addEventListener('click', restartLevel);
  pauseBtn.addEventListener('click', togglePause);
  muteBtn.addEventListener('click', toggleMute);
  fullscreenBtn.addEventListener('click', toggleFullscreen);

  const renderOverlay = () => {
    const s = stateRef.current;
    const status = s ? s.status : 'menu';
    const levelIndex = s ? s.levelIndex : 0;
    const score = s ? s.score : 0;
    const coins = s ? s.coinCount : 0;
    const lives = s ? s.lives : 3;
    const isFinalWin = status === 'won' && levelIndex >= LEVELS.length - 1;
    const showNext = status === 'won' && levelIndex < LEVELS.length - 1;

    if (status === 'playing' || status === 'dead' || status === 'levelcomplete') {
      if (status === 'dead') {
        overlay.classList.add('show');
        overlay.innerHTML = `<div class="mario-ov-box"><h2>YOU DIED</h2><p>Lives remaining: <b style="color:#fbbf24">×${Math.max(0, lives - 1)}</b></p></div>`;
      } else if (status === 'levelcomplete') {
        overlay.classList.add('show');
        overlay.innerHTML = `<div class="mario-ov-box"><h2 style="color:#fbbf24">LEVEL CLEAR!</h2><p>Time bonus added to score</p></div>`;
      } else {
        overlay.classList.remove('show');
        overlay.innerHTML = '';
      }
      return;
    }

    overlay.classList.add('show');
    if (status === 'menu') {
      overlay.innerHTML = `
        <div class="mario-ov-box wide">
          <h1 class="mario-title">SUPER MARIO: NIGHTFALL</h1>
          <p class="mario-sub">Adult Arcade Edition</p>
          <div class="mario-controls">
            <div class="mario-ctrl-title">CONTROLS</div>
            <div>← → / A D — Move</div>
            <div>↑ / W / Space / Z — Jump (hold for higher)</div>
            <div>Shift / X — Run</div>
            <div>P — Pause · M — Mute · R — Restart · F — Fullscreen</div>
          </div>
          <button class="mario-cta" data-action="start">▶ START GAME</button>
          <p class="mario-tip">or press ENTER</p>
        </div>`;
    } else if (status === 'paused') {
      overlay.innerHTML = `<div class="mario-ov-box"><h2>PAUSED</h2><button class="mario-cta" data-action="resume">RESUME</button></div>`;
    } else if (status === 'gameover') {
      overlay.innerHTML = `
        <div class="mario-ov-box">
          <h2 class="mario-red">GAME OVER</h2>
          <p>Final Score: <b style="color:#fbbf24">${score}</b></p>
          <p>Coins Collected: <b style="color:#fbbf24">${coins}</b></p>
          <button class="mario-cta" data-action="restart">↻ TRY AGAIN</button>
          <p class="mario-tip">or press ENTER</p>
        </div>`;
    } else if (status === 'won') {
      if (isFinalWin) {
        overlay.innerHTML = `
          <div class="mario-ov-box">
            <h2 class="mario-gold">NIGHTFALL CLEARED</h2>
            <p class="mario-lg">Thank you for playing!</p>
            <p>Final Score: <b style="color:#fbbf24">${score}</b></p>
            <p>Coins Collected: <b style="color:#fbbf24">${coins}</b></p>
            <button class="mario-cta gold" data-action="restart">↻ PLAY AGAIN</button>
          </div>`;
      } else if (showNext) {
        overlay.innerHTML = `
          <div class="mario-ov-box">
            <h2 class="mario-gold">LEVEL COMPLETE!</h2>
            <p>Score: <b style="color:#fbbf24">${score}</b></p>
            <p>Coins: <b style="color:#fbbf24">${coins}</b></p>
            <p>Lives: <b style="color:#fbbf24">${lives}</b></p>
            <button class="mario-cta green" data-action="next">▶ NEXT LEVEL</button>
          </div>`;
      }
    }
  };

  overlay.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const action = t.getAttribute('data-action');
    if (action === 'start') startGame();
    else if (action === 'restart') restartGame();
    else if (action === 'next') nextLevel();
    else if (action === 'resume') togglePause();
  });

  // Keyboard
  const down = (e: KeyboardEvent) => {
    const key = e.key.toLowerCase();
    if (['arrowleft','arrowright','arrowup','arrowdown',' ','a','d','w','s','z','x','shift','p','m','r','f'].includes(key)) e.preventDefault();
    if (key === 'arrowleft' || key === 'a') input.left = true;
    if (key === 'arrowright' || key === 'd') input.right = true;
    if (key === 'arrowup' || key === 'w' || key === ' ' || key === 'z') {
      if (!input.jump) input.jumpPressed = true;
      input.jump = true;
    }
    if (key === 'shift' || key === 'x') input.run = true;
    if (key === 'p') togglePause();
    if (key === 'm') toggleMute();
    if (key === 'r') restartLevel();
    if (key === 'f') toggleFullscreen();
    if (key === 'enter') {
      const s = stateRef.current;
      if (!s || s.status === 'menu') startGame();
      else if (s.status === 'gameover') restartGame();
      else if (s.status === 'won') restartGame();
    }
  };
  const up = (e: KeyboardEvent) => {
    const key = e.key.toLowerCase();
    if (key === 'arrowleft' || key === 'a') input.left = false;
    if (key === 'arrowright' || key === 'd') input.right = false;
    if (key === 'arrowup' || key === 'w' || key === ' ' || key === 'z') input.jump = false;
    if (key === 'shift' || key === 'x') input.run = false;
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);

  // Touch controls
  const setBtn = (key: 'left' | 'right' | 'jump' | 'run', value: boolean) => {
    if (key === 'jump') {
      if (value && !input.jump) input.jumpPressed = true;
      input.jump = value;
    } else {
      input[key] = value;
    }
  };
  root.querySelectorAll<HTMLButtonElement>('[data-tbtn]').forEach((btn) => {
    const key = btn.getAttribute('data-tbtn') as 'left' | 'right' | 'jump' | 'run';
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); setBtn(key, true); });
    btn.addEventListener('pointerup', (e) => { e.preventDefault(); setBtn(key, false); });
    btn.addEventListener('pointerleave', () => setBtn(key, false));
    btn.addEventListener('pointercancel', () => setBtn(key, false));
  });

  // Menu background animation
  const renderMenuBg = (time: number) => {
    const w = VIEW_W, h = VIEW_H;
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#5c94fc');
    grad.addColorStop(1, '#9bc9ff');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    const groundY = h - 64;
    ctx.fillStyle = '#c8702c';
    ctx.fillRect(0, groundY, w, 64);
    ctx.fillStyle = '#a04020';
    for (let x = 0; x < w; x += 32) ctx.fillRect(x, groundY, 2, 64);
    ctx.fillStyle = '#e08a4c';
    ctx.fillRect(0, groundY, w, 6);
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 4; i++) {
      const cx = ((i * 250 + time * 20) % (w + 200)) - 100;
      const cy = 60 + i * 30;
      ctx.beginPath();
      ctx.arc(cx, cy, 14, 0, Math.PI * 2);
      ctx.arc(cx + 18, cy - 4, 18, 0, Math.PI * 2);
      ctx.arc(cx + 40, cy, 15, 0, Math.PI * 2);
      ctx.arc(cx + 22, cy + 8, 14, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  let frameCount = 0;
  const loop = (t: number) => {
    const dt = lastTime ? (t - lastTime) / 1000 : 1 / 60;
    lastTime = t;
    const time = t / 1000;
    const s = stateRef.current;
    if (s) {
      update(s, dt, input);
      input.jumpPressed = false;
      renderCanvas(ctx, s, time);
      frameCount++;
      if (frameCount % 6 === 0) syncUI();
    } else {
      renderMenuBg(time);
    }
    rafId = requestAnimationFrame(loop);
  };
  rafId = requestAnimationFrame(loop);

  renderOverlay();

  return () => {
    if (rafId) cancelAnimationFrame(rafId);
    document.removeEventListener('fullscreenchange', onFullscreenChange);
    window.removeEventListener('keydown', down);
    window.removeEventListener('keyup', up);
  };
}
