#!/usr/bin/env node
/**
 * Reproducible trigger-description evaluation for Katachi.
 *
 * Isolates the model from project instructions, memories, plugins, other skills and tools:
 * copies only `$schema`, `providers` and `model` from the local OpenCode config into a
 * temporary HOME, disables all tools for a classifier agent, and asks YES/NO for each
 * trigger query using the exact SKILL.md description. Uses the host OpenCode data store
 * for provider authentication and deletes every temporary session after reading it.
 *
 * Never prints config/auth contents. Raw results go under ignored evals/results/.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SKILL_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_QUERIES = path.join(SKILL_ROOT, 'evals', 'trigger-evals.json');
const DEFAULT_OUT = path.join(SKILL_ROOT, 'evals', 'results', 'trigger');
const DEFAULT_SOURCE_CONFIG = path.join(os.homedir(), '.config', 'opencode', 'opencode.json');

function parseArgs(argv) {
  const out = {
    trials: 3, concurrency: 3, model: null, sourceConfig: process.env.KATACHI_OPENCODE_CONFIG || DEFAULT_SOURCE_CONFIG,
    queries: DEFAULT_QUERIES, out: DEFAULT_OUT, opencode: process.env.OPENCODE_BIN || 'opencode',
    timeoutMs: 45000, dryRun: false, json: false, help: false
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const need = () => {
      if (i + 1 >= argv.length || argv[i + 1].startsWith('--')) throw new Error(`missing value for ${a}`);
      return argv[++i];
    };
    if (a === '--trials') out.trials = Number(need());
    else if (a.startsWith('--trials=')) out.trials = Number(a.slice(9));
    else if (a === '--concurrency') out.concurrency = Number(need());
    else if (a.startsWith('--concurrency=')) out.concurrency = Number(a.slice(14));
    else if (a === '--model') out.model = need();
    else if (a.startsWith('--model=')) out.model = a.slice(8);
    else if (a === '--config') out.sourceConfig = need();
    else if (a.startsWith('--config=')) out.sourceConfig = a.slice(9);
    else if (a === '--queries') out.queries = need();
    else if (a.startsWith('--queries=')) out.queries = a.slice(10);
    else if (a === '--out') out.out = need();
    else if (a.startsWith('--out=')) out.out = a.slice(6);
    else if (a === '--opencode') out.opencode = need();
    else if (a.startsWith('--opencode=')) out.opencode = a.slice(11);
    else if (a === '--timeout') out.timeoutMs = Number(need());
    else if (a === '--dry-run') out.dryRun = true;
    else if (a === '--json') out.json = true;
    else if (a === '--help' || a === '-h') out.help = true;
    else throw new Error(`unknown option: ${a}`);
  }
  if (!Number.isInteger(out.trials) || out.trials < 1 || out.trials > 10) throw new Error('--trials must be an integer 1..10');
  if (!Number.isInteger(out.concurrency) || out.concurrency < 1 || out.concurrency > 16) throw new Error('--concurrency must be an integer 1..16');
  if (!Number.isFinite(out.timeoutMs) || out.timeoutMs < 1000) throw new Error('--timeout must be >= 1000 ms');
  return out;
}

export function parseSkillDescription(skillText) {
  const m = /^description:\s*"(.*)"\s*$/m.exec(String(skillText));
  if (!m) throw new Error('SKILL.md single-line double-quoted description not found');
  return m[1];
}

export function buildClassifierPrompt(description, query) {
  return `A skill named "katachi" has this description: "${description}"\n\nUser request: ${query}\n\nShould the katachi skill be loaded for this request? Answer only YES or NO.`;
}

export function summarizeTriggerResults(results) {
  const pos = results.filter((r) => r.expected);
  const neg = results.filter((r) => !r.expected);
  const tp = pos.filter((r) => r.predicted === true).length;
  const fn = pos.filter((r) => r.predicted === false).length;
  const fp = neg.filter((r) => r.predicted === true).length;
  const tn = neg.filter((r) => r.predicted === false).length;
  const unknown = results.filter((r) => r.predicted === null || r.predicted === undefined).length;
  const positiveRate = pos.length ? tp / pos.length : 0;
  const negativeFalseRate = neg.length ? fp / neg.length : 1;
  return {
    trials: new Set(results.map((r) => r.trial)).size,
    queries: new Set(results.map((r) => r.qi)).size,
    runs: results.length, tp, fn, fp, tn, unknown,
    positive_total: pos.length, negative_total: neg.length,
    positive_rate: Math.round(positiveRate * 10000) / 10000,
    negative_false_rate: Math.round(negativeFalseRate * 10000) / 10000,
    gatePassed: unknown === 0 && positiveRate >= 0.9 && negativeFalseRate <= 0.1
  };
}

export function loadQueries(file) {
  const data = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  if (!Array.isArray(data) || data.length < 20) throw new Error('trigger query file must contain at least 20 queries');
  for (const [i, item] of data.entries()) {
    if (typeof item?.query !== 'string' || !item.query.trim() || typeof item.should_trigger !== 'boolean') throw new Error(`invalid trigger query at index ${i}`);
  }
  return data;
}

function parseOutput(raw) {
  const texts = [];
  const tools = [];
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
    if (d.type === 'tool_use') tools.push(part.tool);
    if (part.tokens && typeof part.tokens === 'object') tokens = part.tokens;
  }
  const answer = texts.join(' ').trim();
  const matches = [...answer.toUpperCase().matchAll(/\b(YES|NO)\b/g)];
  const verdict = matches.length ? matches[matches.length - 1][1] : null;
  return { sid, verdict, answer, tools, tokens };
}

function linkClaudeAuth(tempHome) {
  const source = path.join(os.homedir(), '.claude', '.credentials.json');
  if (!fs.existsSync(source)) return;
  const dir = path.join(tempHome, '.claude');
  fs.mkdirSync(dir, { recursive: true });
  const dest = path.join(dir, '.credentials.json');
  try { if (!fs.existsSync(dest)) fs.symlinkSync(source, dest); } catch { /* optional provider */ }
}

function makeIsolatedConfig(sourceConfig, model, tempHome) {
  const raw = JSON.parse(fs.readFileSync(sourceConfig, 'utf8'));
  const keep = {};
  for (const key of ['$schema', 'providers', 'model']) if (key in raw) keep[key] = raw[key];
  if (model) keep.model = model;
  if (!keep.providers && !keep.model) throw new Error('source OpenCode config has no providers/model selection; pass --config or --model');
  keep.agents = {
    classifier: {
      description: 'Classify whether a skill description applies.',
      mode: 'primary',
      permissions: [{ action: '*', resource: '*', effect: 'deny' }]
    }
  };
  const dir = path.join(tempHome, '.config', 'opencode');
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, 'opencode.json');
  fs.writeFileSync(file, JSON.stringify(keep, null, 2), { mode: 0o600 });
  fs.chmodSync(file, 0o600);
  // Claude Agent provider reads the owner CLI login; link only the credential file into the temp HOME.
  linkClaudeAuth(tempHome);
}

function spawnCollect(command, args, options, timeoutMs) {
  return new Promise((resolve) => {
    const child = spawn(command, args, { ...options, stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    const limit = 16 * 1024 * 1024;
    const timer = setTimeout(() => { try { child.kill('SIGKILL'); } catch { /* ignore */ } }, timeoutMs);
    child.stdout.on('data', (chunk) => { if (stdout.length < limit) stdout += chunk.toString('utf8'); });
    child.stderr.on('data', (chunk) => { if (stderr.length < 2 * 1024 * 1024) stderr += chunk.toString('utf8'); });
    child.on('error', (error) => { clearTimeout(timer); resolve({ stdout, stderr: `${stderr}${error.message}`, status: 127 }); });
    child.on('close', (status) => { clearTimeout(timer); resolve({ stdout, stderr, status }); });
  });
}

async function runOne({ item, prompt, env, workDir, opencode, timeoutMs, model }) {
  const started = Date.now();
  const args = ['run', '--agent', 'classifier', '--format', 'json', '--auto', '--archived', '--standalone', '--title', 'eval-run'];
  if (model) args.push('--model', model);
  args.push(prompt);
  const proc = await spawnCollect(opencode, args, { cwd: workDir, env }, timeoutMs);
  const parsed = parseOutput(proc.stdout);
  if (parsed.sid) {
    try { spawnSync(opencode, ['session', 'delete', parsed.sid], { encoding: 'utf8', timeout: 20000 }); } catch { /* best-effort cleanup */ }
  }
  return {
    qi: item.qi, trial: item.trial, query: item.query, expected: item.expected,
    verdict: parsed.verdict,
    predicted: parsed.verdict === 'YES' ? true : parsed.verdict === 'NO' ? false : null,
    correct: parsed.verdict !== null && ((parsed.verdict === 'YES') === item.expected),
    sid: parsed.sid, rc: proc.status, durationMs: Date.now() - started,
    tools: parsed.tools, tokens: parsed.tokens, answer: parsed.answer,
    stderr: String(proc.stderr || '').slice(0, 500)
  };
}

async function main(argv = process.argv.slice(2)) {
  let args;
  try { args = parseArgs(argv); }
  catch (error) {
    console.error(`run-trigger-evals: ${error.message}`);
    console.error('Usage: node scripts/run-trigger-evals.mjs [--trials 3] [--concurrency 3] [--queries path] [--out dir] [--config path] [--model provider/model#variant] [--dry-run] [--json]');
    process.exitCode = 2;
    return;
  }
  if (args.help) {
    console.log('Reproducible Katachi trigger evaluation\nUsage: node scripts/run-trigger-evals.mjs [options]\nRequires OpenCode login data (auth store is reused read-only), node and `opencode` on PATH. Copies only provider/model config into a temp HOME; no secrets are printed; temporary sessions are deleted.\nOptions: --trials N (default 3), --concurrency N (default 3), --queries <json>, --out <dir>, --config <opencode.json>, --model <provider/model#variant>, --timeout <ms>, --dry-run, --json');
    return;
  }
  let description; let queries;
  try {
    description = parseSkillDescription(fs.readFileSync(path.join(SKILL_ROOT, 'SKILL.md'), 'utf8'));
    queries = loadQueries(args.queries);
    if (!args.dryRun && !fs.existsSync(args.sourceConfig)) throw new Error(`OpenCode config not found: ${args.sourceConfig}`);
  } catch (error) {
    console.error(`run-trigger-evals: ${error.message}`);
    process.exitCode = 2;
    return;
  }
  const items = [];
  for (let qi = 0; qi < queries.length; qi++) for (let trial = 1; trial <= args.trials; trial++) items.push({ qi, trial, query: queries[qi].query, expected: queries[qi].should_trigger });
  if (args.dryRun) {
    const plan = { dryRun: true, descriptionLength: description.length, queries: queries.length, positiveQueries: queries.filter((q) => q.should_trigger).length, negativeQueries: queries.filter((q) => !q.should_trigger).length, trials: args.trials, runs: items.length, concurrency: args.concurrency, out: path.resolve(args.out), opencode: args.opencode };
    console.log(args.json ? JSON.stringify(plan, null, 2) : `Dry run: ${queries.length} queries × ${args.trials} trials = ${items.length} runs; out=${plan.out}`);
    return;
  }
  const tempHome = fs.mkdtempSync(path.join(os.tmpdir(), 'katachi-trigger-'));
  const originalDataHome = process.env.XDG_DATA_HOME || path.join(os.homedir(), '.local', 'share');
  const workDir = path.join(tempHome, 'work');
  fs.mkdirSync(workDir, { recursive: true });
  makeIsolatedConfig(args.sourceConfig, args.model, tempHome);
  const env = { ...process.env, HOME: tempHome, XDG_CONFIG_HOME: path.join(tempHome, '.config'), XDG_CACHE_HOME: path.join(tempHome, '.cache'), XDG_STATE_HOME: path.join(tempHome, '.local', 'state'), XDG_DATA_HOME: originalDataHome };
  const results = [];
  try {
    let next = 0;
    const worker = async () => {
      while (next < items.length) {
        const index = next++;
        const item = items[index];
        const prompt = buildClassifierPrompt(description, item.query);
        results.push(await runOne({ item, prompt, env, workDir, opencode: args.opencode, timeoutMs: args.timeoutMs, model: args.model }));
        const done = results.length;
        if (done % 9 === 0 || done === items.length) console.error(`progress ${done}/${items.length}`);
      }
    };
    await Promise.all(Array.from({ length: Math.min(args.concurrency, items.length) }, () => worker()));
    results.sort((a, b) => (a.qi - b.qi) || (a.trial - b.trial));
    const summary = summarizeTriggerResults(results);
    fs.mkdirSync(args.out, { recursive: true });
    fs.writeFileSync(path.join(args.out, 'raw-results.json'), JSON.stringify(results, null, 2));
    fs.writeFileSync(path.join(args.out, 'summary.json'), JSON.stringify(summary, null, 2));
    if (args.json) console.log(JSON.stringify({ ...summary, out: path.resolve(args.out) }, null, 2));
    else {
      console.log(`${summary.gatePassed ? 'PASS' : 'FAIL'} trigger eval: ${summary.tp}/${summary.positive_total} positives, ${summary.fp}/${summary.negative_total} false positives, ${summary.unknown} unknown, ${summary.runs} runs (${summary.queries} queries × ${summary.trials} trials)`);
      const byQ = new Map();
      for (const r of results) { if (!byQ.has(r.qi)) byQ.set(r.qi, []); byQ.get(r.qi).push(r.predicted); }
      for (const [qi, vals] of byQ) console.log(`  ${String(qi).padStart(2)} ${queries[qi].should_trigger ? 'POS' : 'NEG'} [${vals.map((v) => (v === true ? 'Y' : v === false ? 'N' : '?')).join(',')}] ${queries[qi].query.slice(0, 100)}`);
    }
    process.exitCode = summary.gatePassed ? 0 : 1;
  } finally {
    fs.rmSync(tempHome, { recursive: true, force: true });
  }
}

const isMain = (() => {
  if (!process.argv[1]) return false;
  try { return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); }
  catch { return path.resolve(process.argv[1]) === fileURLToPath(import.meta.url); }
})();
if (isMain) main().catch((error) => { console.error(`run-trigger-evals: ${error.message}`); process.exitCode = 1; });
