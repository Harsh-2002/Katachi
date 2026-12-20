#!/usr/bin/env node
/**
 * Create a neutral, accessible Katachi starter project:
 * token/theme CSS, semantic shell, design profile and a Tier-1 PWA baseline.
 * Files are created only when none of the target scaffold files exist (or --force).
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const SKILL_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TEMPLATE_DIR = path.join(SKILL_ROOT, 'assets', 'starter');
const TEMPLATE_FILES = [
  'index.html', 'offline.html', 'manifest.webmanifest', 'tokens.css', 'app.css',
  'app.js', 'register.js', 'sw.js', 'DESIGN.md', 'README.md'
];
const ICONS = [
  { rel: 'icons/icon-192.png', size: 192, maskable: false },
  { rel: 'icons/icon-512.png', size: 512, maskable: false },
  { rel: 'icons/icon-maskable-512.png', size: 512, maskable: true },
  { rel: 'icons/apple-touch-icon.png', size: 180, maskable: false }
];

function parseArgs(argv) {
  const out = { root: process.cwd(), name: 'New App', slug: null, force: false, dryRun: false, json: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const need = () => {
      if (i + 1 >= argv.length || argv[i + 1].startsWith('--')) throw new Error(`missing value for ${a}`);
      return argv[++i];
    };
    if (a === '--root') out.root = need();
    else if (a.startsWith('--root=')) out.root = a.slice(7);
    else if (a === '--name') out.name = need();
    else if (a.startsWith('--name=')) out.name = a.slice(7);
    else if (a === '--slug') out.slug = need();
    else if (a.startsWith('--slug=')) out.slug = a.slice(7);
    else if (a === '--force') out.force = true;
    else if (a === '--dry-run' || a === '-n') out.dryRun = true;
    else if (a === '--json') out.json = true;
    else if (a === '--help' || a === '-h') out.help = true;
    else throw new Error(`unknown option: ${a}`);
  }
  out.name = out.name.trim();
  if (!out.name) throw new Error('--name cannot be empty');
  if (out.name.length > 48) throw new Error('--name must be 48 characters or fewer');
  if (!out.slug) out.slug = out.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'app';
  if (!/^[a-z][a-z0-9-]*$/.test(out.slug)) throw new Error('--slug must be lowercase letters/digits/hyphens starting with a letter');
  return out;
}

function escHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const crcTable = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax; const dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function makeIcon(size, maskable) {
  const bg = [47, 93, 80]; // #2f5d50 brand accent
  const fg = [255, 255, 255];
  const raw = Buffer.alloc((size * 3 + 1) * size);
  const m = maskable ? 0.29 : 0.22;
  const kx = size * (m + 0.04);
  const y1 = size * m; const y2 = size * (1 - m);
  const stroke = Math.max(1.5, size * (maskable ? 0.035 : 0.045));
  const diagonalA = [kx, size * 0.5, size * (1 - m), y1];
  const diagonalB = [kx, size * 0.5, size * (1 - m), y2];
  for (let y = 0; y < size; y++) {
    const row = y * (size * 3 + 1);
    raw[row] = 0;
    for (let x = 0; x < size; x++) {
      const px = x + 0.5; const py = y + 0.5;
      const dVertical = distToSegment(px, py, kx, y1, kx, y2);
      const dA = distToSegment(px, py, ...diagonalA);
      const dB = distToSegment(px, py, ...diagonalB);
      const onMark = Math.min(dVertical, dA, dB) <= stroke;
      const c = onMark ? fg : bg;
      const p = row + 1 + x * 3;
      raw[p] = c[0]; raw[p + 1] = c[1]; raw[p + 2] = c[2];
    }
  }
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 2; // RGB 8-bit
  return Buffer.concat([sig, pngChunk('IHDR', ihdr), pngChunk('IDAT', zlib.deflateSync(raw, { level: 9 })), pngChunk('IEND', Buffer.alloc(0))]);
}

export function scaffoldProject({ root, name, slug, force = false, dryRun = false } = {}) {
  const target = path.resolve(root);
  const appSlug = slug || name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'app';
  const files = [...TEMPLATE_FILES, ...ICONS.map((i) => i.rel)];
  const existing = files.filter((rel) => fs.existsSync(path.join(target, rel)));
  if (existing.length && !force) {
    throw new Error(`refusing to overwrite existing files (use --force to replace scaffold files): ${existing.join(', ')}`);
  }
  if (!fs.existsSync(TEMPLATE_DIR)) throw new Error(`starter templates missing: ${TEMPLATE_DIR}`);
  const actions = [];
  const tokenContext = {
    '{{APP_NAME}}': (rel) => (rel.endsWith('.html') ? escHtml(name) : rel.endsWith('.webmanifest') ? JSON.stringify(name).slice(1, -1) : name),
    '{{APP_SLUG}}': () => appSlug,
    '{{YEAR}}': () => String(new Date().getFullYear())
  };
  for (const rel of TEMPLATE_FILES) {
    let text = fs.readFileSync(path.join(TEMPLATE_DIR, rel), 'utf8');
    for (const [key, fn] of Object.entries(tokenContext)) text = text.split(key).join(fn(rel));
    const dest = path.join(target, rel);
    if (dryRun) { actions.push({ action: 'would-write', path: path.relative(target, dest) || rel }); continue; }
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, text, { mode: rel.endsWith('.sh') ? 0o755 : 0o644 });
    actions.push({ action: 'created', path: rel });
  }
  for (const icon of ICONS) {
    const dest = path.join(target, icon.rel);
    if (dryRun) { actions.push({ action: 'would-create', path: icon.rel }); continue; }
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, makeIcon(icon.size, icon.maskable), { mode: 0o644 });
    actions.push({ action: 'created', path: icon.rel });
  }
  return { ok: true, root: target, name, slug: appSlug, files: files.length, actions, dryRun };
}

function printHelp() {
  console.log(`Katachi starter scaffold

Usage: node scripts/scaffold.mjs --root <dir> --name "<App Name>" [options]

Creates: DESIGN.md, README.md, index.html, offline.html, tokens.css, app.css,
app.js, register.js, sw.js, manifest.webmanifest and PNG icons (192/512/maskable/Apple).
Existing target files cause a refusal unless --force is passed.

Options:
  --root <dir>       Target project directory (default: cwd)
  --name <name>      Product name shown in the starter (max 48 chars; default: New App)
  --slug <slug>      Stable lowercase slug (default: derived from name)
  --force            Overwrite existing scaffold files (other files untouched)
  --dry-run, -n      List actions without writing
  --json             Machine-readable output
  --help, -h         Show this help`);
}

function main(argv = process.argv.slice(2)) {
  let args;
  try { args = parseArgs(argv); }
  catch (error) {
    console.error(`scaffold: ${error.message}`);
    console.error('Usage: node scripts/scaffold.mjs --root <dir> --name "<App Name>" [--force] [--dry-run] [--json]');
    process.exitCode = 2;
    return;
  }
  if (args.help) { printHelp(); return; }
  try {
    const result = scaffoldProject(args);
    if (args.json) console.log(JSON.stringify(result, null, 2));
    else {
      for (const a of result.actions) console.log(`${a.action.padEnd(11)} ${a.path}`);
      console.log(`${args.dryRun ? 'Dry run for ' : 'Created '}Katachi starter "${args.name}" (${result.files} files) in ${result.root}`);
    }
  } catch (error) {
    if (args.json) console.log(JSON.stringify({ ok: false, error: error.message }, null, 2));
    else console.error(`scaffold: ${error.message}`);
    process.exitCode = 1;
  }
}

const isMain = (() => {
  if (!process.argv[1]) return false;
  try { return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); }
  catch { return path.resolve(process.argv[1]) === fileURLToPath(import.meta.url); }
})();
if (isMain) main();
