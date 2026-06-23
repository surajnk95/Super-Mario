// Build a single self-contained HTML file with all game code inlined.
// Usage: bun run scripts/build-single-html.ts
import { build } from 'esbuild';
import * as fs from 'fs';
import * as path from 'path';

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const OUT_DIR = path.resolve(ROOT, '..', 'download');
if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });

async function main() {
  console.log('→ Bundling game code into a single JS string...');
  const result = await build({
    entryPoints: [path.join(SRC, 'renderer-entry.ts')],
    bundle: true,
    target: ['chrome110'],
    platform: 'browser',
    format: 'iife',
    write: false,
    minify: true,
    sourcemap: false,
    define: { 'process.env.NODE_ENV': '"production"' },
    logLevel: 'info',
  });

  const jsCode = result.outputFiles[0].text;
  const cssCode = fs.readFileSync(path.join(SRC, 'styles.css'), 'utf8');

  // Build a single HTML file with everything inlined
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
<title>Super Mario</title>
<style>
${cssCode}
</style>
</head>
<body>
<div id="root"></div>
<script>
${jsCode}
</script>
</body>
</html>`;

  const outPath = path.join(OUT_DIR, 'SuperMario-game.html');
  fs.writeFileSync(outPath, html);
  const sizeKb = (fs.statSync(outPath).size / 1024).toFixed(1);
  console.log(`\n✓ Single-file HTML created: ${outPath}  (${sizeKb} KB)`);
  console.log('  Double-click this file to play in any browser — no install needed.');
}

main().catch((err) => {
  console.error('Build failed:', err);
  process.exit(1);
});
