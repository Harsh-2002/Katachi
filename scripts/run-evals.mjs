#!/usr/bin/env node
/**
 * Capability eval harness for Katachi.
 * Runs eval cases with_skill vs baseline in isolated temporary workspaces/HOMEs using OpenCode,
 * stores raw transcripts + manifests under ignored evals/results/capability/, and optionally
 * grades each criterion with an independent classifier prompt (defaults to the same provider/model
 * unless --grader-model is given).
 *
 * This harness is intentionally conservative: it never touches production services or live repos;
 * external app cases require an explicit disposable --workspace mapping.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseFrontmatter } from './validate-skill.mjs';

const SKILL_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CASES_DIR = path.join(SKILL_ROOT, 'evals', 'cases');
const DEFAULT_OUT = path.join(SKILL_ROOT, 'evals', 'results', 'capability');
const DEFAULT_SOURCE_CONFIG = path.join(os.homedir(), '.config', 'opencode', 'opencode.json');
const COPY_SKIP = new Set(['.git', 'node_modules', 'dist', 'build', 'target', '.svelte-kit', 'coverage', 'test-results', 'evals/results', 'evals/workspaces', '.katachi-install.json']);
const PROVISIONAL = new Set(['lab-ask-status']);
const EMPTY_CASES = new Set(['new-svelte-pwa-status', 'quick-reading-list']);

function parseArgs(argv) {
  const out = {
    cases: [], configs: ['with_skill', 'baseline'], trials: 3, out: DEFAULT_OUT, workspace: {},
    sourceConfig: process.env.KATACHI_OPENCODE_CONFIG || DEFAULT_SOURCE_CONFIG,
    opencode: process.env.OPENCODE_BIN || 'opencode', model: null, graderModel: null,
    agent: 'build', timeoutMs: 1200000, concurrency: 1, dryRun: false, json: false,
    keepWorkspaces: false, noGrade: false, regrade: null, help: false
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const need = () => {
      if (i + 1 >= argv.length || argv[i + 1].startsWith('--')) throw new Error(`missing value for ${a}`);
      return argv[++i];
    };
    const split = (v) => v.split(',').map((s) => s.trim()).filter(Boolean);
    if (a === '--case') out.cases.push(...split(need()));
    else if (a.startsWith('--case=')) out.cases.push(...split(a.slice(7)));
    else if (a === '--all') out.cases.push('all');
    else if (a === '--configs') out.configs = split(need());
    else if (a.startsWith('--configs=')) out.configs = split(a.slice(10));
    else if (a === '--trials') out.trials = Number(need());
    else if (a.startsWith('--trials=')) out.trials = Number(a.slice(9));
    else if (a === '--workspace') { const v = need(); const idx = v.indexOf('='); if (idx < 1) throw new Error('--workspace expects case=/dir'); out.workspace[v.slice(0, idx)] = v.slice(idx + 1); }
    else if (a.startsWith('--workspace=')) { const v = a.slice(12); const idx = v.indexOf('='); if (idx < 1) throw new Error('--workspace expects case=/dir'); out.workspace[v.slice(0, idx)] = v.slice(idx + 1); }
    else if (a === '--out') out.out = need();
    else if (a.startsWith('--out=')) out.out = a.slice(6);
    else if (a === '--config') out.sourceConfig = need();
    else if (a.startsWith('--config=')) out.sourceConfig = a.slice(9);
    else if (a === '--opencode') out.opencode = need();
    else if (a === '--model') out.model = need();
    else if (a.startsWith('--model=')) out.model = a.slice(8);
    else if (a === '--grader-model') out.graderModel = need();
    else if (a.startsWith('--grader-model=')) out.graderModel = a.slice(15);
    else if (a === '--agent') out.agent = need();
    else if (a === '--timeout') out.timeoutMs = Number(need());
    else if (a === '--concurrency') out.concurrency = Number(need());
    else if (a === '--keep-workspaces') out.keepWorkspaces = true;
    else if (a === '--no-grade') out.noGrade = true;
    else if (a === '--regrade') out.regrade = need();
    else if (a.startsWith('--regrade=')) out.regrade = a.slice(10);
    else if (a === '--dry-run') out.dryRun = true;
    else if (a === '--json') out.json = true;
    else if (a === '--help' || a === '-h') out.help = true;
    else throw new Error(`unknown option: ${a}`);
  }
  if (!Number.isInteger(out.trials) || out.trials < 1 || out.trials > 10) throw new Error('--trials must be an integer 1..10');
  if (!Number.isInteger(out.concurrency) || out.concurrency < 1 || out.concurrency > 8) throw new Error('--concurrency must be an integer 1..8');
  if (!Number.isFinite(out.timeoutMs) || out.timeoutMs < 1000) throw new Error('--timeout must be >= 1000 ms');
  for (const c of out.configs) if (!['with_skill', 'baseline'].includes(c)) throw new Error(`unsupported config: ${c}`);
  return out;
}

function readCase(name) {
  const dir = path.join(CASES_DIR, name);
  const promptPath = path.join(dir, 'prompt.md');
  if (!fs.existsSync(promptPath)) throw new Error(`unknown eval case: ${name}`);
  const prompt = fs.readFileSync(promptPath, 'utf8');
  const fm = parseFrontmatter(prompt);
  if (!fm.present || !fm.body.trim()) throw new Error(`case ${name} prompt missing body`);
  const graderDir = path.join(dir, 'graders');
  const graders = fs.readdirSync(graderDir).filter((f) => f.endsWith('.md')).sort().map((file) => {
    const g = parseFrontmatter(fs.readFileSync(path.join(graderDir, file), 'utf8'));
    return { file, criterion: g.body.trim() };
  });
  const timeoutSeconds = Number(fm.data.timeout_seconds);
  const maxTurns = Number(fm.data.max_turns);
  return {
    name, dir, prompt: fm.body.trim(), graders,
    timeoutSeconds: Number.isFinite(timeoutSeconds) && timeoutSeconds > 0 ? timeoutSeconds : null,
    maxTurns: Number.isFinite(maxTurns) && maxTurns > 0 ? maxTurns : null
  };
}

function resolveCases(args) {
  const available = fs.readdirSync(CASES_DIR, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort();
  let names = args.cases.length ? args.cases : [];
  if (!names.length) throw new Error('choose at least one --case <name> or --all');
  if (names.includes('all')) names = available;
  names = [...new Set(names)];
  for (const n of names) if (!available.includes(n)) throw new Error(`unknown eval case: ${n}`);
  const selected = [];
  for (const n of names) {
    if (PROVISIONAL.has(n)) continue; // blocked until owner auth/read API; scored in docs
    const c = readCase(n);
    let source = null;
    const fixture = path.join(c.dir, 'fixture');
    if (fs.existsSync(fixture) && fs.statSync(fixture).isDirectory()) source = { type: 'fixture', dir: fixture };
    else if (EMPTY_CASES.has(n)) source = { type: 'empty', dir: null };
    else if (args.workspace[n]) {
      const dir = path.resolve(args.workspace[n]);
      if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) throw new Error(`workspace for ${n} not found: ${dir}`);
      source = { type: 'external', dir };
    } else throw new Error(`case ${n} requires --workspace ${n}=<disposable copy/path>`);
    selected.push({ ...c, source });
  }
  return selected;
}

function makeConfig(sourceConfig, model, tempHome, { includeSkill = false, classifier = false, includeOtherSkills = false } = {}) {
  const raw = JSON.parse(fs.readFileSync(sourceConfig, 'utf8'));
  const keep = {};
  for (const key of ['$schema', 'providers', 'model']) if (key in raw) keep[key] = raw[key];
  if (model) keep.model = model;
  if (!keep.providers && !keep.model) throw new Error('OpenCode config missing providers/model');
  if (classifier) keep.agents = { classifier: { description: 'Independent eval grader.', mode: 'primary', permissions: [{ action: '*', resource: '*', effect: 'deny' }] } };
  const dir = path.join(tempHome, '.config', 'opencode');
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, 'opencode.json');
  fs.writeFileSync(file, JSON.stringify(keep, null, 2), { mode: 0o600 });
  fs.chmodSync(file, 0o600);
  // Claude Agent provider reads the owner CLI login; link only the credential file into the temp HOME.
  const claudeCred = path.join(os.homedir(), '.claude', '.credentials.json');
  if (fs.existsSync(claudeCred)) {
    fs.mkdirSync(path.join(tempHome, '.claude'), { recursive: true });
    try { fs.symlinkSync(claudeCred, path.join(tempHome, '.claude', '.credentials.json')); } catch { /* optional provider */ }
  }
  const skillsDir = path.join(tempHome, '.agents', 'skills');
  if (includeSkill) {
    fs.mkdirSync(skillsDir, { recursive: true });
    fs.symlinkSync(SKILL_ROOT, path.join(skillsDir, 'katachi'), process.platform === 'win32' ? 'junction' : 'dir');
  } else if (includeOtherSkills && !classifier) {
    fs.mkdirSync(skillsDir, { recursive: true });
    const globalSkills = path.join(os.homedir(), '.agents', 'skills');
    if (fs.existsSync(globalSkills)) {
      for (const entry of fs.readdirSync(globalSkills)) {
        if (entry === 'katachi') continue;
        try { fs.symlinkSync(path.join(globalSkills, entry), path.join(skillsDir, entry), 'dir'); } catch { /* skip */ }
      }
    }
  }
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
      const mode = fs.statSync(s).mode & 0o777;
      fs.chmodSync(d, (mode & 0o111) ? 0o755 : 0o644);
    }
  }
}

function hashTree(root, rel = '', out = new Map()) {
  const dir = path.join(root, rel);
  for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const relPath = rel ? `${rel}/${entry.name}` : entry.name;
    if (COPY_SKIP.has(relPath) || COPY_SKIP.has(entry.name)) continue;
    const p = path.join(root, relPath);
    if (entry.isDirectory()) hashTree(root, relPath, out);
    else if (entry.isFile()) {
      const size = fs.statSync(p).size;
      if (size > 2 * 1024 * 1024) { out.set(relPath, `large:${size}`); continue; }
      out.set(relPath, crypto.createHash('sha1').update(fs.readFileSync(p)).digest('hex'));
    }
  }
  return out;
}

function changedFiles(before, after) {
  const out = [];
  for (const [rel, hash] of after) if (before.get(rel) !== hash) out.push(rel);
  for (const rel of before.keys()) if (!after.has(rel)) out.push(rel);
  return out.sort();
}

function parseNdjson(raw) {
  const texts = [];
  const trace = [];
  const seen = new Set();
  let sid = null;
  let tokens = null;
  for (const line of String(raw || '').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    let d;
    try { d = JSON.parse(trimmed); } catch { continue; }
    sid = d.sessionID || sid;
    const part = d.part || {};
    if (d.type === 'text' && typeof part.text === 'string' && part.text.trim()) texts.push(part.text.trim());
    if (d.type === 'tool_use') trace.push(`tool ${part.tool}: ${JSON.stringify((part.state || {}).input || {}).slice(0, 260)}`);
    if (part.tokens && typeof part.tokens === 'object') tokens = part.tokens;
  }
  return { sid, finalText: texts.join('\n').trim(), trace: trace.slice(-80), tokens };
}

function spawnCollect(command, args, options, timeoutMs, maxBytes = 32 * 1024 * 1024) {
  return new Promise((resolve) => {
    const child = spawn(command, args, { ...options, stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    let capped = false;
    const timer = setTimeout(() => { try { child.kill('SIGKILL'); } catch { /* ignore */ } }, timeoutMs);
    child.stdout.on('data', (chunk) => { if (stdout.length < maxBytes) stdout += chunk.toString('utf8'); else capped = true; });
    child.stderr.on('data', (chunk) => { if (stderr.length < 2 * 1024 * 1024) stderr += chunk.toString('utf8'); });
    child.on('error', (error) => { clearTimeout(timer); resolve({ stdout, stderr: `${stderr}${error.message}`, status: 127, capped }); });
    child.on('close', (status) => { clearTimeout(timer); resolve({ stdout, stderr, status, capped }); });
  });
}

function baseEnv(tempHome) {
  const originalDataHome = process.env.XDG_DATA_HOME || path.join(os.homedir(), '.local', 'share');
  return {
    ...process.env,
    HOME: tempHome,
    XDG_CONFIG_HOME: path.join(tempHome, '.config'),
    XDG_CACHE_HOME: path.join(tempHome, '.cache'),
    XDG_STATE_HOME: path.join(tempHome, '.local', 'state'),
    XDG_DATA_HOME: originalDataHome
  };
}

function deleteSession(opencode, sid) {
  if (!sid) return;
  try { spawnSync(opencode, ['session', 'delete', sid], { encoding: 'utf8', timeout: 20000 }); } catch { /* best-effort */ }
}

async function runImplementer({ args, caseDef, config, trial, runDir, tempRoot }) {
  const runHome = path.join(tempRoot, `${caseDef.name}-${config}-t${trial}-home`);
  const workspace = path.join(tempRoot, `${caseDef.name}-${config}-t${trial}-work`);
  fs.mkdirSync(runHome, { recursive: true });
  fs.mkdirSync(workspace, { recursive: true });
  if (caseDef.source.type === 'fixture' || caseDef.source.type === 'external') copyTree(caseDef.source.dir, workspace);
  makeConfig(args.sourceConfig, args.model, runHome, { includeSkill: config === 'with_skill', includeOtherSkills: false });
  const before = hashTree(workspace);
  const prompt = caseDef.prompt + '\n\nWork only inside the current workspace; do not inspect files in other repositories or parent/global directories. If a skill is available to you, you may read that skill\'s own files; otherwise rely on workspace evidence. Do not access production services or external secrets.';
  const cliArgs = ['run', '--agent', args.agent, '--format', 'json', '--auto', '--archived', '--standalone', '--title', 'katachi-eval'];
  if (args.model) cliArgs.push('--model', args.model);
  cliArgs.push(prompt);
  const started = Date.now();
  const timeoutMs = caseDef.timeoutSeconds ? Math.min(args.timeoutMs, caseDef.timeoutSeconds * 1000) : args.timeoutMs;
  const proc = await spawnCollect(args.opencode, cliArgs, { cwd: workspace, env: baseEnv(runHome) }, timeoutMs);
  const parsed = parseNdjson(proc.stdout);
  deleteSession(args.opencode, parsed.sid);
  const after = hashTree(workspace);
  const changed = changedFiles(before, after);
  fs.mkdirSync(runDir, { recursive: true });
  fs.writeFileSync(path.join(runDir, 'transcript.ndjson'), proc.stdout);
  fs.writeFileSync(path.join(runDir, 'stderr.txt'), proc.stderr);
  fs.writeFileSync(path.join(runDir, 'final.md'), parsed.finalText || '');
  if (changed.length) {
    const changedDir = path.join(runDir, 'changed-files');
    let saved = 0;
    for (const rel of changed) {
      const src = path.join(workspace, rel);
      if (!fs.existsSync(src) || !fs.statSync(src).isFile()) continue;
      if (fs.statSync(src).size > 1024 * 1024 || saved >= 100) continue;
      const dest = path.join(changedDir, rel);
      if (!dest.startsWith(changedDir + path.sep)) continue;
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.copyFileSync(src, dest);
      saved++;
    }
  }
  const result = {
    case: caseDef.name, config, trial, model: args.model || '(config default)', agent: args.agent,
    workspaceSource: caseDef.source.type, startedAt: new Date(started).toISOString(), durationMs: Date.now() - started,
    timeoutMs, exitStatus: proc.status, capped: proc.capped, sessionId: parsed.sid, tokens: parsed.tokens,
    finalText: parsed.finalText, trace: parsed.trace, changedFiles: changed,
    stderr: proc.stderr.slice(0, 2000), error: null
  };
  if (proc.status !== 0) result.error = `implementer exited ${proc.status}`;
  return result;
}

function collectChangedText(runDir, maxChars = 24000) {
  const dir = path.join(runDir, 'changed-files');
  if (!fs.existsSync(dir)) return '';
  const files = [];
  const walk = (current, rel = '') => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const relPath = rel ? `${rel}/${entry.name}` : entry.name;
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) walk(full, relPath);
      else if (entry.isFile()) files.push({ relPath, full, size: fs.statSync(full).size });
    }
  };
  walk(dir);
  const preferred = ['.html', '.css', '.js', '.mjs', '.json', '.webmanifest', '.md', '.txt', '.svg', '.ts', '.tsx', '.svelte', '.vue'];
  files.sort((a, b) => {
    const rank = (f) => {
      const idx = preferred.findIndex((ext) => f.relPath.toLowerCase().endsWith(ext));
      return idx < 0 ? 99 : idx;
    };
    return rank(a) - rank(b) || a.relPath.localeCompare(b.relPath);
  });
  let out = '';
  for (const f of files) {
    if (f.size > 200 * 1024) { out += `\n--- ${f.relPath} (binary/large, ${f.size} bytes) ---\n`; continue; }
    let text;
    try { text = fs.readFileSync(f.full, 'utf8'); } catch { continue; }
    if (text.includes('\u0000')) { out += `\n--- ${f.relPath} (binary, ${f.size} bytes) ---\n`; continue; }
    const block = `\n--- ${f.relPath} ---\n${text}`;
    if (out.length + block.length > maxChars) {
      const remain = maxChars - out.length;
      if (remain > 200) out += block.slice(0, remain) + '\n...[truncated]';
      break;
    }
    out += block;
  }
  return out.trim();
}

function parseGradeJson(text) {
  const raw = String(text || '').trim();
  const candidates = [raw];
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(raw);
  if (fenced) candidates.push(fenced[1].trim());
  const start = raw.indexOf('{'); const end = raw.lastIndexOf('}');
  if (start >= 0 && end > start) candidates.push(raw.slice(start, end + 1));
  for (const c of candidates) {
    try {
      const d = JSON.parse(c);
      if (typeof d.passed === 'boolean') return { passed: d.passed, evidence: String(d.evidence ?? '').slice(0, 500) };
    } catch { /* try next */ }
  }
  return { passed: null, evidence: raw.slice(0, 500) };
}

async function gradeRun({ args, caseDef, runResult, runDir, tempRoot }) {
  if (args.noGrade) return [];
  const grades = [];
  for (const grader of caseDef.graders) {
    const gradeHome = path.join(tempRoot, `grade-${caseDef.name}-${runResult.config}-t${runResult.trial}-${grader.file.replace(/\W+/g, '_')}`);
    fs.mkdirSync(gradeHome, { recursive: true });
    makeConfig(args.sourceConfig, args.graderModel || args.model, gradeHome, { classifier: true });
    const neutralWork = path.join(gradeHome, 'work');
    fs.mkdirSync(neutralWork, { recursive: true });
    const traceText = runResult.trace.slice(-40).join('\n').slice(-12000);
    const changedText = collectChangedText(runDir);
    const gradePrompt = `You are an independent evaluator. Do not use tools or edit files.\n\nCriterion (pass/fail):\n${grader.criterion}\n\nCase task:\n${caseDef.prompt}\n\nAgent final answer (may be long; read all of it):\n${(runResult.finalText || '').slice(0, 30000)}\n\nChanged/created workspace files (from post-run snapshot; may be truncated):\n${changedText || '(no workspace file changes)'}\n\nTool trace (truncated tail):\n${traceText}\n\nReturn strict JSON only: {"passed": true|false, "evidence": "brief concrete quote/reason"}. Judge only from the evidence shown against the criterion. Do not fail a criterion for omitting unrelated topics or for being concise; check the specific requirements in the criterion. If required evidence is absent or unverified, return false.`;
    const cliArgs = ['run', '--agent', 'classifier', '--format', 'json', '--auto', '--archived', '--standalone', '--title', 'katachi-grader'];
    if (args.graderModel || args.model) cliArgs.push('--model', args.graderModel || args.model);
    cliArgs.push(gradePrompt);
    const started = Date.now();
    const proc = await spawnCollect(args.opencode, cliArgs, { cwd: neutralWork, env: baseEnv(gradeHome) }, Math.min(args.timeoutMs, 180000));
    const parsed = parseNdjson(proc.stdout);
    deleteSession(args.opencode, parsed.sid);
    const grade = parseGradeJson(parsed.finalText);
    const evidence = grade.evidence || (proc.status !== 0 ? `grader process exited ${proc.status}${proc.stderr ? `: ${proc.stderr.slice(0, 240)}` : ''}` : 'grader returned no JSON verdict');
    grades.push({ file: grader.file, criterion: grader.criterion, passed: grade.passed, evidence, durationMs: Date.now() - started, sessionId: parsed.sid, exitStatus: proc.status });
  }
  fs.writeFileSync(path.join(runDir, 'grades.json'), JSON.stringify(grades, null, 2));
  return grades;
}

function summarize(runs) {
  const groups = new Map();
  for (const run of runs) {
    const key = JSON.stringify([run.model || '', run.case, run.config]);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(run);
  }
  const rows = [];
  for (const [key, group] of groups) {
    const [model, caseName, config] = JSON.parse(key);
    const graded = group.flatMap((r) => (r.grades || []).filter((g) => typeof g.passed === 'boolean'));
    const passRate = graded.length ? graded.filter((g) => g.passed).length / graded.length : null;
    rows.push({ model, case: caseName, config, trials: group.length, graderPasses: graded.filter((g) => g.passed).length, graderTotal: graded.length, passRate });
  }
  return rows;
}

function collectManifests(dir, out = []) {
  let entries = [];
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) collectManifests(p, out);
    else if (e.isFile() && e.name === 'manifest.json') out.push(p);
  }
  return out;
}

async function regradeExisting(args) {
  const target = path.resolve(args.regrade);
  if (!fs.existsSync(target) || !fs.statSync(target).isDirectory()) throw new Error(`--regrade directory not found: ${target}`);
  const manifests = collectManifests(target);
  if (!manifests.length) throw new Error(`no manifest.json files found under ${target}`);
  if (!fs.existsSync(args.sourceConfig)) throw new Error(`OpenCode config not found: ${args.sourceConfig}`);
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'katachi-regrade-'));
  const runs = [];
  try {
    for (const manifestPath of manifests) {
      const m = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      const caseDef = readCase(m.case);
      const runDir = path.dirname(manifestPath);
      const finalText = fs.existsSync(path.join(runDir, 'final.md')) ? fs.readFileSync(path.join(runDir, 'final.md'), 'utf8') : '';
      const transcript = fs.existsSync(path.join(runDir, 'transcript.ndjson')) ? fs.readFileSync(path.join(runDir, 'transcript.ndjson'), 'utf8') : '';
      const parsed = parseNdjson(transcript);
      const runResult = { ...m, finalText, trace: parsed.trace };
      const gradeArgs = { ...args, graderModel: args.graderModel || m.graderModel || null, model: args.model || m.model || null };
      const grades = await gradeRun({ args: gradeArgs, caseDef, runResult, runDir, tempRoot });
      runResult.grades = grades;
      fs.writeFileSync(manifestPath, JSON.stringify({ ...m, graderModel: gradeArgs.graderModel || m.graderModel || null, regradedAt: new Date().toISOString() }, null, 2));
      runs.push(runResult);
      console.error(`regraded ${m.case}/${m.config}/trial-${m.trial} (${grades.map((g) => (g.passed === true ? 'P' : g.passed === false ? 'F' : '?')).join('')})`);
    }
  } finally {
    if (!args.keepWorkspaces) fs.rmSync(tempRoot, { recursive: true, force: true });
    else console.error(`grader homes kept in ${tempRoot}`);
  }
  runs.sort((a, b) => `${a.case}${a.config}${String(a.trial).padStart(3, '0')}`.localeCompare(`${b.case}${b.config}${String(b.trial).padStart(3, '0')}`));
  const rows = summarize(runs);
  fs.writeFileSync(path.join(target, 'regrade-summary.json'), JSON.stringify({ regradedAt: new Date().toISOString(), graderModel: args.graderModel || '(manifest/default)', runs: rows }, null, 2));
  if (args.json) console.log(JSON.stringify({ regradedAt: new Date().toISOString(), graderModel: args.graderModel || '(manifest/default)', runs: rows }, null, 2));
  else for (const row of rows) console.log(`  ${row.case} ${row.config}: ${row.graderPasses}/${row.graderTotal} graders (${row.passRate === null ? 'n/a' : Math.round(row.passRate * 100) + '%'})`);
}

function planCases(cases, args) {
  return cases.map((c) => ({ case: c.name, source: c.source.type, workspace: c.source.dir || '(empty)', graders: c.graders.length, promptChars: c.prompt.length, timeoutSeconds: c.timeoutSeconds, maxTurns: c.maxTurns, effectiveTimeoutMs: c.timeoutSeconds ? Math.min(args.timeoutMs, c.timeoutSeconds * 1000) : args.timeoutMs }));
}

async function main(argv = process.argv.slice(2)) {
  let args;
  try { args = parseArgs(argv); }
  catch (error) {
    console.error(`run-evals: ${error.message}`);
    console.error('Usage: node scripts/run-evals.mjs --case <name|all> [--configs with_skill,baseline] [--trials 3] [--workspace case=/dir] [--out dir] [--dry-run]');
    process.exitCode = 2;
    return;
  }
  if (args.help) {
    console.log('Capability eval harness for Katachi\n\nUsage: node scripts/run-evals.mjs --case <name|all> [options]\n       node scripts/run-evals.mjs --regrade <runRoot> [--grader-model <...>]\n\nCases with fixtures: standalone-ui-audit; empty: new-svelte-pwa-status, quick-reading-list; app cases require --workspace case=<disposable-copy>. lab-ask-status is provisional and skipped by --all.\nOptions: --configs with_skill,baseline (default both); --trials 3; --workspace case=/dir (repeatable); --out <dir>; --model <provider/model#variant>; --grader-model <...>; --timeout <ms> (capped by prompt timeout_seconds when present); --concurrency N; --no-grade; --keep-workspaces; --regrade <dir>; --dry-run; --json. Requires OpenCode + auth data. Never points at production; external workspaces are copied read-only into temp dirs. For build cases (fixture/empty), changed files are included in grader evidence.');
    return;
  }
  if (args.regrade) {
    try { await regradeExisting(args); }
    catch (error) { console.error(`run-evals: ${error.message}`); process.exitCode = 1; }
    return;
  }
  let cases;
  try { cases = resolveCases(args); }
  catch (error) { console.error(`run-evals: ${error.message}`); process.exitCode = 2; return; }
  if (!cases.length) { console.error('run-evals: no runnable cases (lab-ask-status is provisional)'); process.exitCode = 2; return; }
  if (args.dryRun) {
    const plan = { dryRun: true, configs: args.configs, trials: args.trials, runs: cases.length * args.configs.length * args.trials, model: args.model || '(config default)', graderModel: args.graderModel || args.model || '(same as model)', out: path.resolve(args.out), cases: planCases(cases, args) };
    console.log(args.json ? JSON.stringify(plan, null, 2) : `Dry run: ${plan.runs} runs (${cases.length} cases × ${args.configs.length} configs × ${args.trials} trials)\n` + plan.cases.map((c) => `  ${c.case}: ${c.source} ${c.workspace} (${c.graders} graders)`).join('\n'));
    return;
  }
  if (!fs.existsSync(args.sourceConfig)) { console.error(`run-evals: OpenCode config not found: ${args.sourceConfig}`); process.exitCode = 2; return; }
  const runId = new Date().toISOString().replace(/[:.]/g, '-');
  const runRoot = path.join(args.out, runId);
  fs.mkdirSync(runRoot, { recursive: true });
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'katachi-capability-'));
  const tasks = [];
  for (const caseDef of cases) for (const config of args.configs) for (let trial = 1; trial <= args.trials; trial++) {
    tasks.push({ caseDef, config, trial, runDir: path.join(runRoot, caseDef.name, config, `trial-${trial}`) });
  }
  const runs = [];
  let next = 0;
  try {
    const worker = async () => {
      while (next < tasks.length) {
        const t = tasks[next++];
        const result = await runImplementer({ args, caseDef: t.caseDef, config: t.config, trial: t.trial, runDir: t.runDir, tempRoot });
        result.grades = await gradeRun({ args, caseDef: t.caseDef, runResult: result, runDir: t.runDir, tempRoot });
        const manifest = { ...result, finalText: undefined, trace: undefined };
        fs.writeFileSync(path.join(t.runDir, 'manifest.json'), JSON.stringify({ ...manifest, graderModel: args.graderModel || args.model || '(same as model)', skillCommit: tryGitCommit() }, null, 2));
        runs.push(result);
        console.error(`completed ${t.caseDef.name}/${t.config}/trial-${t.trial} (status=${result.exitStatus}, changed=${result.changedFiles.length}, grades=${result.grades.map((g) => g.passed).join(',')})`);
      }
    };
    await Promise.all(Array.from({ length: Math.min(args.concurrency, tasks.length) }, () => worker()));
  } finally {
    if (!args.keepWorkspaces) fs.rmSync(tempRoot, { recursive: true, force: true });
    else console.error(`workspaces kept in ${tempRoot}`);
  }
  runs.sort((a, b) => `${a.case}${a.config}${String(a.trial).padStart(3, '0')}`.localeCompare(`${b.case}${b.config}${String(b.trial).padStart(3, '0')}`));
  const summary = { runId, skillCommit: tryGitCommit(), model: args.model || '(config default)', graderModel: args.graderModel || args.model || '(same as model)', configs: args.configs, trials: args.trials, runs: summarize(runs), raw: runs.map((r) => ({ case: r.case, config: r.config, trial: r.trial, timeoutMs: r.timeoutMs, exitStatus: r.exitStatus, durationMs: r.durationMs, changedFiles: r.changedFiles.length, tokens: r.tokens, grades: r.grades })) };
  fs.writeFileSync(path.join(runRoot, 'summary.json'), JSON.stringify(summary, null, 2));
  if (args.json) console.log(JSON.stringify(summary, null, 2));
  else {
    console.log(`Capability eval complete: ${runRoot}`);
    for (const row of summary.runs) console.log(`  ${row.case} ${row.config}: ${row.graderPasses}/${row.graderTotal} graders (${row.passRate === null ? 'n/a' : Math.round(row.passRate * 100) + '%'}), ${row.trials} trial(s)`);
  }
}

function tryGitCommit() {
  try {
    const r = spawnSync('git', ['-C', SKILL_ROOT, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' });
    return r.status === 0 ? r.stdout.trim() : null;
  } catch { return null; }
}

const isMain = (() => {
  if (!process.argv[1]) return false;
  try { return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); }
  catch { return path.resolve(process.argv[1]) === fileURLToPath(import.meta.url); }
})();
if (isMain) main().catch((error) => { console.error(`run-evals: ${error.message}`); process.exitCode = 1; });
