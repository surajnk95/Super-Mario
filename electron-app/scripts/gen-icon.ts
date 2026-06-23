// Generate a simple Mario-style app icon (PNG, 512x512) using canvas
// Outputs: build/icon.png (used for all platforms)
import { createCanvas } from 'canvas';
import * as fs from 'fs';
import * as path from 'path';

const SIZE = 512;
const canvas = createCanvas(SIZE, SIZE);
const ctx = canvas.getContext('2d');

// Red background circle
ctx.fillStyle = '#dc2626';
ctx.beginPath();
ctx.arc(SIZE / 2, SIZE / 2, SIZE / 2 - 10, 0, Math.PI * 2);
ctx.fill();

// Darker ring
ctx.strokeStyle = '#7f1d1d';
ctx.lineWidth = 8;
ctx.beginPath();
ctx.arc(SIZE / 2, SIZE / 2, SIZE / 2 - 14, 0, Math.PI * 2);
ctx.stroke();

// White "M" letter
ctx.fillStyle = '#ffffff';
ctx.font = 'bold 320px Arial, sans-serif';
ctx.textAlign = 'center';
ctx.textBaseline = 'middle';
ctx.fillText('M', SIZE / 2, SIZE / 2 + 20);

// Small gold coin accent (top-right)
ctx.fillStyle = '#fbbf00';
ctx.beginPath();
ctx.arc(SIZE - 90, 90, 50, 0, Math.PI * 2);
ctx.fill();
ctx.strokeStyle = '#a06000';
ctx.lineWidth = 4;
ctx.stroke();
ctx.fillStyle = '#a06000';
ctx.font = 'bold 60px Arial, sans-serif';
ctx.fillText('$', SIZE - 90, 95);

const outDir = path.resolve(__dirname, '..', 'build');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'icon.png'), canvas.toBuffer('image/png'));
console.log('✓ Generated icon.png (512x512) at', path.join(outDir, 'icon.png'));
