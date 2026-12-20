#!/usr/bin/env node
/**
 * Package the Katachi skill payload into a deterministic .tgz + .sha256.
 * Uses tar (bsdtar/GNU tar available on Linux, macOS and modern Windows).
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const INCLUDE = ['SKILL.md', 'README.md', 'GUIDE.md', 'CHANGELOG.md', 'NOTICE.md', 'install.sh', 'install.ps1', 'package.json', 'references', 'assets', 'scripts', 'tests', 'evals', 'docs'];
const SKIP_NAMES = new Set(['.git', 'node_modules', 'results', 'workspaces', 'dist', 'coverage', 'contributions']);

function parseArgs(argv) {
  const out = { out: path.join(ROOT, 'dist'), json: false, dryRun: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--out') {
      if (i + 1 >= argv.length || argv[i + 1].startsWith('--')) throw new Error('missing value for --out');
      out.out = argv[++i];
    } else if (a.startsWith('--out=')) out.out = a.slice(6);
    else if (a === '--json') out.json = true;
    else if (a === '--dry-run') out.dryRun = true;
    else if (a === '--help' || a === '-h') out.help = true;
    else throw new Error(`unknown option: ${a}`);
  }
  return out;
}

function copyPayload(src, dest, rel = '') {
  let entries = [];
  try { entries = fs.readdirSync(src, { withFileTypes: true }); } catch { return; }
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    if (SKIP_NAMES.has(entry.name) || entry.name === '.DS_Store' || entry.name === '.katachi-install.json') continue;
    const relPath = rel ? `${rel}/${entry.name}` : entry.name;
    if (relPath === 'evals/results' || relPath === 'evals/workspaces' || relPath === 'contributions' || relPath.startsWith('docs/contributions')) continue;
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyPayload(s, d, relPath);
    else if (entry.isFile()) {
      fs.mkdirSync(path.dirname(d), { recursive: true });
      fs.copyFileSync(s, d);
      const exec = Boolean(fs.statSync(s).mode & 0o111);
      fs.chmodSync(d, exec ? 0o755 : 0o644);
    }
  }
}

async function main(argv = process.argv.slice(2)) {
  let args;
  try { args = parseArgs(argv); }
  catch (error) { console.error(`package-skill: ${error.message}`); process.exitCode = 2; return; }
  if (args.help) { console.log('Usage: node scripts/package-skill.mjs [--out <dir>] [--json] [--dry-run]\nCreates katachi-<version>.tgz and .sha256 for the skill payload (excludes .git, node_modules, evals/results/workspaces, contributions, dist). Requires tar.'); return; }
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const version = pkg.version;
  const outDir = path.resolve(args.out);
  const archive = path.join(outDir, `katachi-${version}.tgz`);
  const checksumFile = `${archive}.sha256`;
  const missing = INCLUDE.filter((rel) => !fs.existsSync(path.join(ROOT, rel)));
  if (missing.length) { console.error(`package-skill: missing payload paths: ${missing.join(', ')}`); process.exitCode = 1; return; }
  const plan = { version, archive, checksumFile, include: INCLUDE, dryRun: args.dryRun };
  if (args.dryRun) { console.log(args.json ? JSON.stringify(plan, null, 2) : `Would create ${archive} (payload: ${INCLUDE.join(', ')})`); return; }
  if (spawnSync('tar', ['--version'], { encoding: 'utf8' }).status !== 0) { console.error('package-skill: tar is required'); process.exitCode = 2; return; }
  const staging = fs.mkdtempSync(path.join(os.tmpdir(), 'katachi-pack-'));
  try {
    for (const rel of INCLUDE) {
      const src = path.join(ROOT, rel);
      const dest = path.join(staging, rel);
      if (fs.statSync(src).isDirectory()) copyPayload(src, dest, rel);
      else {
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.copyFileSync(src, dest);
        fs.chmodSync(dest, (fs.statSync(src).mode & 0o111) ? 0o755 : 0o644);
      }
    }
    fs.mkdirSync(outDir, { recursive: true });
    const tar = spawnSync('tar', ['-czf', archive, '-C', staging, '.'], { encoding: 'utf8' });
    if (tar.status !== 0) throw new Error(`tar failed: ${tar.stderr || tar.stdout}`);
    const hash = crypto.createHash('sha256').update(fs.readFileSync(archive)).digest('hex');
    fs.writeFileSync(checksumFile, `${hash}  ${path.basename(archive)}\n`);
    const result = { ...plan, sha256: hash, bytes: fs.statSync(archive).size };
    console.log(args.json ? JSON.stringify(result, null, 2) : `Created ${archive} (${result.bytes} bytes)\nSHA-256 ${hash}\nWrote ${checksumFile}`);
  } finally {
    fs.rmSync(staging, { recursive: true, force: true });
  }
}

const isMain = (() => {
  if (!process.argv[1]) return false;
  try { return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); }
  catch { return path.resolve(process.argv[1]) === fileURLToPath(import.meta.url); }
})();
if (isMain) main().catch((error) => { console.error(`package-skill: ${error.message}`); process.exitCode = 1; });
