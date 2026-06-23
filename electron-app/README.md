# Super Mario — Desktop App Builds

A fan-made Super Mario-style platformer game packaged as native desktop apps for **Windows (.exe)**, **macOS (.dmg)**, and **Linux (.AppImage / .deb)** using Electron.

## Quick Start (no build required)

If you just want to play, grab the standalone HTML file from `../download/SuperMario-game.html` (43 KB) and double-click it. It runs in any browser on any OS — zero install.

## What's Already Built (in `../download/`)

| File | Platform | Size | Notes |
|---|---|---|---|
| `SuperMario-Setup-1.0.0.exe` | **Windows** | 98 MB | Self-extracting installer. Double-click → choose folder → plays. Built using 7-Zip SFX. |
| `SuperMario-1.0.0-Linux.AppImage` | Linux | 121 MB | Portable — chmod +x and run. |
| `SuperMario-1.0.0-Linux.deb` | Linux | 95 MB | Debian/Ubuntu installer. |
| `SuperMario-game.html` | Any | 43 KB | Single-file browser version — no install needed. |

### Why no `.dmg` here?

Apple's `.dmg` format can only be created on macOS — `hdiutil` is a macOS-only tool. This is a hard Apple restriction, not a Linux limitation. **The macOS `.dmg` is fully configured and ready to build on a Mac** (see instructions below).

### About the Windows `.exe`

The `SuperMario-Setup-1.0.0.exe` is a 7-Zip self-extracting installer:
- Built by combining the official `7z.sfx` module (from 7-zip.org) with a config script and the LZMA2-compressed game payload.
- When run on Windows: prompts for an extraction folder → extracts files → launches `Super Mario.exe` automatically.
- **Unsigned** — Windows SmartScreen may show "Windows protected your PC" on first run. Click "More info" → "Run anyway".

For a code-signed NSIS installer with Start Menu shortcuts, run `bun run dist:win` on a Windows machine (see below).

---

## Building Native Installers Yourself

### Prerequisites

- [Bun](https://bun.sh) installed (for running the build script)
- Internet connection (electron-builder downloads Electron binaries on first run)

### Build on Windows (to get `.exe` installer)

```powershell
cd electron-app
bun install
bun run dist:win
```

Output: `electron-app/dist/SuperMario-Setup-1.0.0.exe`

### Build on macOS (to get `.dmg`)

```bash
cd electron-app
bun install
bun run dist:mac
```

Output:
- `electron-app/dist/SuperMario-1.0.0.dmg` (Intel x64)
- `electron-app/dist/SuperMario-1.0.0-arm64.dmg` (Apple Silicon)

### Build on Linux (to get `.AppImage` / `.deb`)

```bash
cd electron-app
bun install
bun run dist:linux
```

Output:
- `electron-app/dist/SuperMario-1.0.0.AppImage`
- `electron-app/dist/SuperMario-1.0.0.deb`

---

## Automatic Builds via GitHub Actions (recommended)

This repository includes a GitHub Actions workflow at `.github/workflows/build.yml` that automatically builds all three platforms.

### Setup

1. Push this project to a GitHub repository.
2. The workflow triggers in two ways:
   - **On demand**: GitHub repo → Actions tab → "Build Desktop Apps" → Run workflow.
   - **On tag push**: `git tag v1.0.0 && git push origin v1.0.0` — this also creates a GitHub Release with all binaries attached.

3. Artifacts are uploaded per-platform (Windows, macOS, Linux) and can be downloaded from the Actions run page.

### For self-signed / unsigned builds

The default workflow produces **unsigned** binaries. Windows will show a SmartScreen warning on first launch; macOS will require right-click → Open the first time. To sign:

- **Windows**: Add `CSC_LINK` and `CSC_KEY_PASSWORD` secrets (point to your code-signing cert).
- **macOS**: Add `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, and `APPLE_TEAM_ID` secrets, and add `notarize` config to `package.json`'s `build.mac` section.

---

## Project Structure

```
electron-app/
├── package.json              # App metadata + electron-builder config
├── src/
│   ├── electron-main.ts      # Electron main process (creates window)
│   ├── preload.ts            # Preload script (context isolation bridge)
│   ├── renderer-entry.ts     # Renderer entry (mounts game into #root)
│   ├── main.ts               # Game UI logic (vanilla JS, no React)
│   ├── game-renderer.ts      # Canvas drawing functions
│   ├── engine.ts             # Game physics, collisions, AI
│   ├── levels.ts             # Level data (3 levels)
│   ├── audio.ts              # Procedural sound effects via Web Audio
│   ├── types.ts              # TypeScript types
│   ├── constants.ts          # Physics tuning constants
│   ├── styles.css            # UI styles
│   └── index.html            # Renderer HTML shell
├── scripts/
│   ├── build.ts              # Bundles src/ → build/ (esbuild)
│   ├── gen-icon.ts           # Generates app icon
│   └── build-single-html.ts  # Builds standalone HTML (../download/SuperMario-game.html)
├── build/                    # Build output (gitignored)
├── dist/                     # Packed installers (gitignored)
└── .github/workflows/build.yml  # CI for auto-building all platforms
```

## How It Works

1. `scripts/build.ts` uses **esbuild** to bundle the TypeScript game code into a single `game.js` file (38 KB).
2. The Electron main process (`electron-main.ts`) creates a 960×700 window and loads `index.html`.
3. `electron-builder` packages the `build/` directory + Electron runtime into platform-specific installers.
4. App icon (`build/icon.png`) is generated programmatically — a red circle with white "M" and a gold coin.

## Code Signing Notes

The builds here are **unsigned**:
- **Windows**: SmartScreen will warn "Windows protected your PC" on first launch. Click "More info" → "Run anyway".
- **macOS**: Gatekeeper will block the app. Right-click → "Open" → confirm, OR run `xattr -cr "/Applications/Super Mario.app"` after dragging to Applications.
- **Linux**: No signing needed for AppImage/deb.

For distribution, get a code-signing certificate:
- Windows: ~$200/year (Sectigo, DigiCert) or use Azure Trusted Signing
- macOS: $99/year Apple Developer Program (required for notarization)

---

## Controls

| Action | Keyboard | Touch |
|---|---|---|
| Move | ← → or A D | ◀ ▶ buttons |
| Jump | ↑, W, Space, or Z (hold for higher) | JUMP button |
| Run | Shift or X | RUN button |
| Pause | P | PAUSE button |
| Mute | M | 🔊 button |
| Start/Restart | Enter | START button |

## Game Features

- 3 levels (World 1-1, 1-2, 1-3) with increasing difficulty
- Classic platformer physics (variable jump height, coyote time, jump buffering)
- Goombas and Koopas with stomp/edge-detection AI
- Power-ups: Super Mushroom, Fire Flower, 1-Up, Star (invincibility)
- Coins (100 = 1 extra life), score, lives, time limit
- Question blocks, breakable bricks (when big), pipes, flagpole finish
- Procedural chiptune-style soundtrack and sound effects (no external audio files)

---

*Fan-made tribute. Super Mario® is a trademark of Nintendo. This project is not affiliated with or endorsed by Nintendo.*
