# 🍄 Super Mario — Canvas Platformer

A fan-made Super Mario-style platformer game built with **Next.js 16 + HTML5 Canvas**, packaged as desktop apps for **Windows, macOS, and Linux** using Electron.

![Super Mario Gameplay](https://img.shields.io/badge/Platform-Web%20%7C%20Win%20%7C%20macOS%20%7C%20Linux-blue) ![License](https://img.shields.io/badge/License-MIT-green) ![Next.js](https://img.shields.io/badge/Next.js-16-black)

## 🎮 Play Now

Three ways to play — pick your favorite:

### 1. Web (instant, no install)
Open the live preview or run locally:
```bash
bun install
bun run dev
```
Open http://localhost:3000 in your browser.

### 2. Single HTML file (download & double-click)
Grab `SuperMario-game.html` from the [latest release](../../releases) — 43 KB, runs in any browser on any OS, zero install.

### 3. Native desktop app
Download the installer for your OS from the [latest release](../../releases):
- **Windows**: `SuperMario-Setup-1.0.0.exe` (98 MB) — self-extracting installer
- **macOS**: `SuperMario-1.0.0.dmg` — built via GitHub Actions (see below)
- **Linux**: `SuperMario-1.0.0.AppImage` (121 MB) or `.deb` (95 MB)

## ✨ Features

- 🎯 **3 levels** with increasing difficulty (World 1-1, 1-2, 1-3)
- 🏃 **Authentic platformer physics** — variable jump height, coyote time, jump buffering, run acceleration
- 👾 **Enemies** — Goombas and Koopas with stomp mechanics and edge-detection AI
- 🍄 **Power-ups** — Super Mushroom (grow), Fire Flower, 1-Up, Star (invincibility with rainbow effect)
- 🪙 **Coins** — collect 100 for an extra life; pop from question blocks
- 🧱 **Interactive blocks** — question blocks, breakable bricks (when big), pipes, hard stone
- 🚩 **Flagpole finish** — slide down, walk to castle, time bonus
- 🎵 **Procedural chiptune soundtrack** and SFX (Web Audio API, no external audio files)
- 📱 **Mobile-friendly** — touch controls for left/right/jump/run on small screens
- 🎨 **Hand-drawn pixel sprites** rendered procedurally on canvas (no image assets)

## 🎯 Controls

| Action | Keyboard | Touch |
|---|---|---|
| Move | `←` `→` or `A` `D` | ◀ ▶ buttons |
| Jump (hold = higher) | `↑`, `W`, `Space`, or `Z` | JUMP button |
| Run | `Shift` or `X` | RUN button |
| Pause | `P` | PAUSE button |
| Mute | `M` | 🔊 button |
| Start / Restart | `Enter` | START button |

## 🏗️ Tech Stack

- **Framework**: Next.js 16 with App Router (TypeScript 5)
- **Rendering**: HTML5 Canvas (custom 2D engine, ~1000 lines)
- **Audio**: Web Audio API (procedural synthesis, no samples)
- **Styling**: Tailwind CSS 4 + shadcn/ui (web version)
- **Desktop**: Electron 42 + electron-builder
- **Build**: esbuild (desktop bundler), Bun (package manager)

## 📁 Project Structure

```
.
├── src/                          # Next.js web app
│   ├── app/                      # App Router pages
│   │   ├── page.tsx              # Main game page (loads MarioGame)
│   │   ├── layout.tsx            # Root layout
│   │   └── globals.css
│   ├── components/
│   │   ├── mario/                # 🎮 Game engine (framework-agnostic)
│   │   │   ├── types.ts          # TypeScript interfaces
│   │   │   ├── constants.ts      # Physics tuning
│   │   │   ├── levels.ts         # 3 level definitions
│   │   │   ├── engine.ts         # Physics, collisions, AI
│   │   │   ├── renderer.ts       # Canvas drawing
│   │   │   ├── audio.ts          # Procedural sound
│   │   │   └── MarioGame.tsx     # React wrapper component
│   │   └── ui/                   # shadcn/ui components
│   └── lib/
├── electron-app/                 # 🖥️ Desktop app
│   ├── src/                      # Game modules (copy of mario/)
│   │   ├── electron-main.ts      # Electron main process
│   │   ├── preload.ts
│   │   ├── renderer-entry.ts
│   │   └── main.ts               # Vanilla JS game UI (no React)
│   ├── scripts/
│   │   ├── build.ts              # Bundles src → build/
│   │   ├── gen-icon.ts           # Generates app icon
│   │   └── build-single-html.ts  # Builds SuperMario-game.html
│   ├── package.json              # electron-builder config
│   ├── README.md                 # Detailed desktop build guide
│   └── .github/workflows/build.yml  # CI for auto-building all platforms
├── download/                     # 📦 Pre-built binaries (release artifacts)
│   ├── SuperMario-Setup-1.0.0.exe
│   ├── SuperMario-1.0.0-Linux.AppImage
│   ├── SuperMario-1.0.0-Linux.deb
│   └── SuperMario-game.html
└── package.json
```

## 🚀 Building Desktop Apps

### Quick start
```bash
cd electron-app
bun install
bun run dist:linux   # or :win or :mac
```
Outputs go to `electron-app/dist/`. See [`electron-app/README.md`](electron-app/README.md) for full details.

### Automatic builds via GitHub Actions
This repo includes a workflow at `.github/workflows/build.yml` that auto-builds all three platforms on every tag push:
```bash
git tag v1.0.0
git push origin v1.0.0
```
The workflow creates a GitHub Release with Windows `.exe`, macOS `.dmg` (Intel + Apple Silicon), and Linux `.AppImage` + `.deb` attached.

## 🎨 How the Game Engine Works

The engine is a from-scratch 2D platformer in `src/components/mario/engine.ts`:

- **Tile-based levels** — ASCII map defines ground, bricks, pipes, enemies, coins, flag
- **AABB collision** — separate X and Y resolution to avoid sticking
- **Variable jump height** — hold jump for higher (reduced gravity while held + cutoff on release)
- **Coyote time** (100ms) and **jump buffering** (120ms) for forgiving controls
- **Edge-detection AI** — enemies turn around at ledges so they don't walk off
- **Stomp detection** — falling + bottom above enemy middle = stomp (bounce), otherwise damage
- **Star power** — rainbow tint + instant enemy kills with escalating combo points (200, 400, 800, 1000, 2000, 4000, 8000)

All sprites (Mario small/big, Goomba, Koopa, coins, mushrooms, flag, blocks) are drawn with canvas primitives — no PNG/SVG assets.

## ⚠️ Disclaimer

Super Mario® and all related characters are trademarks of Nintendo. This is a **fan-made tribute project** for educational purposes (learning Next.js, Canvas, and Electron). It is not affiliated with, endorsed by, or sponsored by Nintendo. Please support the official Nintendo releases.

## 📄 License

MIT — see [LICENSE](LICENSE). The game code is free to use, modify, and distribute.

## 🙏 Acknowledgments

- Inspired by the original Super Mario Bros. (1985, Nintendo)
- Sound effects synthesized with Web Audio API
- Built with [Next.js](https://nextjs.org), [Electron](https://www.electronjs.org), [Tailwind CSS](https://tailwindcss.com), and [shadcn/ui](https://ui.shadcn.com)
