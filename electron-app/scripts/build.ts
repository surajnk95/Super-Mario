// Build script: bundles the renderer (game) and compiles the electron main process
// Usage: bun run scripts/build.ts
import { build, BuildOptions } from 'esbuild';
import * as fs from 'fs';
import * as path from 'path';

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const OUT = path.join(ROOT, 'build');

// Clean build dir
if (fs.existsSync(OUT)) fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

// Common options
const common: BuildOptions = {
  bundle: true,
  target: ['chrome110', 'node18'],
  platform: 'browser',
  format: 'iife',
  sourcemap: false,
  minify: true,
  logLevel: 'info',
};

async function main() {
  // 1. Bundle the renderer (game) -> build/game.js
  console.log('→ Bundling renderer (game.js)...');
  await build({
    ...common,
    entryPoints: [path.join(SRC, 'renderer-entry.ts')],
    outfile: path.join(OUT, 'game.js'),
    define: {
      'process.env.NODE_ENV': '"production"',
    },
  });

  // 2. Copy static assets
  console.log('→ Copying static assets...');
  fs.copyFileSync(path.join(SRC, 'index.html'), path.join(OUT, 'index.html'));
  fs.copyFileSync(path.join(SRC, 'styles.css'), path.join(OUT, 'styles.css'));

  // 3. Compile electron main process (CommonJS for Node)
  console.log('→ Compiling electron main process...');
  await build({
    ...common,
    entryPoints: [path.join(SRC, 'electron-main.ts')],
    outfile: path.join(OUT, 'electron-main.js'),
    platform: 'node',
    format: 'cjs',
    target: ['node18'],
    external: ['electron'],
    minify: false,
  });

  // 4. Compile preload script
  console.log('→ Compiling preload script...');
  await build({
    ...common,
    entryPoints: [path.join(SRC, 'preload.ts')],
    outfile: path.join(OUT, 'preload.js'),
    platform: 'node',
    format: 'cjs',
    target: ['node18'],
    external: ['electron'],
    minify: false,
  });

  console.log('\n✓ Build complete! Output in:', OUT);
  console.log('  Files:');
  for (const f of fs.readdirSync(OUT)) {
    const stat = fs.statSync(path.join(OUT, f));
    console.log(`    ${f}  (${(stat.size / 1024).toFixed(1)} KB)`);
  }
}

main().catch((err) => {
  console.error('Build failed:', err);
  process.exit(1);
});
