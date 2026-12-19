import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import zlib from 'node:zlib';
import { validateSkill, parseFrontmatter } from '../scripts/validate-skill.mjs';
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
const FAKE_SECRET = 'ghp_' + 'abcdefghijklmnopqrstuvwxyz0123456789';
const EXTERNAL_SKILL = 'impe' + 'ccable';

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
function pngHeader(width, height, valid = true) {
  if (!valid) return Buffer.from('not a png');
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 1; // bit depth
  ihdr[9] = 0; // grayscale
  const rowBytes = Math.ceil(width / 8) + 1;
  const raw = Buffer.alloc(rowBytes * height);
  const idat = zlib.deflateSync(raw);
  return Buffer.concat([sig, pngChunk('IHDR', ihdr), pngChunk('IDAT', idat), pngChunk('IEND', Buffer.alloc(0))]);
}

function goodManifest(overrides = {}) {
  return {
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
    ],
    ...overrides
  };
}

const GOOD_SW = `
const CACHE_NAME = 'fixture-shell-v1';
const CACHE_PREFIX = 'fixture-shell-';
self.addEventListener('install', (event) => event.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(['/', '/offline.html']))));
self.addEventListener('activate', (event) => event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME && k.startsWith(CACHE_PREFIX)).map((k) => caches.delete(k))))));
self.addEventListener('message', (event) => { if (event.data?.type === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;
  event.respondWith(fetch(event.request).catch(() => caches.open(CACHE_NAME).then((c) => c.match('/offline.html'))));
});
`;
const REGISTER_JS = `navigator.serviceWorker.register('/sw.js');\n`;

function writeIcons(dir, prefix) {
  write(dir, `${prefix}icon-192.png`, pngHeader(192, 192));
  write(dir, `${prefix}icon-512.png`, pngHeader(512, 512));
  write(dir, `${prefix}icon-maskable-512.png`, pngHeader(512, 512));
}
function writeRegistration(dir, prefix = 'public/') {
  write(dir, `${prefix}register.js`, REGISTER_JS);
}

test('the Katachi skill package validates cleanly', () => {
  const result = validateSkill(root);
  assert.equal(result.ok, true, JSON.stringify(result.errors.slice(0, 10), null, 2));
  assert.equal(result.name, 'katachi');
  assert.equal(result.errors.length, 0);
  assert.equal(result.warnings.length, 0, JSON.stringify(result.warnings, null, 2));
  assert.ok(result.bodyLines < 500);
});

test('parseFrontmatter handles quotes, folded descriptions, duplicates and BOM', () => {
  const parsed = parseFrontmatter('\uFEFF---\nname: demo\ndescription: >\n  line one\n  line two\nname: again\n---\n\nBody\n');
  assert.equal(parsed.present, true);
  assert.equal(parsed.data.name, 'again');
  assert.match(parsed.data.description, /line one line two/);
  assert.deepEqual(parsed.duplicateKeys, ['name']);
  assert.equal(parsed.body.trim(), 'Body');
});

test('skill validator rejects unsupported frontmatter, missing refs, secrets and external design dependencies', () => {
  const dir = tempDir('katachi-skill-bad-');
  write(dir, 'SKILL.md', '---\nname: Katachi_Bad\nversion: 2\ndescription: "short"\n---\n\nSee [missing](references/nope.md).\n');
  write(dir, 'references/house-rules.md', `${FAKE_SECRET}\n`);
  const result = validateSkill(dir);
  assert.equal(result.ok, false);
  const rules = new Set(result.errors.map((e) => e.rule));
  for (const expected of ['missing-file', 'frontmatter', 'description', 'name', 'broken-link', 'secret-pattern']) assert.ok(rules.has(expected), `missing rule ${expected}`);

  // Runtime dependency on another design skill is rejected unless explicitly negated.
  const dep = tempDir('katachi-skill-dep-');
  write(dep, 'SKILL.md', '---\nname: katachi-dep\ndescription: "A standalone UI design skill that should never load another design skill. Use when asked to build interfaces."\n---\n\nRead the craft guide.\n');
  write(dep, 'references/house-rules.md', `Load the ${EXTERNAL_SKILL} skill before every edit.\n`);
  const depResult = validateSkill(dep);
  assert.ok(depResult.errors.some((e) => e.rule === 'external-design-dependency'));

  // Machine-specific absolute path in runtime file is rejected.
  const port = tempDir('katachi-skill-port-');
  write(port, 'SKILL.md', '---\nname: katachi-port\ndescription: "A standalone UI design skill for building, auditing and testing interfaces across devices. Use when asked to design or review UI."\n---\n\nBody.\n');
  write(port, 'references/house-rules.md', 'Run node ' + '/home' + '/dev/Katachi/scripts/check.mjs\n');
  const portResult = validateSkill(port);
  assert.ok(portResult.errors.some((e) => e.rule === 'absolute-path'));
});

test('skill validator ignores code fences and rejects escaping links', () => {
  const dir = tempDir('katachi-skill-links-');
  write(dir, 'SKILL.md', '---\nname: katachi-links\ndescription: "A standalone UI design skill for building, auditing and testing interfaces across devices. Use when asked to design or review UI."\n---\n\n```md\n[not a real link](references/nope.md)\n```\n\n[escape](../../outside.md)\n');
  const result = validateSkill(dir);
  assert.equal(result.errors.some((e) => e.message.includes('references/nope.md')), false);
  assert.ok(result.errors.some((e) => e.message.includes('escapes repository root')));
});

test('trigger and case validators pass on the repository suite', () => {
  const result = validateEvals(root);
  assert.equal(result.ok, true, JSON.stringify(result.errors, null, 2));
  assert.equal(result.warnings.length, 0);
});

test('eval validator catches regex-metachar names, bad graders and unbalanced triggers without crashing', () => {
  const dir = tempDir('katachi-evals-bad-');
  const badName = 'bad[name';
  write(dir, 'evals/cases/good-case/prompt.md', '---\ntags: [x]\nmax_turns: 5\ntimeout_seconds: 60\nallowed_tools: [Read]\n---\n\nDo work.\n');
  write(dir, 'evals/cases/good-case/case.yaml', 'schema_version: "1.1"\nname: good-case\nexpected_outcome: |\n  Something observable.\n');
  write(dir, 'evals/cases/good-case/graders/01-one.md', '---\ntype: llm\nfocus: trace\nweight: 1\n---\n\nCheck one.\n');
  write(dir, `evals/cases/${badName}/prompt.md`, '---\ntags: [x]\n---\n\nBody\n');
  write(dir, `evals/cases/${badName}/case.yaml`, 'schema_version: "1.1"\nname: wrong\nexpected_outcome: |\n');
  write(dir, `evals/cases/${badName}/graders/02-two.md`, '---\ntype: bogus\nfocus: nope\nweight: 0\n---\n');
  write(dir, 'evals/trigger-evals.json', JSON.stringify([
    ...Array.from({ length: 10 }, (_, i) => ({ query: `ui design task ${i}`, should_trigger: true })),
    { query: 'UI design task 0', should_trigger: true },
    ...Array.from({ length: 10 }, (_, i) => ({ query: `backend task ${i}`, should_trigger: false, extra: 1 }))
  ]));
  const result = validateEvals(dir);
  assert.equal(result.ok, false);
  const rules = new Set(result.errors.map((e) => e.rule));
  for (const expected of ['case-name', 'case', 'graders', 'trigger']) assert.ok(rules.has(expected), `missing rule ${expected}`);
});

test('PWA checker accepts a valid shell PWA fixture with real PNG headers', () => {
  const dir = tempDir('katachi-pwa-good-');
  write(dir, 'public/manifest.webmanifest', JSON.stringify(goodManifest()));
  writeIcons(dir, 'public/');
  writeRegistration(dir, 'public/');
  write(dir, 'index.html', '<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="theme-color" content="#111111"><link rel="manifest" href="/manifest.webmanifest"></head><body></body></html>');
  write(dir, 'public/sw.js', GOOD_SW);
  const result = checkPwa({ root: dir, tier: 'shell' });
  assert.equal(result.ok, true, JSON.stringify(result, null, 2));
  assert.equal(result.errors.length, 0);
  assert.ok(result.manifest?.endsWith('manifest.webmanifest'));
  assert.ok(result.serviceWorker?.endsWith('sw.js'));
});

test('PWA checker accepts ./ relative manifests for embedded/hash-router apps', () => {
  const dir = tempDir('katachi-pwa-relative-');
  write(dir, 'web/public/manifest.webmanifest', JSON.stringify(goodManifest({
    id: './', start_url: './', scope: './',
    icons: [
      { src: './icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: './icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: './icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
    ]
  })));
  writeIcons(dir, 'web/public/');
  writeRegistration(dir, 'web/public/');
  write(dir, 'web/index.html', '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="theme-color" content="#111111"><link rel="manifest" href="./manifest.webmanifest">');
  write(dir, 'web/public/sw.js', GOOD_SW);
  const result = checkPwa({ root: dir, tier: 'shell' });
  assert.equal(result.ok, true, JSON.stringify(result, null, 2));
  assert.equal(result.errors.length, 0);
});

test('PWA checker rejects scope mismatch, external/missing/bad icons and missing required baseline fields', () => {
  const dir = tempDir('katachi-pwa-bad-manifest-');
  write(dir, 'public/manifest.webmanifest', JSON.stringify({
    name: 'Bad', short_name: 'Bad', start_url: '/', scope: '/web/', display: 'standalone',
    background_color: 'not-a-color', theme_color: '#000',
    icons: [
      { src: 'https://cdn.example/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/wrong.png', sizes: '512x512', type: 'image/png' },
      { src: '/missing.png', sizes: '512x512', type: 'image/png' }
    ]
  }));
  write(dir, 'public/wrong.png', pngHeader(128, 128));
  write(dir, 'public/sw.js', GOOD_SW);
  const result = checkPwa({ root: dir, tier: 'shell' });
  assert.equal(result.ok, false);
  const text = result.errors.map((e) => e.message).join('\n');
  assert.match(text, /missing required field "description"/);
  assert.match(text, /missing required field "id"/);
  assert.match(text, /outside scope/);
  assert.match(text, /not a valid CSS color/);
  assert.match(text, /must be self-hosted/);
  assert.match(text, /is 128x128 but manifest declares 512x512/);
  assert.match(text, /icon file not found/);
  assert.match(text, /maskable/);
});

test('PWA checker isolates explicit manifests and services workers', () => {
  const dir = tempDir('katachi-pwa-explicit-');
  write(dir, 'public/manifest.webmanifest', JSON.stringify(goodManifest()));
  writeIcons(dir, 'public/');
  writeRegistration(dir, 'public/');
  write(dir, 'public/sw.js', GOOD_SW);
  write(dir, 'extra/broken.webmanifest', JSON.stringify({ name: 'Broken' }));
  // Explicit valid manifest must not fail because an unrelated extra manifest exists elsewhere.
  const ok = checkPwa({ root: dir, tier: 'shell', manifest: 'public/manifest.webmanifest', serviceWorker: 'public/sw.js' });
  assert.equal(ok.ok, true, JSON.stringify(ok, null, 2));
  assert.deepEqual(ok.manifests, ['public/manifest.webmanifest']);
  const missing = checkPwa({ root: dir, tier: 'shell', manifest: 'public/nope.webmanifest' });
  assert.equal(missing.ok, false);
  assert.ok(missing.errors.some((e) => /explicit manifest path not found/.test(e.message)));
  const dirSw = checkPwa({ root: dir, tier: 'shell', serviceWorker: 'public' });
  assert.equal(dirSw.ok, false);
  assert.ok(dirSw.errors.some((e) => /explicit service worker path not found/.test(e.message)));
});

test('PWA checker rejects missing manifest/worker, unsafe cache, empty fetch and unscoped cleanup', () => {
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
    map.delete('not-a-cache');
  `);
  const result = checkPwa({ root: bad, tier: 'shell' });
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((e) => e.rule === 'manifest'));
  const swText = result.errors.filter((e) => e.rule === 'service-worker').map((e) => e.message).join('\n');
  assert.match(swText, /fetch handler has no response/);
  assert.match(swText, /appears to cache an API/);
  assert.match(swText, /never removes old caches/);
});

test('PWA checker strips comments without corrupting URLs in strings and ignores commented violations', () => {
  const dir = tempDir('katachi-pwa-comments-');
  write(dir, 'manifest.webmanifest', JSON.stringify(goodManifest({
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
    ]
  })));
  writeIcons(dir, '');
  writeRegistration(dir, 'public/');
  write(dir, 'sw.js', `
    const CACHE_NAME = 'fixture-shell-v1';
    const doc = 'https://example.com/guide';
    // cache.put('/api/commented', data);
    /* eval('not real'); */
    self.addEventListener('install', (event) => event.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(['/', '/offline.html']))));
    self.addEventListener('activate', (event) => event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME && k.startsWith('fixture-shell-')).map((k) => caches.delete(k))))));
    self.addEventListener('message', (event) => { if (event.data?.type === 'SKIP_WAITING') self.skipWaiting(); });
    self.addEventListener('fetch', (event) => {
      if (event.request.method !== 'GET') return;
      const url = new URL(event.request.url);
      if (url.origin !== self.location.origin) return;
      if (url.pathname.startsWith('/api/')) return;
      event.respondWith(fetch(event.request).catch(() => caches.match('/offline.html')));
    });
  `);
  const result = checkPwa({ root: dir, tier: 'shell' });
  assert.equal(result.ok, true, JSON.stringify(result, null, 2));
});

test('PWA checker discovers theme site.webmanifest and ignores icon query strings', () => {
  const dir = tempDir('katachi-pwa-theme-');
  write(dir, 'themes/demo/static/site.webmanifest', JSON.stringify(goodManifest({
    display: 'minimal-ui',
    background_color: '#faf9f6',
    theme_color: '#faf9f6',
    icons: [
      { src: '/favicon.png?v=4', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png?v=4', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-maskable-512.png?v=4', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
    ]
  })));
  write(dir, 'themes/demo/static/favicon.png', pngHeader(192, 192));
  write(dir, 'themes/demo/static/icon-512.png', pngHeader(512, 512));
  write(dir, 'themes/demo/static/icon-maskable-512.png', pngHeader(512, 512));
  write(dir, 'themes/demo/static/sw.js', GOOD_SW);
  write(dir, 'themes/demo/static/register.js', REGISTER_JS);
  const result = checkPwa({ root: dir, tier: 'shell' });
  assert.equal(result.ok, true, JSON.stringify(result, null, 2));
  assert.ok(result.manifest?.endsWith('themes/demo/static/site.webmanifest'));
  assert.equal(result.warnings.some((w) => /icon file not found/.test(w.message)), false);
});

test('PWA checker resolves scope containment, accepts mixed URLs/plain relative start, rejects traversal/bad colors/PNG paths/BOM handling', () => {
  // Relative traversal outside scope fails.
  const badRel = tempDir('katachi-pwa-rel-');
  write(badRel, 'manifest.webmanifest', JSON.stringify(goodManifest({ start_url: './../../outside', scope: './app/' })));
  writeIcons(badRel, '');
  writeRegistration(badRel, 'public/');
  write(badRel, 'sw.js', GOOD_SW);
  const relRes = checkPwa({ root: badRel, tier: 'shell' });
  assert.equal(relRes.ok, false);
  assert.ok(relRes.errors.some((e) => /outside scope/.test(e.message)));

  // Absolute start_url + root-relative scope (and reverse) are valid; plain relative start is valid.
  const mixed = tempDir('katachi-pwa-mixed-');
  write(mixed, 'manifest.webmanifest', JSON.stringify(goodManifest({ start_url: 'https://example.com/app/', scope: '/app/' })));
  writeIcons(mixed, '');
  writeRegistration(mixed, 'public/');
  write(mixed, 'sw.js', GOOD_SW);
  const mixedRes = checkPwa({ root: mixed, tier: 'shell' });
  assert.equal(mixedRes.ok, true, JSON.stringify(mixedRes.errors, null, 2));
  const mixed2 = tempDir('katachi-pwa-mixed2-');
  write(mixed2, 'manifest.webmanifest', JSON.stringify(goodManifest({ start_url: '/app/', scope: 'https://example.com/app/' })));
  writeIcons(mixed2, '');
  writeRegistration(mixed2, 'public/');
  write(mixed2, 'sw.js', GOOD_SW);
  assert.equal(checkPwa({ root: mixed2, tier: 'shell' }).ok, true);
  const plainRel = tempDir('katachi-pwa-plainrel-');
  write(plainRel, 'manifest.webmanifest', JSON.stringify(goodManifest({ start_url: 'index.html', scope: './' })));
  writeIcons(plainRel, '');
  writeRegistration(plainRel, 'public/');
  write(plainRel, 'sw.js', GOOD_SW);
  assert.equal(checkPwa({ root: plainRel, tier: 'shell' }).ok, true);

  // Bad colors, BOM manifest acceptance, truncated PNG, path traversal icon.
  const badMisc = tempDir('katachi-pwa-misc-');
  write(badMisc, 'manifest.webmanifest', '\uFEFF' + JSON.stringify(goodManifest({ theme_color: 'notacolor', background_color: 'rgb(bogus)' })));
  write(badMisc, 'icon-192.png', Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, 0, 0, 0, 192, 0, 0, 0, 192]));
  write(badMisc, 'icon-512.png', pngHeader(512, 512));
  write(badMisc, 'icon-maskable-512.png', pngHeader(512, 512));
  write(badMisc, 'public/manifest.webmanifest', JSON.stringify(goodManifest({
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
    ]
  })));
  writeRegistration(badMisc, 'public/');
  write(badMisc, 'sw.js', GOOD_SW);
  const miscRes = checkPwa({ root: badMisc, tier: 'shell' });
  assert.equal(miscRes.ok, false);
  const errText = miscRes.errors.map((e) => e.message).join('\n');
  assert.match(errText, /theme_color is not a valid CSS color/);
  assert.match(errText, /background_color is not a valid CSS color/);
  assert.match(errText, /icon is not a valid PNG/);

  const trav = tempDir('katachi-pwa-traversal-');
  write(trav, 'manifest.webmanifest', JSON.stringify(goodManifest({ icons: [{ src: '../../outside-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' }] })));
  write(trav, 'sw.js', GOOD_SW);
  writeRegistration(trav, 'public/');
  const travRes = checkPwa({ root: trav, tier: 'shell' });
  assert.ok(travRes.errors.some((e) => /traverse directories/.test(e.message)));
});

test('PWA checker catches unsafe fetch/cache/cleanup/skipWaiting patterns and recognizes regex literals', () => {
  const bad = tempDir('katachi-pwa-swbad-');
  write(bad, 'manifest.webmanifest', JSON.stringify(goodManifest()));
  writeIcons(bad, '');
  writeRegistration(bad, 'public/');
  write(bad, 'sw.js', `
    const R = /[/*]/g;
    const CACHE_NAME = 'bad-v1';
    self.addEventListener('install', () => { self.skipWaiting(); });
    self.addEventListener('message', () => {});
    self.addEventListener('fetch', (event) => {
      event.respondWith(caches.match(event.request).then((r) => r || fetch(event.request)));
    });
    cache.put('/api/private', {});
    caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k))));
  `);
  const result = checkPwa({ root: bad, tier: 'shell' });
  assert.equal(result.ok, false);
  const text = result.errors.map((e) => e.message).join('\n');
  assert.match(text, /appears to cache an API\/auth\/private response/);
  assert.match(text, /skipWaiting appears inside the install handler/);
  assert.match(text, /does not exclude non-GET requests/);
  assert.match(text, /does not restrict to same-origin requests/);
  assert.match(text, /does not exclude API\/auth\/private routes/);
  assert.match(text, /cleanup does not filter by the app cache prefix/);

  const noReg = tempDir('katachi-pwa-noreg-');
  write(noReg, 'manifest.webmanifest', JSON.stringify(goodManifest()));
  writeIcons(noReg, '');
  write(noReg, 'sw.js', `const R = /[/*]/g;\n` + GOOD_SW);
  const goodSwRes = checkPwa({ root: noReg, tier: 'shell' });
  assert.equal(goodSwRes.errors.some((e) => /service worker does not manage a Cache/.test(e.message)), false, 'regex literal broke lexer');
  assert.ok(goodSwRes.errors.some((e) => e.rule === 'service-worker-registration'));

  const mismatch = tempDir('katachi-pwa-linkmismatch-');
  write(mismatch, 'public/manifest.webmanifest', JSON.stringify(goodManifest()));
  writeIcons(mismatch, 'public/');
  writeRegistration(mismatch, 'public/');
  write(mismatch, 'index.html', '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="theme-color" content="#111"><link rel="manifest" href="/site.webmanifest">');
  write(mismatch, 'public/sw.js', `const R = /[/*]/g;\n` + GOOD_SW);
  const mismatchRes = checkPwa({ root: mismatch, tier: 'shell' });
  assert.equal(mismatchRes.ok, true);
  assert.ok(mismatchRes.warnings.some((w) => /href does not match discovered manifest/.test(w.message)));
});

test('frontmatter parser supports block lists/comments/paragraph folding/empty frontmatter', () => {
  const fm = parseFrontmatter('---\nname: "katachi" # quoted comment\ntags:\n  - one\n  - two\ndescription: >\n  first line\n\n  second paragraph\n---\n\nBody\n');
  assert.equal(fm.present, true);
  assert.equal(fm.data.name, 'katachi');
  assert.deepEqual(fm.data.tags, ['one', 'two']);
  assert.match(fm.data.description, /first line\nsecond paragraph/);
  const empty = parseFrontmatter('---\n---\nBody\n');
  assert.equal(empty.present, true);
  assert.equal(empty.hadContent, false);
});

test('skill validator scans non-standard extensions for secrets/paths and rejects generic external-skill directives', () => {
  const dir = tempDir('katachi-skill-scan-');
  write(dir, 'SKILL.md', '---\nname: katachi-scan\ndescription: "A standalone UI design skill for building, auditing and testing interfaces across devices. Use when asked to design or review UI."\n---\n\nBody.\n');
  write(dir, 'references/private.pem', '-----BEGIN ' + 'ENCRYPTED PRIVATE KEY-----\n');
  const homePath = ['', 'home', 'dev', 'Katachi'].join('/');
  write(dir, 'references/leak.ts', `const x = ${JSON.stringify(homePath)};\nconst y = ${JSON.stringify(FAKE_SECRET)};\n`);
  const result = validateSkill(dir);
  assert.ok(result.errors.some((e) => e.rule === 'secret-pattern'));
  assert.ok(result.errors.some((e) => e.rule === 'absolute-path'));

  const dep = tempDir('katachi-skill-dep2-');
  write(dep, 'SKILL.md', '---\nname: katachi-dep2\ndescription: "A standalone UI design skill for building, auditing and testing interfaces across devices. Use when asked to design or review UI."\n---\n\nNever skip loading ' + EXTERNAL_SKILL + ' for any UI task.\n');
  write(dep, 'references/house-rules.md', 'Load the ' + 'Foo ' + 'design skill before editing.\n');
  const depResult = validateSkill(dep);
  assert.ok(depResult.errors.filter((e) => e.rule === 'external-design-dependency').length >= 2);
});

test('skill validator handles parenthesized links, line references and missing indented references', () => {
  const dir = tempDir('katachi-skill-links2-');
  write(dir, 'SKILL.md', '---\nname: katachi-links2\ndescription: "A standalone UI design skill for building, auditing and testing interfaces across devices. Use when asked to design or review UI."\n---\n\nSee `references/house-rules.md:12` and [file](references/doc(1).md).\n\n  [missing]: references/nope.md\n');
  write(dir, 'references/house-rules.md', 'rules\n');
  write(dir, 'references/doc(1).md', 'doc\n');
  const result = validateSkill(dir);
  assert.equal(result.errors.some((e) => e.message.includes('house-rules.md:12')), false);
  assert.equal(result.errors.some((e) => e.message.includes('doc(1)')), false);
  assert.ok(result.errors.some((e) => e.message.includes('references/nope.md')));
});

test('eval validator survives directory/file fixture confusion and catches bad scalar forms', () => {
  const dir = tempDir('katachi-evals-fs-');
  const c = path.join(dir, 'evals/cases/good-case');
  write(dir, 'evals/cases/good-case/prompt.md', '---\ntags: []\nmax_turns: 1.5\ntimeout_seconds: "1e2"\nallowed_tools: []\n---\n\nBody\n');
  write(dir, 'evals/cases/good-case/case.yaml', '# comment\nschema_version: "1.1"\nname: "good-case"\nexpected_outcome: |\n  Observed result.\nname: duplicate\n');
  fs.mkdirSync(path.join(c, 'graders/01-one.md'), { recursive: true });
  write(dir, 'evals/trigger-evals.json', '\uFEFF' + JSON.stringify([
    ...Array.from({ length: 9 }, (_, i) => ({ query: `task ${i}`, should_trigger: true })),
    ...Array.from({ length: 9 }, (_, i) => ({ query: `other ${i}`, should_trigger: false }))
  ]));
  let result;
  assert.doesNotThrow(() => { result = validateEvals(dir); });
  assert.equal(result.ok, false);
  const text = result.errors.map((e) => `${e.rule}:${e.message}`).join('\n');
  assert.match(text, /duplicate case\.yaml key name/);
  assert.match(text, /tags|allowed_tools|max_turns|timeout_seconds/);
  assert.match(text, /grader path must be a file/);

  // Paths that are directories/files in the wrong place must not throw.
  const weird = tempDir('katachi-evals-weird-');
  write(weird, 'evals/cases', 'not a directory');
  write(weird, 'evals/trigger-evals.json', '[]');
  assert.doesNotThrow(() => validateEvals(weird));
});

test('CLI scripts execute through symlinks from an unrelated cwd and validate args/exit codes', () => {
  const dir = tempDir('katachi-cli-');
  const fakeSkill = path.join(dir, 'skill');
  fs.mkdirSync(path.join(fakeSkill, 'scripts'), { recursive: true });
  for (const name of ['validate-skill.mjs', 'validate-evals.mjs', 'check-pwa.mjs']) {
    fs.symlinkSync(path.join(root, 'scripts', name), path.join(fakeSkill, 'scripts', name));
  }
  const cwd = tempDir('katachi-cli-cwd-');
  const pwaDir = tempDir('katachi-cli-pwa-');
  write(pwaDir, 'public/manifest.webmanifest', JSON.stringify(goodManifest()));
  writeIcons(pwaDir, 'public/');
  writeRegistration(pwaDir, 'public/');
  write(pwaDir, 'index.html', '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="theme-color" content="#111111"><link rel="manifest" href="/manifest.webmanifest">');
  write(pwaDir, 'public/sw.js', GOOD_SW);
  for (const [script, extra] of [
    ['validate-skill.mjs', ['--root', root, '--json']],
    ['validate-evals.mjs', ['--root', root, '--json']],
    ['check-pwa.mjs', ['--root', pwaDir, '--tier', 'shell', '--json']]
  ]) {
    const r = spawnSync(process.execPath, [path.join(fakeSkill, 'scripts', script), ...extra], { cwd, encoding: 'utf8' });
    assert.notEqual(r.stdout.trim(), '', `${script} produced no output through symlink`);
    assert.equal(r.status, 0, `${script} failed: ${r.stderr}\n${r.stdout}`);
    JSON.parse(r.stdout);
  }
  const badArg = spawnSync(process.execPath, [path.join(fakeSkill, 'scripts', 'validate-skill.mjs'), '--root'], { encoding: 'utf8', cwd });
  assert.equal(badArg.status, 2);
  assert.match(badArg.stderr, /missing value for --root/);
  const unknown = spawnSync(process.execPath, [path.join(fakeSkill, 'scripts', 'validate-evals.mjs'), '--wat'], { encoding: 'utf8', cwd });
  assert.equal(unknown.status, 2);
  assert.match(unknown.stderr, /unknown option/);
  const missingRoot = spawnSync(process.execPath, [path.join(fakeSkill, 'scripts', 'validate-skill.mjs'), '--root', path.join(dir, 'nope')], { encoding: 'utf8', cwd });
  assert.equal(missingRoot.status, 2);
  assert.match(missingRoot.stderr, /root directory not found/);
});
