import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateSkill } from '../scripts/validate-skill.mjs';
import { validateEvals } from '../scripts/validate-evals.mjs';
import { checkPwa } from '../scripts/check-pwa.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tempDirs = [];
function tempDir(prefix) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}
test.after(() => {
  for (const dir of tempDirs) fs.rmSync(dir, { recursive: true, force: true });
});

function write(base, rel, content) {
  const p = path.join(base, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, content);
  return p;
}

test('the Katachi skill package validates cleanly', () => {
  const result = validateSkill(root);
  assert.equal(result.ok, true, JSON.stringify(result.errors, null, 2));
  assert.equal(result.name, 'katachi');
  assert.equal(result.errors.length, 0);
  assert.ok(result.bodyLines < 500);
});

test('skill validator rejects unsupported frontmatter, missing refs and secret patterns', () => {
  const dir = tempDir('katachi-skill-bad-');
  write(dir, 'SKILL.md', '---\nname: katachi-bad\nversion: 2\ndescription: "short"\n---\n\nSee [missing](references/nope.md).\n');
  write(dir, 'references/house-rules.md', 'ghp_abcdefghijklmnopqrstuvwxyz0123456789\n');
  const result = validateSkill(dir);
  assert.equal(result.ok, false);
  const rules = new Set(result.errors.map((e) => e.rule));
  assert.ok(rules.has('frontmatter'));
  assert.ok(rules.has('broken-link'));
  assert.ok(rules.has('secret-pattern'));
});

test('trigger and case validators pass on the repository suite', () => {
  const result = validateEvals(root);
  assert.equal(result.ok, true, JSON.stringify(result.errors, null, 2));
});

test('PWA checker accepts a valid shell PWA fixture', () => {
  const dir = tempDir('katachi-pwa-good-');
  write(dir, 'public/manifest.webmanifest', JSON.stringify({
    name: 'Fixture App',
    short_name: 'Fixture',
    description: 'Synthetic fixture',
    id: '/',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#111111',
    theme_color: '#111111',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
    ]
  }));
  write(dir, 'index.html', '<link rel="manifest" href="/manifest.webmanifest">');
  write(dir, 'public/sw.js', `
    const CACHE_NAME = 'fixture-shell-v1';
    self.addEventListener('install', (event) => event.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(['/', '/offline.html']))));
    self.addEventListener('activate', (event) => event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))));
    self.addEventListener('message', (event) => { if (event.data?.type === 'SKIP_WAITING') self.skipWaiting(); });
    self.addEventListener('fetch', (event) => {
      if (event.request.method !== 'GET') return;
      if (new URL(event.request.url).pathname.startsWith('/api/')) return;
      event.respondWith(fetch(event.request).catch(() => caches.open(CACHE_NAME).then((c) => c.match('/offline.html'))));
    });
  `);
  const result = checkPwa({ root: dir, tier: 'shell' });
  assert.equal(result.ok, true, JSON.stringify(result, null, 2));
  assert.ok(result.manifest?.endsWith('manifest.webmanifest'));
  assert.ok(result.serviceWorker?.endsWith('sw.js'));
});

test('PWA checker discovers theme site.webmanifest and ignores icon query strings', () => {
  const dir = tempDir('katachi-pwa-theme-');
  write(dir, 'themes/demo/static/site.webmanifest', JSON.stringify({
    name: 'Theme Fixture',
    short_name: 'Fixture',
    description: 'Synthetic theme fixture',
    id: '/',
    start_url: '/',
    scope: '/',
    display: 'minimal-ui',
    background_color: '#faf9f6',
    theme_color: '#faf9f6',
    icons: [
      { src: '/favicon.png?v=4', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png?v=4', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-maskable-512.png?v=4', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
    ]
  }));
  for (const file of ['favicon.png', 'icon-512.png', 'icon-maskable-512.png']) {
    write(dir, `themes/demo/static/${file}`, 'synthetic');
  }
  write(dir, 'themes/demo/static/sw.js', `
    const CACHE_NAME = 'theme-shell-v1';
    self.addEventListener('install', (event) => event.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(['/', '/offline.html']))));
    self.addEventListener('activate', (event) => event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))));
    self.addEventListener('fetch', (event) => { if (event.request.method !== 'GET') return; event.respondWith(fetch(event.request).catch(() => caches.match('/offline.html'))); });
  `);
  const result = checkPwa({ root: dir, tier: 'shell' });
  assert.equal(result.ok, true, JSON.stringify(result, null, 2));
  assert.ok(result.manifest?.endsWith('themes/demo/static/site.webmanifest'));
  assert.equal(result.warnings.some((w) => /icon file not found/.test(w.message)), false);
});

test('PWA checker rejects missing manifest/worker and unsafe API caching', () => {
  const empty = tempDir('katachi-pwa-empty-');
  const missing = checkPwa({ root: empty, tier: 'shell' });
  assert.equal(missing.ok, false);
  assert.ok(missing.errors.some((e) => e.rule === 'manifest'));
  assert.ok(missing.errors.some((e) => e.rule === 'service-worker'));

  const bad = tempDir('katachi-pwa-bad-');
  write(bad, 'manifest.webmanifest', JSON.stringify({
    name: 'Bad', short_name: 'Bad', start_url: '/', scope: '/', display: 'standalone',
    background_color: '#000', theme_color: '#000',
    icons: [{ src: '/192.png', sizes: '192x192', type: 'image/png' }]
  }));
  write(bad, 'sw.js', `
    const CACHE_NAME = 'bad-v1';
    self.addEventListener('fetch', () => {});
    cache.put('/api/private', {});
    caches.delete('old');
  `);
  const result = checkPwa({ root: bad, tier: 'shell' });
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((e) => e.rule === 'manifest'));
  assert.ok(result.errors.some((e) => e.rule === 'service-worker'));
});
