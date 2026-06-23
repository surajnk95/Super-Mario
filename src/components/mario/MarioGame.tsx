'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { GameState, GameStatus } from './types';
import { VIEW_W, VIEW_H, STARTING_LIVES } from './constants';
import { LEVELS } from './levels';
import { createInitialState, update } from './engine';
import { render } from './renderer';
import { audio } from './audio';

interface InputState {
  left: boolean;
  right: boolean;
  jump: boolean;
  run: boolean;
  jumpPressed: boolean;
}

export default function MarioGame() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<GameState | null>(null);
  const inputRef = useRef<InputState>({ left: false, right: false, jump: false, run: false, jumpPressed: false });
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const timeRef = useRef<number>(0);
  const [status, setStatus] = useState<GameStatus>('menu');
  const [score, setScore] = useState(0);
  const [coins, setCoins] = useState(0);
  const [lives, setLives] = useState(STARTING_LIVES);
  const [time, setTime] = useState(300);
  const [world, setWorld] = useState(LEVELS[0].name);
  const [muted, setMuted] = useState(false);
  const [levelIndex, setLevelIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isFullscreenFallback, setIsFullscreenFallback] = useState(false);

  // Sync UI state from game state
  const syncUI = useCallback(() => {
    const s = stateRef.current;
    if (!s) return;
    setScore(s.score);
    setCoins(s.coinCount);
    setLives(s.lives);
    setTime(Math.ceil(s.time));
    setWorld(s.worldText);
    setStatus(s.status);
    setLevelIndex(s.levelIndex);
  }, []);

  const startGame = useCallback(() => {
    audio.init();
    audio.resume();
    audio.setMuted(muted);
    const s = createInitialState(LEVELS[0], 0, STARTING_LIVES, 0, 0);
    stateRef.current = s;
    audio.startMusic();
    syncUI();
  }, [muted, syncUI]);

  const nextLevel = useCallback(() => {
    const s = stateRef.current;
    if (!s) return;
    const nextIdx = s.levelIndex + 1;
    if (nextIdx >= LEVELS.length) {
      // Already won, stay on won
      return;
    }
    const ns = createInitialState(LEVELS[nextIdx], nextIdx, s.lives, s.score, s.coinCount);
    stateRef.current = ns;
    audio.startMusic();
    syncUI();
  }, [syncUI]);

  const restartGame = useCallback(() => {
    audio.init();
    audio.resume();
    const s = createInitialState(LEVELS[0], 0, STARTING_LIVES, 0, 0);
    stateRef.current = s;
    audio.startMusic();
    syncUI();
  }, [syncUI]);

  const restartLevel = useCallback(() => {
    const s = stateRef.current;
    if (!s || s.status === 'menu' || s.status === 'gameover') {
      restartGame();
      return;
    }
    audio.init();
    audio.resume();
    const ns = createInitialState(LEVELS[s.levelIndex], s.levelIndex, s.lives, s.score, s.coinCount);
    stateRef.current = ns;
    audio.startMusic();
    syncUI();
  }, [restartGame, syncUI]);

  const toggleMute = useCallback(() => {
    const m = !muted;
    setMuted(m);
    audio.setMuted(m);
  }, [muted]);

  const toggleFullscreen = useCallback(() => {
    const root = rootRef.current;
    if (!root) return;
    if (document.fullscreenElement || root.classList.contains('mario-fullscreen-fallback')) {
      root.classList.remove('mario-fullscreen-fallback');
      setIsFullscreenFallback(false);
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    } else {
      root.requestFullscreen().catch(() => {
        root.classList.add('mario-fullscreen-fallback');
        setIsFullscreenFallback(true);
      });
    }
  }, []);

  const togglePause = useCallback(() => {
    const s = stateRef.current;
    if (!s || s.status !== 'playing') return;
    s.paused = !s.paused;
    if (s.paused) {
      audio.stopMusic();
    } else {
      audio.startMusic();
    }
  }, []);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === rootRef.current);
      if (document.fullscreenElement) {
        rootRef.current?.classList.remove('mario-fullscreen-fallback');
        setIsFullscreenFallback(false);
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    onFullscreenChange();
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  // Main game loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let frameCount = 0;
    const loop = (t: number) => {
      const dt = lastTimeRef.current ? (t - lastTimeRef.current) / 1000 : 1 / 60;
      lastTimeRef.current = t;
      timeRef.current = t / 1000;

      const s = stateRef.current;
      if (s) {
        const input = { ...inputRef.current };
        update(s, dt, input);
        // clear jumpPressed after consuming
        inputRef.current.jumpPressed = false;

        render(ctx, s, timeRef.current);

        // Update UI occasionally (every 6 frames)
        frameCount++;
        if (frameCount % 6 === 0) {
          syncUI();
        }
        // Detect status transitions
        if (s.status === 'won' && status !== 'won') {
          syncUI();
        }
      } else {
        // Render menu background
        renderMenuBg(ctx, t / 1000);
      }

      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // Keyboard input
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' ', 'a', 'd', 'w', 's', 'z', 'x', 'shift', 'p', 'm', 'r', 'f'].includes(key)) {
        e.preventDefault();
      }
      if (key === 'arrowleft' || key === 'a') inputRef.current.left = true;
      if (key === 'arrowright' || key === 'd') inputRef.current.right = true;
      if (key === 'arrowup' || key === 'w' || key === ' ' || key === 'z') {
        if (!inputRef.current.jump) inputRef.current.jumpPressed = true;
        inputRef.current.jump = true;
      }
      if (key === 'shift' || key === 'x') inputRef.current.run = true;
      if (key === 'p') togglePause();
      if (key === 'm') toggleMute();
      if (key === 'r') restartLevel();
      if (key === 'f') toggleFullscreen();
      // Enter to start / continue
      if (key === 'enter') {
        const s = stateRef.current;
        if (!s || s.status === 'menu') {
          startGame();
        } else if (s.status === 'gameover') {
          restartGame();
        } else if (s.status === 'won') {
          // restart from level 0
          restartGame();
        }
      }
    };
    const up = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key === 'arrowleft' || key === 'a') inputRef.current.left = false;
      if (key === 'arrowright' || key === 'd') inputRef.current.right = false;
      if (key === 'arrowup' || key === 'w' || key === ' ' || key === 'z') inputRef.current.jump = false;
      if (key === 'shift' || key === 'x') inputRef.current.run = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [startGame, restartGame, restartLevel, toggleFullscreen, togglePause, toggleMute]);

  // Touch / button controls for mobile
  const setBtn = (key: 'left' | 'right' | 'jump' | 'run', value: boolean) => {
    if (key === 'jump') {
      if (value && !inputRef.current.jump) inputRef.current.jumpPressed = true;
      inputRef.current.jump = value;
    } else {
      inputRef.current[key] = value;
    }
  };

  const isFinalWin = status === 'won' && levelIndex >= LEVELS.length - 1;
  const showNextLevelBtn = status === 'won' && levelIndex < LEVELS.length - 1;

  return (
    <div
      ref={rootRef}
      className="mario-game-root relative mx-auto"
      style={{
        touchAction: 'none',
        width: 'min(calc(100vw - 16px), calc((100vh - 96px) * 5 / 3), 1320px)',
        maxWidth: 'none',
      }}
    >
      {/* HUD */}
      <div className="mb-3 flex items-center justify-between gap-3 text-sm font-mono select-none">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="bg-black/80 text-white px-3 py-1.5 rounded">
            <span className="text-amber-400">MARIO</span>
            <div className="text-base font-bold leading-tight">{String(score).padStart(6, '0')}</div>
          </div>
          <div className="bg-black/80 text-white px-3 py-1.5 rounded flex items-center gap-1">
            <span className="text-amber-400 inline-block w-3 h-3 rounded-full bg-amber-400" />
            <span className="text-base font-bold leading-tight">×{String(coins).padStart(2, '0')}</span>
          </div>
          <div className="bg-black/80 text-white px-3 py-1.5 rounded">
            <span className="text-amber-400">WORLD</span>
            <div className="text-base font-bold leading-tight">{world}</div>
          </div>
          <div className="bg-black/80 text-white px-3 py-1.5 rounded">
            <span className="text-amber-400">TIME</span>
            <div className={`text-base font-bold leading-tight ${time <= 50 ? 'text-red-400' : ''}`}>{String(time).padStart(3, '0')}</div>
          </div>
          <div className="bg-black/80 text-white px-3 py-1.5 rounded">
            <span className="text-amber-400">LIVES</span>
            <div className="text-base font-bold leading-tight">×{lives}</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={restartLevel}
            className="px-3 py-1.5 rounded bg-amber-500 hover:bg-amber-600 text-black text-xs font-bold transition-colors"
            aria-label="Restart level"
          >
            RESTART
          </button>
          <button
            onClick={togglePause}
            className="px-3 py-1.5 rounded bg-amber-500 hover:bg-amber-600 text-black text-xs font-bold transition-colors"
            aria-label="Pause"
          >
            PAUSE
          </button>
          <button
            onClick={toggleMute}
            className="px-3 py-1.5 rounded bg-amber-500 hover:bg-amber-600 text-black text-xs font-bold transition-colors"
            aria-label="Mute"
          >
            {muted ? '🔇' : '🔊'}
          </button>
          <button
            onClick={toggleFullscreen}
            className="px-3 py-1.5 rounded bg-amber-500 hover:bg-amber-600 text-black text-xs font-bold transition-colors"
            aria-label="Fullscreen"
          >
            {isFullscreen || isFullscreenFallback ? 'EXIT' : 'FULL'}
          </button>
        </div>
      </div>

      {/* Game canvas */}
      <div className="mario-canvas-wrap relative rounded-lg overflow-hidden shadow-2xl border-4 border-red-900" style={{ background: '#5c94fc' }}>
        <canvas
          ref={canvasRef}
          width={VIEW_W}
          height={VIEW_H}
          className="block w-full h-auto"
          style={{ imageRendering: 'pixelated', aspectRatio: `${VIEW_W} / ${VIEW_H}` }}
        />

        {/* Overlay screens */}
        {status === 'menu' && (
          <Overlay>
            <div className="text-center px-6 py-8 max-w-xl">
              <h1 className="text-5xl sm:text-6xl font-black text-red-600 drop-shadow-[3px_3px_0_#000] tracking-tight mb-2">
                SUPER MARIO: NIGHTFALL
              </h1>
              <p className="text-red-200 text-lg font-mono mb-6">Adult Arcade Edition</p>
              <div className="bg-black/70 rounded-lg p-4 mb-6 text-left text-white font-mono text-sm space-y-1">
                <div className="font-bold text-amber-400 mb-2">CONTROLS</div>
                <div>← → / A D — Move</div>
                <div>↑ / W / Space / Z — Jump (hold for higher)</div>
                <div>Shift / X — Run</div>
                <div>P — Pause · M — Mute · R — Restart · F — Fullscreen</div>
                <div className="mt-2 text-amber-300">📱 Touch controls appear on mobile</div>
              </div>
              <button
                onClick={startGame}
                className="px-8 py-3 bg-red-600 hover:bg-red-700 text-white text-xl font-black rounded-lg shadow-lg transition-transform hover:scale-105 active:scale-95"
              >
                ▶ START GAME
              </button>
              <p className="text-white/80 text-xs mt-3 font-mono">or press ENTER</p>
            </div>
          </Overlay>
        )}

        {status === 'paused' && (
          <Overlay>
            <div className="text-center">
              <h2 className="text-5xl font-black text-white drop-shadow-[3px_3px_0_#000] mb-4">PAUSED</h2>
              <button
                onClick={togglePause}
                className="px-6 py-2 bg-amber-500 hover:bg-amber-600 text-black font-bold rounded-lg"
              >
                RESUME
              </button>
            </div>
          </Overlay>
        )}

        {status === 'gameover' && (
          <Overlay>
            <div className="text-center">
              <h2 className="text-5xl font-black text-red-500 drop-shadow-[3px_3px_0_#000] mb-4">GAME OVER</h2>
              <p className="text-white font-mono mb-1">Final Score: <span className="text-amber-400 font-bold">{score}</span></p>
              <p className="text-white font-mono mb-6">Coins Collected: <span className="text-amber-400 font-bold">{coins}</span></p>
              <button
                onClick={restartGame}
                className="px-8 py-3 bg-red-600 hover:bg-red-700 text-white text-xl font-black rounded-lg shadow-lg transition-transform hover:scale-105 active:scale-95"
              >
                ↻ TRY AGAIN
              </button>
              <p className="text-white/80 text-xs mt-3 font-mono">or press ENTER</p>
            </div>
          </Overlay>
        )}

        {status === 'won' && (
          <Overlay>
            <div className="text-center px-6">
              {isFinalWin ? (
                <>
                  <h2 className="text-5xl font-black text-amber-400 drop-shadow-[3px_3px_0_#000] mb-3">NIGHTFALL CLEARED</h2>
                  <p className="text-white font-mono mb-1 text-lg">Thank you for playing!</p>
                  <p className="text-white font-mono mb-1">Final Score: <span className="text-amber-400 font-bold">{score}</span></p>
                  <p className="text-white font-mono mb-6">Coins Collected: <span className="text-amber-400 font-bold">{coins}</span></p>
                  <button
                    onClick={restartGame}
                    className="px-8 py-3 bg-amber-500 hover:bg-amber-600 text-black text-xl font-black rounded-lg shadow-lg transition-transform hover:scale-105 active:scale-95"
                  >
                    ↻ PLAY AGAIN
                  </button>
                </>
              ) : (
                <>
                  <h2 className="text-4xl font-black text-amber-400 drop-shadow-[3px_3px_0_#000] mb-3">LEVEL COMPLETE!</h2>
                  <p className="text-white font-mono mb-1">Score: <span className="text-amber-400 font-bold">{score}</span></p>
                  <p className="text-white font-mono mb-1">Coins: <span className="text-amber-400 font-bold">{coins}</span></p>
                  <p className="text-white font-mono mb-6">Lives: <span className="text-amber-400 font-bold">{lives}</span></p>
                  <button
                    onClick={nextLevel}
                    className="px-8 py-3 bg-green-600 hover:bg-green-700 text-white text-xl font-black rounded-lg shadow-lg transition-transform hover:scale-105 active:scale-95"
                  >
                    ▶ NEXT LEVEL
                  </button>
                </>
              )}
            </div>
          </Overlay>
        )}

        {status === 'dead' && (
          <Overlay>
            <div className="text-center">
              <h2 className="text-4xl font-black text-white drop-shadow-[3px_3px_0_#000] mb-2">YOU DIED</h2>
              <p className="text-white font-mono">Lives remaining: <span className="text-amber-400 font-bold">{Math.max(0, lives - 1)}</span></p>
            </div>
          </Overlay>
        )}

        {status === 'levelcomplete' && (
          <Overlay>
            <div className="text-center">
              <h2 className="text-4xl font-black text-amber-400 drop-shadow-[3px_3px_0_#000] mb-2">LEVEL CLEAR!</h2>
              <p className="text-white font-mono">Time bonus added to score</p>
            </div>
          </Overlay>
        )}
      </div>

      {/* Mobile / touch controls */}
      <div className="mario-touch-react mt-4 grid grid-cols-2 gap-3 sm:hidden select-none">
        <div className="flex gap-2 justify-start">
          <TouchBtn label="◀" onDown={() => setBtn('left', true)} onUp={() => setBtn('left', false)} />
          <TouchBtn label="▶" onDown={() => setBtn('right', true)} onUp={() => setBtn('right', false)} />
        </div>
        <div className="flex gap-2 justify-end">
          <TouchBtn label="RUN" small onDown={() => setBtn('run', true)} onUp={() => setBtn('run', false)} />
          <TouchBtn label="JUMP" onDown={() => setBtn('jump', true)} onUp={() => setBtn('jump', false)} />
        </div>
      </div>

      {/* Desktop hint */}
      <div className="mt-3 hidden sm:block text-center text-xs text-muted-foreground font-mono">
        Arrow keys to move · Space/Up to jump · Shift to run · P pause · M mute · R restart · F fullscreen
      </div>
    </div>
  );
}

function Overlay({ children }: { children: React.ReactNode }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm z-10">
      {children}
    </div>
  );
}

function TouchBtn({
  label,
  onDown,
  onUp,
  small,
}: {
  label: string;
  onDown: () => void;
  onUp: () => void;
  small?: boolean;
}) {
  return (
    <button
      onPointerDown={(e) => {
        e.preventDefault();
        onDown();
      }}
      onPointerUp={(e) => {
        e.preventDefault();
        onUp();
      }}
      onPointerLeave={() => onUp()}
      onPointerCancel={() => onUp()}
      className={`${small ? 'w-20 h-14 text-xs' : 'w-16 h-16 text-2xl'} bg-amber-500/90 active:bg-amber-600 text-black font-black rounded-lg shadow-lg flex items-center justify-center select-none touch-none`}
      data-small={small ? 'true' : undefined}
    >
      {label}
    </button>
  );
}

// Menu background animation
function renderMenuBg(ctx: CanvasRenderingContext2D, time: number) {
  const w = VIEW_W;
  const h = VIEW_H;
  // Sky gradient
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#5c94fc');
  grad.addColorStop(1, '#9bc9ff');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Ground
  const groundY = h - 64;
  ctx.fillStyle = '#c8702c';
  ctx.fillRect(0, groundY, w, 64);
  ctx.fillStyle = '#a04020';
  for (let x = 0; x < w; x += 32) {
    ctx.fillRect(x, groundY, 2, 64);
  }
  ctx.fillStyle = '#e08a4c';
  ctx.fillRect(0, groundY, w, 6);

  // Moving clouds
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

  // Floating bricks and question blocks
  const blockX = 200 + Math.sin(time) * 10;
  ctx.fillStyle = '#fbbf00';
  ctx.fillRect(blockX, 280, 32, 32);
  ctx.fillStyle = '#a06000';
  ctx.fillRect(blockX + 3, 283, 3, 3);
  ctx.fillRect(blockX + 26, 283, 3, 3);
  ctx.fillRect(blockX + 3, 306, 3, 3);
  ctx.fillRect(blockX + 26, 306, 3, 3);
  ctx.fillStyle = '#a06000';
  ctx.font = 'bold 18px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', blockX + 16, 297);

  // Coin
  const coinX = 500 + Math.sin(time * 1.5) * 30;
  ctx.fillStyle = '#a06000';
  ctx.beginPath();
  ctx.ellipse(coinX, 220, 11, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fbbf00';
  ctx.beginPath();
  ctx.ellipse(coinX, 220, 10, 10, 0, 0, Math.PI * 2);
  ctx.fill();
}
