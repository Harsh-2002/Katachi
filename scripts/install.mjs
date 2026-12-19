#!/usr/bin/env node
/**
 * Katachi cross-agent installer.
 * Canonical install: <scope>/.agents/skills/katachi (read by OpenCode, Codex,
 * Cursor, Copilot, Gemini, and other Agent Skills-compatible tools).
 * Claude Code compatibility: <scope>/.claude/skills/katachi -> canonical.
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseFrontmatter } from './validate-skill.mjs';

const SKILL_NAME = 'katachi';
const OWNED_MARKER = '.katachi-install.json';
const SOURCE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const COMPAT_AGENTS = {
  claude: { userDir: '.claude', projectDir: '.claude' },
  cursor: { userDir: '.cursor', projectDir: '.cursor' },
  gemini: { userDir: '.gemini', projectDir: '.gemini' },
  copilot: { userDir: '.copilot', projectDir: '.github' }
};
const CANONICAL_AGENTS = new Set(['auto', 'all', 'agents', 'generic', 'opencode', 'codex']);
const COPY_SKIP = new Set([
  '.git', '.github', '.gitignore', '.DS_Store', 'node_modules', 'contributions',
  'evals/results', 'evals/workspaces', 'tests/.tmp', '.katachi-install.json'
]);

function parseArgs(argv) {
  const out = {
    scope: 'user', agents: [], mode: 'symlink', force: false, dryRun: false,
    uninstall: false, check: false, json: false, help: false, version: false,
    dest: null, projectDir: process.cwd(), verify: true, quiet: false
  };
  const need = (i, flag) => {
    if (i + 1 >= argv.length || argv[i + 1].startsWith('--')) throw new Error(`missing value for ${flag}`);
    return argv[++i];
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') out.help = true;
    else if (a === '--version' || a === '-v') out.version = true;
    else if (a === '--json') out.json = true;
    else if (a === '--quiet' || a === '-q') out.quiet = true;
    else if (a === '--dry-run' || a === '-n') out.dryRun = true;
    else if (a === '--force' || a === '-f') out.force = true;
    else if (a === '--copy') out.mode = 'copy';
    else if (a === '--symlink') out.mode = 'symlink';
    else if (a === '--mode') out.mode = need(i++, '--mode');
    else if (a.startsWith('--mode=')) out.mode = a.slice(7);
    else if (a === '--scope') out.scope = need(i++, '--scope');
    else if (a.startsWith('--scope=')) out.scope = a.slice(8);
    else if (a === '--project-dir') out.projectDir = need(i++, '--project-dir');
    else if (a.startsWith('--project-dir=')) out.projectDir = a.slice(14);
    else if (a === '--dest') out.dest = need(i++, '--dest');
    else if (a.startsWith('--dest=')) out.dest = a.slice(7);
    else if (a === '--agent') out.agents.push(...need(i++, '--agent').split(',').map((s) => s.trim()).filter(Boolean));
    else if (a.startsWith('--agent=')) out.agents.push(...a.slice(8).split(',').map((s) => s.trim()).filter(Boolean));
    else if (a === '--all') out.agents.push('all');
    else if (a === '--uninstall') out.uninstall = true;
    else if (a === '--check' || a === '--verify') out.check = true;
    else if (a === '--no-verify') out.verify = false;
    else throw new Error(`unknown option: ${a}`);
  }
  if (!['symlink', 'copy'].includes(out.mode)) throw new Error('--mode must be symlink or copy');
  if (!['user', 'project'].includes(out.scope)) throw new Error('--scope must be user or project');
  const known = new Set([...CANONICAL_AGENTS, ...Object.keys(COMPAT_AGENTS)]);
  for (const agent of out.agents) if (!known.has(agent)) throw new Error(`unknown agent "${agent}" (use ${[...known].join(', ')})`);
  if (out.dest && out.agents.length) throw new Error('--dest cannot be combined with --agent/--all');
  if (out.dest && out.scope !== 'user') throw new Error('--dest cannot be combined with --scope');
  if (!out.agents.length) out.agents = ['auto'];
  return out;
}

function homeDir() {
  const h = process.env.HOME || os.homedir();
  if (!h || !path.isAbsolute(h)) throw new Error('HOME must be set to an absolute directory');
  return h;
}

function lexists(p) {
  try { fs.lstatSync(p); return true; } catch { return false; }
}

function realpathSafe(p) {
  try { return fs.realpathSync(p); } catch { return null; }
}

function canonicalTargetPath(p) {
  const abs = path.resolve(p);
  const parent = path.dirname(abs);
  const tail = [path.basename(abs)];
  let cur = parent;
  while (!lexists(cur)) {
    const up = path.dirname(cur);
    if (up === cur) break;
    tail.unshift(path.basename(cur));
    cur = up;
  }
  const real = realpathSafe(cur) || cur;
  return path.resolve(real, ...tail);
}

function isInsideOrSame(base, candidate) {
  const b = realpathSafe(base) || path.resolve(base);
  const c = canonicalTargetPath(candidate);
  return c === b || c.startsWith(b + path.sep);
}

function agentBase(scope, projectDir) {
  return scope === 'user' ? path.join(homeDir(), '.agents', 'skills') : path.join(path.resolve(projectDir), '.agents', 'skills');
}

function scopeRoot(scope, projectDir) {
  return scope === 'user' ? homeDir() : path.resolve(projectDir);
}

function compatPath(agent, scope, projectDir) {
  const root = scopeRoot(scope, projectDir);
  const agentDir = COMPAT_AGENTS[agent][scope === 'user' ? 'userDir' : 'projectDir'];
  return path.join(root, agentDir, 'skills', SKILL_NAME);
}

function targetPlan(args) {
  const projectDir = path.resolve(args.projectDir);
  if (args.scope === 'project' && !args.dest) {
    if (!fs.existsSync(projectDir) || !fs.statSync(projectDir).isDirectory()) throw new Error(`project directory not found: ${projectDir}`);
  }
  if (args.dest) {
    const dest = path.resolve(args.dest);
    return { canonical: dest, compat: [], scope: 'custom', projectDir };
  }
  const canonical = path.join(agentBase(args.scope, projectDir), SKILL_NAME);
  const requested = args.agents;
  let compatAgents = [];
  if (requested.includes('all')) compatAgents = Object.keys(COMPAT_AGENTS);
  else {
    for (const a of requested) {
      if (a in COMPAT_AGENTS) compatAgents.push(a);
      else if (a === 'auto') {
        const root = scopeRoot(args.scope, projectDir);
        for (const [name, dirs] of Object.entries(COMPAT_AGENTS)) {
          const dir = args.scope === 'user' ? dirs.userDir : dirs.projectDir;
          if (fs.existsSync(path.join(root, dir))) compatAgents.push(name);
        }
      }
    }
  }
  compatAgents = [...new Set(compatAgents)];
  const compat = compatAgents.map((agent) => ({ agent, target: compatPath(agent, args.scope, projectDir) }));
  return { canonical, compat, scope: args.scope, projectDir };
}

function allCompatTargets(scope, projectDir) {
  return Object.keys(COMPAT_AGENTS).map((agent) => ({ agent, target: compatPath(agent, scope, projectDir) }));
}

function isOwnedCopy(target) {
  try {
    if (!fs.statSync(target).isDirectory()) return false;
    const marker = JSON.parse(fs.readFileSync(path.join(target, OWNED_MARKER), 'utf8'));
    return marker?.managedBy === 'katachi-install';
  } catch { return false; }
}

function isSymlinkTo(target, expectedReal) {
  try {
    if (!fs.lstatSync(target).isSymbolicLink()) return false;
    return realpathSafe(target) === expectedReal;
  } catch { return false; }
}

function copyTree(src, dest, rel = '') {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const relPath = rel ? `${rel}/${entry.name}` : entry.name;
    if (COPY_SKIP.has(relPath) || COPY_SKIP.has(entry.name)) continue;
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyTree(s, d, relPath);
    else if (entry.isFile()) {
      fs.copyFileSync(s, d);
      const srcMode = fs.statSync(s).mode & 0o777;
      const executable = Boolean(srcMode & 0o111) || entry.name === 'install.sh' || (rel === 'scripts' && /\.(?:mjs|sh)$/.test(entry.name));
      fs.chmodSync(d, executable ? 0o755 : 0o644);
    }
  }
}

function stagingPath(target, kind) {
  return path.join(path.dirname(target), `.${path.basename(target)}.${kind}-${process.pid}-${Date.now()}`);
}

function replaceTarget(target, staging) {
  const backup = `${target}.old-${process.pid}-${Date.now()}`;
  let moved = false;
  if (lexists(target)) { fs.renameSync(target, backup); moved = true; }
  try {
    fs.renameSync(staging, target);
  } catch (error) {
    if (moved) { try { fs.renameSync(backup, target); } catch { /* ignore */ } }
    throw error;
  }
  if (moved) fs.rmSync(backup, { recursive: true, force: true });
}

function backupPath(target) {
  const base = `${target}.bak-${new Date().toISOString().replace(/[:.]/g, '-')}`;
  let out = base;
  let n = 1;
  while (lexists(out)) out = `${base}-${n++}`;
  return out;
}

function installOne(target, args, sourceReal, log) {
  if (isInsideOrSame(sourceReal, target)) {
    throw new Error(`refusing to install into the source skill tree: ${target} (run the installer from a checkout or remote clone, and choose a target outside the checkout)`);
  }
  if (args.mode === 'symlink') {
    if (isSymlinkTo(target, sourceReal)) {
      log.push({ action: 'unchanged', target, mode: 'symlink', message: 'already linked to source' });
      return;
    }
    if (lexists(target) && !isOwnedCopy(target) && !args.force) {
      throw new Error(`target exists and is not a managed Katachi install: ${target} (use --force to back it up and replace)`);
    }
    if (args.dryRun) { log.push({ action: 'would-symlink', target, source: sourceReal }); return; }
    if (lexists(target) && args.force && !isOwnedCopy(target)) {
      const bak = backupPath(target);
      fs.renameSync(target, bak);
      log.push({ action: 'backup', target, backup: bak });
    }
    fs.mkdirSync(path.dirname(target), { recursive: true });
    const staging = stagingPath(target, 'link');
    fs.symlinkSync(sourceReal, staging, process.platform === 'win32' ? 'junction' : 'dir');
    replaceTarget(target, staging);
    log.push({ action: 'symlink', target, source: sourceReal });
    return;
  }
  // copy mode: a symlink pointing at this checkout is a managed install and can switch modes without --force.
  let managedSymlink = false;
  try {
    if (fs.lstatSync(target).isSymbolicLink() && realpathSafe(target) === sourceReal) managedSymlink = true;
  } catch { /* missing */ }
  if (lexists(target) && !isOwnedCopy(target) && !managedSymlink && !args.force) {
    throw new Error(`target exists and is not a managed Katachi copy: ${target} (use --force to back it up and replace)`);
  }
  if (args.dryRun) { log.push({ action: 'would-copy', target, source: sourceReal }); return; }
  if (lexists(target) && args.force && !isOwnedCopy(target) && !managedSymlink) {
    const bak = backupPath(target);
    fs.renameSync(target, bak);
    log.push({ action: 'backup', target, backup: bak });
  }
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const staging = stagingPath(target, 'copy');
  try {
    fs.mkdirSync(staging, { recursive: true });
    copyTree(sourceReal, staging);
    fs.writeFileSync(path.join(staging, OWNED_MARKER), JSON.stringify({ managedBy: 'katachi-install', mode: 'copy' }, null, 2) + '\n');
    replaceTarget(target, staging);
  } catch (error) {
    try { fs.rmSync(staging, { recursive: true, force: true }); } catch { /* ignore */ }
    throw error;
  }
  log.push({ action: 'copy', target, source: sourceReal });
}

function installCompat(compat, canonical, args, log) {
  const canonicalReal = args.dryRun
    ? path.resolve(canonical)
    : args.mode === 'symlink' ? realpathSafe(canonical) : canonical;
  if (!canonicalReal) throw new Error(`canonical install target missing after install: ${canonical}`);
  // On POSIX use a relative link to the canonical path so project trees stay relocatable; absolute on Windows.
  const linkTarget = process.platform === 'win32'
    ? path.resolve(canonical)
    : path.relative(path.dirname(compat.target), path.resolve(canonical));
  try {
    if (fs.lstatSync(compat.target).isSymbolicLink()) {
      const current = fs.readlinkSync(compat.target);
      const resolved = path.resolve(path.dirname(compat.target), current);
      if (resolved === path.resolve(canonical)) {
        log.push({ action: 'unchanged', target: compat.target, mode: 'symlink', agent: compat.agent });
        return;
      }
    }
  } catch { /* missing */ }
  if (lexists(compat.target)) {
    if (!args.force) throw new Error(`compatibility target exists and is not a symlink to canonical install: ${compat.target} (use --force to back it up and replace)`);
    const bak = backupPath(compat.target);
    if (!args.dryRun) fs.renameSync(compat.target, bak);
    log.push({ action: 'backup', target: compat.target, backup: bak });
  }
  if (args.dryRun) { log.push({ action: 'would-link', target: compat.target, linkTarget, agent: compat.agent }); return; }
  fs.mkdirSync(path.dirname(compat.target), { recursive: true });
  const staging = stagingPath(compat.target, 'link');
  fs.symlinkSync(linkTarget, staging, process.platform === 'win32' ? 'junction' : 'dir');
  replaceTarget(compat.target, staging);
  log.push({ action: 'link', target: compat.target, linkTarget, agent: compat.agent });
}

function uninstallTarget(target, args, expectedCanonical, log) {
  if (!lexists(target)) { log.push({ action: 'missing', target }); return; }
  let st;
  try { st = fs.lstatSync(target); } catch { log.push({ action: 'missing', target }); return; }
  if (st.isSymbolicLink()) {
    const raw = fs.readlinkSync(target);
    const resolved = path.resolve(path.dirname(target), raw);
    const canonicalReal = expectedCanonical ? realpathSafe(expectedCanonical) : null;
    const sourceReal = realpathSafe(SOURCE_ROOT);
    const pointsToCanonical = expectedCanonical && (resolved === path.resolve(expectedCanonical) || (canonicalReal !== null && realpathSafe(target) === canonicalReal));
    const pointsToSource = realpathSafe(target) === sourceReal;
    if (!(pointsToCanonical || pointsToSource || args.force)) {
      throw new Error(`refusing to remove unmanaged symlink: ${target} -> ${raw}`);
    }
    if (!args.dryRun) fs.unlinkSync(target);
    log.push({ action: args.dryRun ? 'would-remove-symlink' : 'removed-symlink', target });
    return;
  }
  if (isOwnedCopy(target) || args.force) {
    if (!args.dryRun) fs.rmSync(target, { recursive: true, force: true });
    log.push({ action: args.dryRun ? 'would-remove-copy' : 'removed-copy', target });
    return;
  }
  throw new Error(`refusing to remove unmanaged directory: ${target} (use --force to delete)`);
}

function verifyInstall(target, log, args) {
  const problems = [];
  const skillFile = path.join(target, 'SKILL.md');
  if (!fs.existsSync(skillFile)) problems.push(`missing SKILL.md at ${target}`);
  else {
    const text = fs.readFileSync(skillFile, 'utf8');
    const fm = parseFrontmatter(text);
    if (!fm.present || fm.data.name !== SKILL_NAME) problems.push('SKILL.md name is not katachi');
  }
  for (const rel of ['references/craft.md', 'references/accessibility.md', 'scripts/audit-ui.mjs', 'scripts/validate-skill.mjs']) {
    if (!fs.existsSync(path.join(target, rel))) problems.push(`missing ${rel}`);
  }
  const validator = path.join(target, 'scripts', 'validate-skill.mjs');
  if (fs.existsSync(validator) && (!args.dryRun || args.check)) {
    const run = spawnSync(process.execPath, [validator, '--root', target, '--json'], { encoding: 'utf8', timeout: 30000 });
    if (run.status !== 0) problems.push(`validate-skill failed on installed skill: ${(run.stderr || run.stdout || '').trim().slice(0, 400)}`);
  }
  log.push({ action: problems.length ? 'verify-failed' : 'verified', target, problems });
  return problems.length === 0;
}

function printHelp() {
  console.log(`Katachi installer ${readVersion()}

Usage:
  node scripts/install.mjs [options]        (or ./install.sh ...)

Options:
  --agent <list>      Agents to configure: auto (default), all, agents, opencode, codex,
                      claude, cursor, gemini, copilot (comma separated or repeated).
  --all               Shorthand for --agent all (canonical + all compatibility symlinks).
  --scope <scope>     user (default: ~/.agents/skills) or project (cwd/.agents/skills).
  --project-dir <dir> Project root for --scope project (default: cwd).
  --dest <path>       Install the skill directory at an exact path (no agent mapping).
  --copy              Copy the skill into the target (self-contained).
  --symlink           Link to this checkout (default; auto-updates with repo).
  --mode <mode>       symlink or copy.
  --force             Back up and replace unrelated existing targets; allow unmanaged removal.
  --dry-run           Show actions without writing.
  --check, --verify   Validate installed skill targets (does not install).
  --uninstall         Remove managed installs/symlinks only.
  --json              Machine-readable output.
  --no-verify         Skip post-install validation.
  --quiet             Less output.
  --version           Print version.
  --help              Show this help.

Canonical cross-agent path: ~/.agents/skills/katachi (OpenCode, Codex, Cursor, Copilot,
Gemini and Agent Skills-compatible tools). Claude Code uses ~/.claude/skills/katachi
symlinked to the canonical install by this installer.

Remote one-liner once this repo is hosted:
  curl -fsSL <raw-url>/install.sh | KATACHI_GIT_URL=<repo-url> sh -s -- --all`);
}

function readVersion() {
  try { return JSON.parse(fs.readFileSync(path.join(SOURCE_ROOT, 'package.json'), 'utf8')).version || '0.0.0'; }
  catch { return '0.0.0'; }
}

function rollback(log) {
  for (const entry of [...log].reverse()) {
    if (entry.action === 'backup' && entry.backup && lexists(entry.backup)) {
      try {
        if (lexists(entry.target)) fs.rmSync(entry.target, { recursive: true, force: true });
        fs.renameSync(entry.backup, entry.target);
      } catch { /* best effort */ }
    } else if (['symlink', 'copy', 'link'].includes(entry.action)) {
      try { fs.rmSync(entry.target, { recursive: true, force: true }); } catch { /* best effort */ }
    }
  }
}

function main(argv = process.argv.slice(2)) {
  let args;
  try { args = parseArgs(argv); }
  catch (error) {
    console.error(`katachi install: ${error.message}`);
    console.error('Run with --help for usage.');
    process.exitCode = 2;
    return;
  }
  if (args.help) { printHelp(); return; }
  if (args.version) { console.log(readVersion()); return; }
  const log = [];
  try {
    const plan = targetPlan(args);
    if (args.check) {
      let ok = verifyInstall(plan.canonical, log, args);
      for (const compat of plan.compat) {
        if (!lexists(compat.target)) { log.push({ action: 'missing', target: compat.target, agent: compat.agent }); ok = false; continue; }
        let st;
        try { st = fs.lstatSync(compat.target); } catch { log.push({ action: 'missing', target: compat.target, agent: compat.agent }); ok = false; continue; }
        if (!st.isSymbolicLink()) { log.push({ action: 'invalid-link', target: compat.target, expected: plan.canonical }); ok = false; continue; }
        const raw = fs.readlinkSync(compat.target);
        const resolved = path.resolve(path.dirname(compat.target), raw);
        if (resolved !== path.resolve(plan.canonical)) {
          const targetReal = realpathSafe(compat.target);
          const expectedReal = realpathSafe(plan.canonical);
          if (!(targetReal && expectedReal && targetReal === expectedReal)) {
            log.push({ action: 'invalid-link', target: compat.target, expected: plan.canonical });
            ok = false;
            continue;
          }
        }
        log.push({ action: 'linked', target: compat.target, agent: compat.agent });
      }
      if (args.json) console.log(JSON.stringify({ ok, version: readVersion(), canonical: plan.canonical, compat: plan.compat.map((c) => c.target), actions: log }, null, 2));
      else if (!args.quiet) {
        for (const entry of log) {
          const detail = entry.message || (entry.problems?.length ? entry.problems.join('; ') : entry.agent || '');
          console.log(`${entry.action.padEnd(14)} ${entry.target}${detail ? ` — ${detail}` : ''}`);
        }
        console.log(`${ok ? 'PASS' : 'FAIL'} katachi install check: ${plan.canonical}`);
      }
      process.exitCode = ok ? 0 : 1;
      return;
    }
    if (args.uninstall) {
      uninstallTarget(plan.canonical, args, null, log);
      const compatTargets = plan.scope === 'custom' ? [] : allCompatTargets(plan.scope, plan.projectDir);
      for (const compat of compatTargets) {
        if (!lexists(compat.target)) continue;
        try { uninstallTarget(compat.target, args, plan.canonical, log); }
        catch (error) { log.push({ action: 'skipped-unmanaged', target: compat.target, message: error.message }); }
      }
    } else {
      const sourceReal = realpathSafe(SOURCE_ROOT);
      if (!sourceReal || !fs.existsSync(path.join(sourceReal, 'SKILL.md'))) throw new Error(`source skill not found at ${SOURCE_ROOT}`);
      if (isInsideOrSame(sourceReal, plan.canonical)) {
        throw new Error(`refusing to install into the source skill tree: ${plan.canonical} (run from a checkout or remote install, or choose a target outside the checkout)`);
      }
      if (args.verify && !args.dryRun && !verifyInstall(sourceReal, [], args)) throw new Error('source skill validation failed');
      installOne(plan.canonical, args, sourceReal, log);
      for (const compat of plan.compat) installCompat(compat, plan.canonical, args, log);
      if (args.verify && !args.dryRun) {
        const rootOk = verifyInstall(plan.canonical, log, args);
        if (!rootOk) {
          rollback(log);
          throw new Error('post-install validation failed; installation rolled back');
        }
      }
    }
    if (args.json) console.log(JSON.stringify({ ok: true, version: readVersion(), dryRun: args.dryRun, canonical: plan.canonical, compat: plan.compat.map((c) => c.target), actions: log }, null, 2));
    else if (!args.quiet) {
      for (const entry of log) {
        const extra = entry.backup ? ` (backup: ${entry.backup})` : entry.linkTarget ? ` -> ${entry.linkTarget}` : entry.problems?.length ? ` — ${entry.problems.join('; ')}` : '';
        console.log(`${entry.action.padEnd(14)} ${entry.target}${extra}`);
      }
      if (args.dryRun) console.log('Dry run: no files were changed.');
      else if (args.uninstall) console.log('Katachi install removed.');
      else console.log(`Katachi ${readVersion()} installed at ${plan.canonical}${plan.compat.length ? ` (+ ${plan.compat.length} compatibility link${plan.compat.length === 1 ? '' : 's'})` : ''}.`);
    }
  } catch (error) {
    if (args.json) console.log(JSON.stringify({ ok: false, error: error.message, actions: log }, null, 2));
    else console.error(`katachi install: ${error.message}`);
    process.exitCode = 1;
  }
}

const isMain = (() => {
  if (!process.argv[1]) return false;
  try { return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); }
  catch { return path.resolve(process.argv[1]) === fileURLToPath(import.meta.url); }
})();
if (isMain) main();
