#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const MANIFEST_CANDIDATES = [
  'manifest.webmanifest',
  'site.webmanifest',
  'static/manifest.webmanifest',
  'static/site.webmanifest',
  'public/manifest.webmanifest',
  'public/site.webmanifest',
  'frontend/static/manifest.webmanifest',
  'frontend/static/site.webmanifest',
  'frontend/public/manifest.webmanifest',
  'frontend/public/site.webmanifest',
  'frontend/manifest.webmanifest',
  'frontend/site.webmanifest',
  'web/public/manifest.webmanifest',
  'web/public/site.webmanifest',
  'web/static/manifest.webmanifest',
  'web/static/site.webmanifest',
  'web/manifest.webmanifest',
  'web/site.webmanifest',
  'src/manifest.webmanifest',
  'src/site.webmanifest'
];
const SW_CANDIDATES = [
  'src/service-worker/index.ts',
  'src/service-worker.ts',
  'service-worker.js',
  'service-worker.ts',
  'sw.js',
  'static/sw.js',
  'static/service-worker.js',
  'public/sw.js',
  'frontend/static/sw.js',
  'frontend/public/sw.js',
  'frontend/sw.js',
  'web/public/sw.js',
  'web/static/sw.js',
  'web/src/service-worker.ts'
];
const HTML_CANDIDATES = ['index.html', 'src/app.html', 'frontend/index.html', 'frontend/src/app.html', 'web/index.html', 'web/app.html'];
const PUBLIC_DIRS = ['static', 'public', 'frontend/static', 'frontend', 'frontend/public', 'web/public', 'web/static', 'src'];
const EXTRA_MANIFEST_DIRS = ['manifests', 'static/manifests', 'frontend/static/manifests', 'frontend/public/manifests', 'web/public/manifests', 'web/static/manifests'];
const THEME_STATIC_DIRS = ['themes'];

function parseArgs(argv) {
  const out = { tier: 'shell', json: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--root') out.root = argv[++i];
    else if (a.startsWith('--root=')) out.root = a.slice(7);
    else if (a === '--tier') out.tier = argv[++i];
    else if (a.startsWith('--tier=')) out.tier = a.slice(7);
    else if (a === '--manifest') out.manifest = argv[++i];
    else if (a === '--service-worker') out.serviceWorker = argv[++i];
    else if (a === '--json') out.json = true;
  }
  if (out.tier !== 'shell' && out.tier !== 'full') throw new Error('--tier must be shell or full');
  return out;
}

function findFirst(root, candidates, explicit) {
  if (explicit) {
    const p = path.resolve(root, explicit);
    return fs.existsSync(p) ? p : null;
  }
  for (const rel of candidates) {
    const p = path.join(root, rel);
    if (fs.existsSync(p)) return p;
  }
  return null;
}

function stripJsComments(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\])\/\/[^\n]*/g, '$1');
}

function hasIconSize(icons, size) {
  return icons.some((icon) => typeof icon?.sizes === 'string' && icon.sizes.split(/\s+/).includes(size));
}

function validateManifest(manifest, root, manifestPath, add) {
  const required = ['name', 'short_name', 'start_url', 'scope', 'display', 'theme_color', 'background_color'];
  for (const key of required) {
    if (!manifest[key] || typeof manifest[key] !== 'string') add('error', 'manifest', `manifest missing required field "${key}"`);
  }
  if (manifest.display && !['standalone', 'minimal-ui', 'fullscreen'].includes(manifest.display)) {
    add('error', 'manifest', `manifest display should be standalone/minimal-ui/fullscreen (found ${manifest.display})`);
  }
  if (manifest.start_url && !/^(\/|https?:\/\/)/.test(manifest.start_url)) add('error', 'manifest', 'start_url must be root-relative or absolute URL');
  if (manifest.scope && !/^(\/|https?:\/\/)/.test(manifest.scope)) add('error', 'manifest', 'scope must be root-relative or absolute URL');
  if (!manifest.id) add('warning', 'manifest', 'manifest has no id; add a stable id for installability');
  if (!manifest.description) add('warning', 'manifest', 'manifest has no description');
  const icons = Array.isArray(manifest.icons) ? manifest.icons : [];
  if (!icons.length) add('error', 'manifest', 'manifest has no icons');
  for (const size of ['192x192', '512x512']) {
    if (!hasIconSize(icons, size)) add('error', 'manifest', `manifest icons missing ${size}`);
  }
  if (!icons.some((i) => i?.type === 'image/png')) add('error', 'manifest', 'manifest must include PNG icons');
  if (!icons.some((i) => i?.type === 'image/png' && hasIconSize([i], '512x512') && String(i.purpose || '').split(/\s+/).includes('maskable'))) {
    add('warning', 'manifest', 'manifest lacks a 512x512 maskable PNG icon');
  }
  const rootDirs = PUBLIC_DIRS.map((d) => path.join(root, d));
  const base = path.dirname(manifestPath);
  for (const icon of icons) {
    if (!icon?.src || /^https?:/.test(icon.src)) continue;
    const srcPath = (icon.src || '').split(/[?#]/)[0].replace(/^\//, '');
    const candidates = [path.join(base, srcPath), ...rootDirs.map((d) => path.join(d, srcPath))];
    if (!candidates.some((p) => fs.existsSync(p))) {
      add('warning', 'manifest', `icon file not found next to manifest/public dirs: ${icon.src}`);
    }
  }
}

function sanitizeForLog(file) {
  return path.basename(file);
}

export function checkPwa({ root, tier = 'shell', manifest, serviceWorker }) {
  const errors = [];
  const warnings = [];
  const info = [];
  const add = (severity, rule, message) => (severity === 'error' ? errors : severity === 'warning' ? warnings : info).push({ rule, message });
  const resolvedRoot = path.resolve(root);
  if (!fs.existsSync(resolvedRoot)) return { ok: false, errors: [{ rule: 'root', message: `root not found: ${resolvedRoot}` }], warnings, info, manifest: null, serviceWorker: null };

  let manifestPath = findFirst(resolvedRoot, MANIFEST_CANDIDATES, manifest);
  const manifestPaths = [];
  if (manifestPath) manifestPaths.push(path.resolve(manifestPath));
  for (const relDir of EXTRA_MANIFEST_DIRS) {
    const dir = path.join(resolvedRoot, relDir);
    if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) continue;
    for (const name of fs.readdirSync(dir).sort()) {
      if (!/\.webmanifest$/i.test(name)) continue;
      const p = path.resolve(dir, name);
      if (!manifestPaths.includes(p)) {
        manifestPaths.push(p);
        if (!manifestPath) manifestPath = p;
      }
    }
  }
  // Theme-based static sites (e.g. Hugo `themes/<name>/static/*.webmanifest`).
  for (const relDir of THEME_STATIC_DIRS) {
    const themesDir = path.join(resolvedRoot, relDir);
    if (!fs.existsSync(themesDir) || !fs.statSync(themesDir).isDirectory()) continue;
    for (const theme of fs.readdirSync(themesDir).sort()) {
      const staticDir = path.join(themesDir, theme, 'static');
      if (!fs.existsSync(staticDir) || !fs.statSync(staticDir).isDirectory()) continue;
      for (const name of fs.readdirSync(staticDir).sort()) {
        if (!/\.webmanifest$/i.test(name)) continue;
        const p = path.resolve(staticDir, name);
        if (!manifestPaths.includes(p)) {
          manifestPaths.push(p);
          if (!manifestPath) manifestPath = p;
        }
      }
    }
  }
  let manifestData = null;
  if (!manifestPaths.length) {
    add('error', 'manifest', 'no manifest.webmanifest found');
  } else {
    for (const p of manifestPaths) {
      const rel = relativeOrName(resolvedRoot, p);
      const fileAdd = (severity, rule, message) => add(severity, rule, `${rel}: ${message}`);
      try {
        const data = JSON.parse(fs.readFileSync(p, 'utf8'));
        if (p === manifestPaths[0]) manifestData = data;
        validateManifest(data, resolvedRoot, p, fileAdd);
      } catch (error) {
        add('error', 'manifest', `${rel}: manifest JSON invalid: ${error.message}`);
      }
    }
  }

  let swPath = findFirst(resolvedRoot, SW_CANDIDATES, serviceWorker);
  if (!swPath && !serviceWorker) {
    for (const relDir of THEME_STATIC_DIRS) {
      const themesDir = path.join(resolvedRoot, relDir);
      if (!fs.existsSync(themesDir) || !fs.statSync(themesDir).isDirectory()) continue;
      for (const theme of fs.readdirSync(themesDir).sort()) {
        const staticDir = path.join(themesDir, theme, 'static');
        for (const name of ['sw.js', 'service-worker.js']) {
          const p = path.join(staticDir, name);
          if (fs.existsSync(p)) { swPath = p; break; }
        }
        if (swPath) break;
      }
      if (swPath) break;
    }
  }
  if (!swPath) {
    add('error', 'service-worker', 'no service worker found');
  } else {
    const raw = fs.readFileSync(swPath, 'utf8');
    const code = stripJsComments(raw);
    if (!/(?:caches\.open|cache\.|caches\.keys)/.test(code)) add('error', 'service-worker', 'service worker does not manage a Cache');
    if (!/(?:addEventListener\s*\(\s*['"]fetch|onfetch\s*=)/.test(code)) add('error', 'service-worker', 'service worker has no fetch handler');
    if (!/(?:caches\.delete|\.delete\s*\()/.test(code)) add('error', 'service-worker', 'service worker never removes old caches');
    if (!/(?:offline|fallback)/i.test(raw)) add('warning', 'service-worker', 'service worker has no offline/fallback navigation marker');

    const dangerousCache = /(?:cache\.add(?:All)?\s*\([^;]{0,300}|cache\.put\s*\([^;]{0,300})(?:\/api\/|\/auth|\/login|Authorization)/i;
    if (dangerousCache.test(code)) add('error', 'service-worker', 'service worker appears to cache an API/auth/private response');
    if (/\/api\//.test(code)) add('warning', 'service-worker', 'service worker mentions /api/; confirm it is an exclusion and never cached');

    if (/skipWaiting\s*\(/.test(code)) {
      if (!/(?:addEventListener\s*\(\s*['"]message|onmessage\s*=)/.test(code)) {
        add('error', 'service-worker', 'skipWaiting is present without a message handler; updates must wait for user/idle');
      } else {
        add('info', 'service-worker', 'skipWaiting guarded by a message handler (verify idle policy at runtime)');
      }
    }
    if (!/(?:message|SKIP_WAITING|update)/i.test(raw)) add('warning', 'service-worker', 'no explicit update/message flow found');
    const cacheName = /(?:CACHE_PREFIX|CACHE_NAME|cacheName|cache-|shell-)/i.test(raw);
    if (!cacheName) add('warning', 'service-worker', 'no versioned cache naming pattern found');

    if (tier === 'full') {
      let sawOfflineStore = false;
      const stack = [resolvedRoot];
      while (stack.length && !sawOfflineStore) {
        const dir = stack.pop();
        let entries = [];
        try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { continue; }
        for (const entry of entries) {
          if (['node_modules', '.git', 'build', 'target', 'dist', '.svelte-kit', 'test-results'].includes(entry.name)) continue;
          const p = path.join(dir, entry.name);
          if (entry.isDirectory()) stack.push(p);
          else if (/\.(ts|js|svelte|vue|tsx|jsx|mjs)$/.test(entry.name)) {
            try {
              const text = fs.readFileSync(p, 'utf8');
              if (/indexedDB|idb\b|localForage/.test(text)) { sawOfflineStore = true; break; }
            } catch {}
          }
        }
      }
      if (!sawOfflineStore) add('warning', 'offline-store', 'tier=full but no IndexedDB/offline store implementation found');
    }
  }

  let htmlSeen = false;
  let manifestLink = false;
  for (const rel of HTML_CANDIDATES) {
    const p = path.join(resolvedRoot, rel);
    if (!fs.existsSync(p)) continue;
    htmlSeen = true;
    const text = fs.readFileSync(p, 'utf8');
    if (/rel\s*=\s*["'][^"']*manifest/i.test(text) || /manifest\.webmanifest/.test(text)) manifestLink = true;
  }
  if (htmlSeen && !manifestLink) add('warning', 'manifest-link', 'HTML source does not visibly link a manifest (check dynamic/runtime linking)');
  if (!htmlSeen) add('info', 'html', 'no root HTML candidate found; skip manifest-link check');

  return {
    ok: errors.length === 0,
    root: resolvedRoot,
    tier,
    manifest: manifestPath ? relativeOrName(resolvedRoot, manifestPath) : null,
    manifests: manifestPaths.map((p) => relativeOrName(resolvedRoot, p)),
    serviceWorker: swPath ? relativeOrName(resolvedRoot, swPath) : null,
    errors,
    warnings,
    info
  };
}

function relativeOrName(root, p) {
  return path.relative(root, p).split(path.sep).join('/');
}

function main() {
  let args;
  try { args = parseArgs(process.argv.slice(2)); } catch (error) { console.error(error.message); process.exit(2); }
  if (!args.root) {
    console.error('Usage: node scripts/check-pwa.mjs --root <app-dir> [--tier shell|full] [--manifest path] [--service-worker path] [--json]');
    process.exit(2);
  }
  const result = checkPwa(args);
  if (args.json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(`${result.ok ? 'PASS' : 'FAIL'} check-pwa: ${result.root} (tier=${result.tier}) manifests=${result.manifests?.length ?? 0} (${result.manifest ?? 'missing'}) sw=${result.serviceWorker ?? 'missing'} — ${result.errors.length} errors, ${result.warnings.length} warnings`);
    for (const e of result.errors) console.log(`  ERROR ${e.rule}: ${e.message}`);
    for (const w of result.warnings) console.log(`  WARN  ${w.rule}: ${w.message}`);
  }
  process.exitCode = result.ok ? 0 : 1;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) main();
