import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { auditUi } from '../scripts/audit-ui.mjs';
import { checkPwa } from '../scripts/check-pwa.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const script = path.join(root, 'scripts', 'scaffold.mjs');
const tempDirs = [];
function tempDir(prefix) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}
test.after(() => { for (const d of tempDirs) fs.rmSync(d, { recursive: true, force: true }); });

test('scaffold creates a clean accessible starter that passes audit-ui and check-pwa', () => {
  const dir = tempDir('katachi-scaffold-');
  const target = path.join(dir, 'starter app');
  const run = spawnSync(process.execPath, [script, '--root', target, '--name', 'Demo & Notes', '--json'], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr + run.stdout);
  const result = JSON.parse(run.stdout);
  assert.equal(result.ok, true);
  assert.equal(result.slug, 'demo-notes');
  for (const rel of [
    'index.html', 'offline.html', 'manifest.webmanifest', 'tokens.css', 'app.css', 'app.js',
    'register.js', 'sw.js', 'DESIGN.md', 'README.md', 'icons/icon-192.png', 'icons/icon-512.png',
    'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png'
  ]) assert.ok(fs.existsSync(path.join(target, rel)), `missing ${rel}`);

  const html = fs.readFileSync(path.join(target, 'index.html'), 'utf8');
  assert.match(html, /Demo &amp; Notes/);
  assert.doesNotMatch(html, /\{\{[A-Z_]+\}\}/);
  const manifest = JSON.parse(fs.readFileSync(path.join(target, 'manifest.webmanifest'), 'utf8'));
  assert.equal(manifest.name, 'Demo & Notes');
  assert.equal(manifest.start_url, './');

  const audit = auditUi({ root: target });
  assert.equal(audit.ok, true, JSON.stringify(audit.errors, null, 2));
  assert.equal(audit.errorsCount, 0);
  assert.equal(audit.warningsCount, 0, JSON.stringify(audit.warnings, null, 2));
  const pwa = checkPwa({ root: target, tier: 'shell' });
  assert.equal(pwa.ok, true, JSON.stringify(pwa.errors, null, 2));
  assert.equal(pwa.errors.length, 0);
});

test('scaffold refuses existing files unless --force and dry-run writes nothing', () => {
  const dir = tempDir('katachi-scaffold-edge-');
  const target = path.join(dir, 'app');
  const dry = spawnSync(process.execPath, [script, '--root', target, '--name', 'Dry App', '--dry-run', '--json'], { encoding: 'utf8' });
  assert.equal(dry.status, 0, dry.stderr + dry.stdout);
  assert.equal(fs.existsSync(target), false);
  assert.ok(JSON.parse(dry.stdout).actions.every((a) => a.action.startsWith('would-')));

  const first = spawnSync(process.execPath, [script, '--root', target, '--name', 'First'], { encoding: 'utf8' });
  assert.equal(first.status, 0, first.stderr + first.stdout);
  const other = path.join(target, 'notes.txt');
  fs.writeFileSync(other, 'keep');
  fs.writeFileSync(path.join(target, 'index.html'), 'customized');
  const refused = spawnSync(process.execPath, [script, '--root', target, '--name', 'Second', '--json'], { encoding: 'utf8' });
  assert.equal(refused.status, 1);
  assert.match(JSON.parse(refused.stdout).error, /refusing to overwrite/);
  assert.equal(fs.readFileSync(path.join(target, 'index.html'), 'utf8'), 'customized');
  assert.equal(fs.readFileSync(other, 'utf8'), 'keep');

  const forced = spawnSync(process.execPath, [script, '--root', target, '--name', 'Second', '--force'], { encoding: 'utf8' });
  assert.equal(forced.status, 0, forced.stderr + forced.stdout);
  assert.match(fs.readFileSync(path.join(target, 'index.html'), 'utf8'), /Second/);
  assert.equal(fs.readFileSync(other, 'utf8'), 'keep');

  const bad = spawnSync(process.execPath, [script, '--root', target, '--name', 'Bad', '--wat'], { encoding: 'utf8' });
  assert.equal(bad.status, 2);
  assert.match(bad.stderr, /unknown option/);
  const help = spawnSync(process.execPath, [script, '--help'], { encoding: 'utf8' });
  assert.equal(help.status, 0);
  assert.match(help.stdout, /Katachi starter scaffold/);
});
