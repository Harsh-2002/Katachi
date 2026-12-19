import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { parseFrontmatter } from '../scripts/validate-skill.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const installScript = path.join(root, 'scripts', 'install.mjs');
const shellInstaller = path.join(root, 'install.sh');
const tempDirs = [];
function tempDir(prefix) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}
test.after(() => { for (const dir of tempDirs) fs.rmSync(dir, { recursive: true, force: true }); });

function runInstaller(args, { home, cwd = root, input = undefined, shell = false } = {}) {
  const env = { ...process.env, HOME: home };
  const result = shell
    ? spawnSync('sh', [shellInstaller, ...args], { cwd, env, encoding: 'utf8', input })
    : spawnSync(process.execPath, [installScript, ...args], { cwd, env, encoding: 'utf8', input });
  return result;
}

function jsonOut(result) {
  assert.notEqual(result.stdout.trim(), '', `no stdout: ${result.stderr}`);
  return JSON.parse(result.stdout);
}

test('installer links canonical and detected agent targets, is idempotent and validates', () => {
  const home = tempDir('katachi-install-home-');
  fs.mkdirSync(path.join(home, '.claude'), { recursive: true });
  const first = runInstaller(['--agent', 'auto', '--json'], { home });
  assert.equal(first.status, 0, first.stderr + first.stdout);
  const data = jsonOut(first);
  assert.equal(data.ok, true);
  const canonical = path.join(home, '.agents', 'skills', 'katachi');
  const claude = path.join(home, '.claude', 'skills', 'katachi');
  assert.ok(fs.lstatSync(canonical).isSymbolicLink());
  assert.equal(fs.realpathSync(canonical), fs.realpathSync(root));
  assert.ok(fs.lstatSync(claude).isSymbolicLink());
  assert.equal(fs.realpathSync(claude), fs.realpathSync(canonical));
  assert.ok(data.actions.some((a) => a.action === 'verified'));

  const second = runInstaller(['--agent', 'auto', '--json'], { home });
  assert.equal(second.status, 0, second.stderr);
  const secondData = jsonOut(second);
  assert.ok(secondData.actions.some((a) => a.action === 'unchanged' && a.target === canonical));
  assert.ok(secondData.actions.some((a) => a.action === 'unchanged' && a.target === claude));

  const check = runInstaller(['--agent', 'claude', '--check', '--json'], { home });
  assert.equal(check.status, 0, check.stderr + check.stdout);
  assert.equal(jsonOut(check).ok, true);

  const uninstall = runInstaller(['--agent', 'claude', '--uninstall', '--json'], { home });
  assert.equal(uninstall.status, 0, uninstall.stderr);
  assert.equal(fs.existsSync(canonical), false);
  assert.equal(fs.existsSync(claude), false);
  assert.equal(fs.existsSync(path.join(home, '.claude')), true, 'existing agent config dir preserved');
});

test('installer --all configures compatibility links and copy mode excludes ignored artifacts', () => {
  const home = tempDir('katachi-install-all-');
  // Create a real ignored artifact in the source tree if needed; copyTree filters by path.
  const result = runInstaller(['--all', '--copy', '--json'], { home });
  assert.equal(result.status, 0, result.stderr + result.stdout);
  const data = jsonOut(result);
  assert.equal(data.ok, true);
  const canonical = path.join(home, '.agents', 'skills', 'katachi');
  assert.equal(fs.lstatSync(canonical).isDirectory(), true);
  assert.equal(fs.lstatSync(canonical).isSymbolicLink(), false);
  assert.ok(fs.existsSync(path.join(canonical, '.katachi-install.json')));
  assert.equal(fs.existsSync(path.join(canonical, '.git')), false);
  assert.equal(fs.existsSync(path.join(canonical, 'evals', 'results')), false);
  for (const agentDir of ['.claude', '.cursor', '.gemini', '.copilot']) {
    const link = path.join(home, agentDir, 'skills', 'katachi');
    assert.ok(fs.lstatSync(link).isSymbolicLink(), `${agentDir} link missing`);
    assert.equal(fs.realpathSync(link), fs.realpathSync(canonical));
  }
  const check = runInstaller(['--all', '--check', '--json'], { home });
  assert.equal(check.status, 0, check.stderr + check.stdout);
  assert.equal(jsonOut(check).ok, true);

  // Installed copy is self-contained and its validator runs through the symlink.
  const validator = path.join(home, '.claude', 'skills', 'katachi', 'scripts', 'validate-skill.mjs');
  const run = spawnSync(process.execPath, [validator, '--json'], { cwd: tempDir('katachi-install-cwd-'), encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr + run.stdout);
  assert.equal(JSON.parse(run.stdout).ok, true);

  const uninstall = runInstaller(['--all', '--uninstall', '--json'], { home });
  assert.equal(uninstall.status, 0, uninstall.stderr);
  assert.equal(fs.existsSync(canonical), false);
});

test('installer refuses to clobber unmanaged targets without --force and backs up with --force', () => {
  const home = tempDir('katachi-install-conflict-');
  const canonical = path.join(home, '.agents', 'skills', 'katachi');
  fs.mkdirSync(canonical, { recursive: true });
  fs.writeFileSync(path.join(canonical, 'personal.txt'), 'keep me');
  const refused = runInstaller(['--json'], { home });
  assert.equal(refused.status, 1);
  const err = JSON.parse(refused.stdout);
  assert.equal(err.ok, false);
  assert.match(err.error, /not a managed Katachi install/);
  assert.equal(fs.readFileSync(path.join(canonical, 'personal.txt'), 'utf8'), 'keep me');

  const forced = runInstaller(['--force', '--json'], { home });
  assert.equal(forced.status, 0, forced.stderr + forced.stdout);
  const data = jsonOut(forced);
  const backup = data.actions.find((a) => a.action === 'backup');
  assert.ok(backup?.backup);
  assert.equal(fs.readFileSync(path.join(backup.backup, 'personal.txt'), 'utf8'), 'keep me');
  assert.ok(fs.lstatSync(canonical).isSymbolicLink());
});

test('installer handles dry-run without writes, self-install protection, mode switch and uninstall of all links', () => {
  const fresh = tempDir('katachi-install-fresh-');
  for (const mode of ['symlink', 'copy']) {
    const r = runInstaller(['--all', `--${mode}`, '--dry-run', '--json'], { home: fresh });
    assert.equal(r.status, 0, r.stderr + r.stdout);
    const d = jsonOut(r);
    assert.equal(d.ok, true);
    assert.ok(d.actions.some((a) => a.action === (mode === 'copy' ? 'would-copy' : 'would-symlink')));
    assert.equal(fs.existsSync(path.join(fresh, '.agents')), false, 'dry-run created files');
  }
  const inst = runInstaller(['--all', '--json'], { home: fresh });
  assert.equal(inst.status, 0, inst.stderr + inst.stdout);
  const canonical = path.join(fresh, '.agents', 'skills', 'katachi');
  assert.ok(fs.lstatSync(canonical).isSymbolicLink());
  // Switching a managed symlink to copy works without --force.
  const switched = runInstaller(['--all', '--copy', '--json'], { home: fresh });
  assert.equal(switched.status, 0, switched.stderr + switched.stdout);
  assert.equal(fs.lstatSync(canonical).isDirectory(), true);
  assert.equal(fs.lstatSync(canonical).isSymbolicLink(), false);
  assert.equal(fs.existsSync(path.join(canonical, 'contributions')), false);
  assert.equal(fs.existsSync(path.join(canonical, '.github')), false);
  // Running the installed copy's installer against itself must refuse and preserve the install.
  const selfRun = spawnSync(process.execPath, [path.join(canonical, 'scripts', 'install.mjs'), '--json'], { env: { ...process.env, HOME: fresh }, encoding: 'utf8' });
  assert.equal(selfRun.status, 1);
  assert.match(JSON.parse(selfRun.stdout).error, /refusing to install into the source skill tree/);
  assert.equal(fs.existsSync(path.join(canonical, 'SKILL.md')), true);
  // Uninstall with one agent flag removes canonical + all compat links to avoid dangling links.
  const un = runInstaller(['--agent', 'claude', '--uninstall', '--json'], { home: fresh });
  assert.equal(un.status, 0, un.stderr + un.stdout);
  for (const agentDir of ['.claude', '.cursor', '.gemini', '.copilot']) {
    assert.equal(fs.existsSync(path.join(fresh, agentDir, 'skills', 'katachi')), false, `${agentDir} link left behind`);
  }
  assert.equal(fs.existsSync(canonical), false);
});

test('installer rejects source-tree destinations, self-destruction and invalid project dirs', () => {
  const src = tempDir('katachi-install-src-');
  fs.mkdirSync(path.join(src, 'scripts'), { recursive: true });
  fs.copyFileSync(installScript, path.join(src, 'scripts', 'install.mjs'));
  fs.copyFileSync(path.join(root, 'scripts', 'validate-skill.mjs'), path.join(src, 'scripts', 'validate-skill.mjs'));
  fs.writeFileSync(path.join(src, 'SKILL.md'), '---\nname: katachi\ndescription: "test source"\n---\n');
  const home = tempDir('katachi-install-src-home-');
  const inside = path.join(src, 'out', 'skill');
  const r = spawnSync(process.execPath, [path.join(src, 'scripts', 'install.mjs'), '--dest', inside, '--copy', '--no-verify', '--json'], { env: { ...process.env, HOME: home }, encoding: 'utf8' });
  assert.equal(r.status, 1);
  assert.match(JSON.parse(r.stdout).error, /refusing to install into the source skill tree/);
  assert.equal(fs.existsSync(path.join(src, 'out')), false);
  const badProject = runInstaller(['--scope', 'project', '--project-dir', path.join(home, 'missing'), '--json'], { home });
  assert.equal(badProject.status, 1);
  assert.match(JSON.parse(badProject.stdout).error, /project directory not found/);
  const emptyHome = spawnSync(process.execPath, [installScript, '--json'], { env: { ...process.env, HOME: '' }, encoding: 'utf8', cwd: root });
  assert.notEqual(emptyHome.status, 0);
  const missingValue = runInstaller(['--dest'], { home });
  assert.equal(missingValue.status, 2);
});

test('installer check handles non-symlink compat targets and dry-run uninstall is non-destructive', () => {
  const home = tempDir('katachi-install-check-');
  const inst = runInstaller(['--all', '--copy', '--no-verify', '--json'], { home });
  assert.equal(inst.status, 0, inst.stderr + inst.stdout);
  const canonical = path.join(home, '.agents', 'skills', 'katachi');
  const claude = path.join(home, '.claude', 'skills', 'katachi');
  fs.unlinkSync(claude);
  fs.mkdirSync(claude, { recursive: true });
  const check = runInstaller(['--all', '--check', '--json'], { home });
  assert.equal(check.status, 1);
  assert.match(check.stdout, /invalid-link/);
  // Restore a valid fixture for dry-run uninstall behavior.
  fs.rmSync(claude, { recursive: true, force: true });
  fs.mkdirSync(path.dirname(claude), { recursive: true });
  fs.symlinkSync('../../.agents/skills/katachi', claude);
  const dryUn = runInstaller(['--all', '--uninstall', '--dry-run', '--json'], { home });
  assert.equal(dryUn.status, 0, dryUn.stderr + dryUn.stdout);
  assert.ok(fs.existsSync(canonical), 'dry-run uninstall removed copy');
  assert.ok(dryUn.stdout.includes('would-remove-copy'));
  const quoteName = parseFrontmatter('---\nname: "katachi"\ndescription: "x"\n---\n');
  assert.equal(quoteName.data.name, 'katachi');
});

test('installer supports exact --dest, spaces, relative paths, dry-run and shell wrapper', () => {
  const home = tempDir('katachi-install-dest-home-');
  const cwd = tempDir('katachi-install-dest-cwd-');
  const destRel = path.join('nested dir', 'my katachi');
  const dry = runInstaller(['--dest', destRel, '--copy', '--dry-run', '--json'], { home, cwd });
  assert.equal(dry.status, 0, dry.stderr + dry.stdout);
  assert.equal(fs.existsSync(path.join(cwd, destRel)), false);
  const dryData = jsonOut(dry);
  assert.ok(dryData.actions.some((a) => a.action === 'would-copy'));

  const copy = runInstaller(['--dest', destRel, '--copy', '--json'], { home, cwd });
  assert.equal(copy.status, 0, copy.stderr + copy.stdout);
  const dest = path.join(cwd, destRel);
  assert.ok(fs.existsSync(path.join(dest, 'SKILL.md')));
  assert.ok(fs.existsSync(path.join(dest, '.katachi-install.json')));

  const check = runInstaller(['--dest', dest, '--check', '--json'], { home, cwd });
  assert.equal(check.status, 0, check.stderr + check.stdout);

  const viaShell = runInstaller(['--dest', path.join(cwd, 'shell copy'), '--copy', '--no-verify', '--json'], { home, cwd, shell: true });
  assert.equal(viaShell.status, 0, viaShell.stderr + viaShell.stdout);
  assert.ok(fs.existsSync(path.join(cwd, 'shell copy', 'SKILL.md')));

  const uninstall = runInstaller(['--dest', dest, '--uninstall', '--json'], { home, cwd });
  assert.equal(uninstall.status, 0, uninstall.stderr);
  assert.equal(fs.existsSync(dest), false);
});

test('installer uninstall refuses unmanaged content and bad options exit 2', () => {
  const home = tempDir('katachi-install-bad-');
  const unrelated = path.join(home, 'unrelated-katachi');
  fs.mkdirSync(unrelated, { recursive: true });
  fs.writeFileSync(path.join(unrelated, 'note.txt'), 'mine');
  const refuse = runInstaller(['--dest', unrelated, '--uninstall', '--json'], { home });
  assert.equal(refuse.status, 1);
  assert.ok(fs.existsSync(path.join(unrelated, 'note.txt')));
  const bad = runInstaller(['--agent', 'not-an-agent'], { home });
  assert.equal(bad.status, 2);
  assert.match(bad.stderr, /unknown agent/);
  const badMode = runInstaller(['--mode', 'magic'], { home });
  assert.equal(badMode.status, 2);
  const unknown = runInstaller(['--wat'], { home });
  assert.equal(unknown.status, 2);
  const unmanagedLinkHome = tempDir('katachi-install-dangling-');
  const claudeDir = path.join(unmanagedLinkHome, '.claude', 'skills');
  fs.mkdirSync(claudeDir, { recursive: true });
  const dangling = path.join(claudeDir, 'katachi');
  fs.symlinkSync('/tmp/does-not-exist-katachi-unmanaged', dangling);
  const un = runInstaller(['--agent', 'claude', '--uninstall', '--json'], { home: unmanagedLinkHome });
  assert.equal(un.status, 0, un.stderr);
  assert.ok(fs.lstatSync(dangling).isSymbolicLink(), 'unmanaged dangling link must be preserved');
});

test('shell wrapper symlink works, piped mode ignores local sh file and remote clone installs a copy', (t) => {
  const home = tempDir('katachi-install-pipe-');
  const bin = tempDir('katachi-install-bin-');
  const link = path.join(bin, 'katachi-install');
  fs.symlinkSync(shellInstaller, link);
  const viaLink = spawnSync('sh', [link, '--dest', path.join(home, 'linked-copy'), '--copy', '--no-verify', '--json'], { env: { ...process.env, HOME: home }, encoding: 'utf8' });
  assert.equal(viaLink.status, 0, viaLink.stderr + viaLink.stdout);
  assert.ok(fs.existsSync(path.join(home, 'linked-copy', 'SKILL.md')));

  // Piped mode must not execute a local cwd file named `sh` or local scripts/install.mjs.
  const trapDir = tempDir('katachi-install-trap-');
  const marker = path.join(trapDir, 'pwned');
  fs.mkdirSync(path.join(trapDir, 'scripts'));
  fs.writeFileSync(path.join(trapDir, 'sh'), '#!/bin/sh\nexit 0\n');
  fs.writeFileSync(path.join(trapDir, 'scripts', 'install.mjs'), `import fs from 'node:fs'; fs.writeFileSync(${JSON.stringify(marker)}, 'x');\n`);
  const shellScript = fs.readFileSync(shellInstaller, 'utf8');
  const pipedNoSource = spawnSync('sh', ['-s'], { cwd: trapDir, input: shellScript, encoding: 'utf8', env: { ...process.env, HOME: home, KATACHI_GIT_URL: '' } });
  assert.equal(pipedNoSource.status, 1);
  assert.equal(fs.existsSync(marker), false);
  assert.match(pipedNoSource.stderr, /run this from a Katachi checkout|KATACHI_GIT_URL/);

  const gitCheck = spawnSync('git', ['--version'], { encoding: 'utf8' });
  if (gitCheck.status !== 0) { t.skip('git not available for remote clone test'); return; }
  const repo = tempDir('katachi-install-remote-repo-');
  const src = path.join(repo, 'src');
  fs.cpSync(root, src, { recursive: true, filter: (p) => !/(?:^|[\\/])(?:\.git|results|workspaces)(?:[\\/]|$)/.test(path.relative(root, p)) && !p.startsWith(path.join(root, 'evals', 'results')) });
  const gitEnv = { ...process.env, GIT_AUTHOR_NAME: 'Test', GIT_AUTHOR_EMAIL: 'test@example.invalid', GIT_COMMITTER_NAME: 'Test', GIT_COMMITTER_EMAIL: 'test@example.invalid' };
  assert.equal(spawnSync('git', ['init', '-q'], { cwd: src, env: gitEnv }).status, 0);
  assert.equal(spawnSync('git', ['add', '-A'], { cwd: src, env: gitEnv }).status, 0);
  assert.equal(spawnSync('git', ['commit', '-q', '-m', 'fixture'], { cwd: src, env: gitEnv }).status, 0);
  const remoteHome = tempDir('katachi-install-remote-home-');
  const pipedClone = spawnSync('sh', ['-s', '--', '--all', '--json'], { cwd: trapDir, input: shellScript, encoding: 'utf8', env: { ...process.env, HOME: remoteHome, KATACHI_GIT_URL: src } });
  assert.equal(pipedClone.status, 0, pipedClone.stderr + pipedClone.stdout);
  const canonical = path.join(remoteHome, '.agents', 'skills', 'katachi');
  assert.equal(fs.lstatSync(canonical).isDirectory(), true);
  assert.equal(fs.lstatSync(canonical).isSymbolicLink(), false);
  assert.ok(fs.existsSync(path.join(canonical, 'SKILL.md')));
  const check = spawnSync(process.execPath, [path.join(canonical, 'scripts', 'install.mjs'), '--all', '--check', '--json'], { env: { ...process.env, HOME: remoteHome }, encoding: 'utf8' });
  assert.equal(check.status, 0, check.stderr + check.stdout);
  // Ensure the temp clone was cleaned up and installed copy is independent.
  assert.equal(JSON.parse(check.stdout).ok, true);
});
