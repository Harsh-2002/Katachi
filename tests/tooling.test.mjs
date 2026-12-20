import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tempDirs = [];
function tempDir(prefix) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}
test.after(() => { for (const d of tempDirs) fs.rmSync(d, { recursive: true, force: true }); });

test('verify-web CLI validates arguments and reports missing Playwright clearly', () => {
  const script = path.join(root, 'scripts', 'verify-web.mjs');
  const help = spawnSync(process.execPath, [script, '--help'], { encoding: 'utf8' });
  assert.equal(help.status, 0);
  assert.match(help.stdout, /verify-web/);
  const noUrl = spawnSync(process.execPath, [script], { encoding: 'utf8' });
  assert.equal(noUrl.status, 2);
  assert.match(noUrl.stderr, /--url is required/);
  const badViewport = spawnSync(process.execPath, [script, '--url', 'http://localhost:1', '--viewports', 'wide'], { encoding: 'utf8' });
  assert.equal(badViewport.status, 2);
  assert.match(badViewport.stderr, /invalid viewport/);
  const badOption = spawnSync(process.execPath, [script, '--url', 'http://localhost:1', '--wat'], { encoding: 'utf8' });
  assert.equal(badOption.status, 2);
  const missing = spawnSync(process.execPath, [script, '--url', 'http://localhost:1', '--playwright', path.join(root, 'does-not-exist'), '--no-axe'], { encoding: 'utf8', env: { ...process.env, KATACHI_PLAYWRIGHT: '' } });
  assert.equal(missing.status, 1);
  assert.match(missing.stdout, /Playwright module not found/);
});

test('package-skill builds a payload tarball with checksum and excludes local artifacts', (t) => {
  if (spawnSync('tar', ['--version'], { encoding: 'utf8' }).status !== 0) { t.skip('tar not available'); return; }
  const script = path.join(root, 'scripts', 'package-skill.mjs');
  const out = tempDir('katachi-pkg-');
  const run = spawnSync(process.execPath, [script, '--out', out, '--json'], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr + run.stdout);
  const result = JSON.parse(run.stdout);
  assert.ok(fs.existsSync(result.archive));
  assert.ok(fs.existsSync(result.checksumFile));
  assert.match(result.sha256, /^[0-9a-f]{64}$/);
  assert.equal(fs.readFileSync(result.checksumFile, 'utf8').split(/\s+/)[0], result.sha256);
  const list = spawnSync('tar', ['-tzf', result.archive], { encoding: 'utf8' });
  assert.equal(list.status, 0, list.stderr);
  const entries = list.stdout.split('\n');
  for (const expected of ['./SKILL.md', './CHANGELOG.md', './NOTICE.md', './install.ps1', './assets/starter/index.html', './scripts/scaffold.mjs']) {
    assert.ok(entries.some((e) => e === expected || e === expected.replace(/^\.\//, '')), `missing ${expected}`);
  }
  assert.equal(entries.some((e) => /\/contributions\/|\/results\/|\/workspaces\/|node_modules|\.git\//.test(e)), false, 'local artifacts should be excluded');
  const dry = spawnSync(process.execPath, [script, '--out', out, '--dry-run', '--json'], { encoding: 'utf8' });
  assert.equal(dry.status, 0);
  assert.equal(JSON.parse(dry.stdout).dryRun, true);
});
