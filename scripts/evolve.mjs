#!/usr/bin/env node
/**
 * Katachi evolution/self-check gate.
 * Re-runs capability evidence (validators, tests, starter audit/PWA, headers, installer, package)
 * and compares against evals/evolution-baseline.json. Optional real browser and trigger runs.
 * Does not push, publish or rewrite historical artifacts; use --update-baseline explicitly.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { validateSkill } from './validate-skill.mjs';
import { validateEvals } from './validate-evals.mjs';
import { auditUi } from './audit-ui.mjs';
import { checkPwa } from './check-pwa.mjs';
import { auditHeaders } from './check-headers.mjs';
import { scaffoldProject } from './scaffold.mjs';

const SKILL_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASELINE_PATH = path.join(SKILL_ROOT, 'evals', 'evolution-baseline.json');
const DEFAULT_LOG = path.join(SKILL_ROOT, 'docs', 'EVOLUTION_LOG.md');

function parseArgs(argv) {
  const out = { withBrowser: false, withTrigger: false, triggerTrials: 3, strict: false, json: false, dryRun: false, updateBaseline: false, record: false, out: null, baseline: BASELINE_PATH, log: DEFAULT_LOG, staleDays: 180, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const need = () => {
      if (i + 1 >= argv.length || argv[i + 1].startsWith('--')) throw new Error(`missing value for ${a}`);
      return argv[++i];
    };
    if (a === '--with-browser') out.withBrowser = true;
    else if (a === '--with-trigger') out.withTrigger = true;
    else if (a === '--trigger-trials') out.triggerTrials = Number(need());
    else if (a === '--strict') out.strict = true;
    else if (a === '--json') out.json = true;
    else if (a === '--dry-run') out.dryRun = true;
    else if (a === '--update-baseline') out.updateBaseline = true;
    else if (a === '--record') out.record = true;
    else if (a === '--out') out.out = need();
    else if (a.startsWith('--out=')) out.out = a.slice(6);
    else if (a === '--baseline') out.baseline = need();
    else if (a === '--log') out.log = need();
    else if (a === '--stale-days') out.staleDays = Number(need());
    else if (a === '--help' || a === '-h') out.help = true;
    else throw new Error(`unknown option: ${a}`);
  }
  if (!Number.isInteger(out.triggerTrials) || out.triggerTrials < 1 || out.triggerTrials > 5) throw new Error('--trigger-trials must be 1..5');
  if (!Number.isFinite(out.staleDays) || out.staleDays < 1) throw new Error('--stale-days must be > 0');
  return out;
}

export function parseTestSummary(text) {
  const get = (label) => {
    const m = new RegExp(`(?:ℹ|#)\\s*${label}\\s+(\\d+)`).exec(text);
    return m ? Number(m[1]) : null;
  };
  return { tests: get('tests'), passed: get('pass'), failed: get('fail'), skipped: get('skipped'), todo: get('todo') };
}

export function compareToBaseline(current, baseline) {
  const issues = [];
  const notes = [];
  const th = baseline?.thresholds || {};
  if (!current.skill.ok) issues.push(`validate-skill failed (${current.skill.errors} errors)`);
  if (current.skill.warnings > 0) issues.push(`validate-skill has ${current.skill.warnings} warnings`);
  if (current.skill.bodyLines > (th.skillBodyMax || 400)) issues.push(`SKILL.md body ${current.skill.bodyLines} exceeds ${th.skillBodyMax || 400}`);
  if (!current.evals.ok) issues.push(`validate-evals failed (${current.evals.errors} errors)`);
  if (current.tests.failed !== 0 || current.tests.passed == null) issues.push(`tests failed=${current.tests.failed}`);
  if (current.tests.passed < (th.testsPassedMin || 0)) issues.push(`tests passed ${current.tests.passed} < baseline minimum ${th.testsPassedMin}`);
  if (current.starter.auditErrors > (th.starterAuditErrorsMax || 0)) issues.push(`starter audit-ui errors=${current.starter.auditErrors}`);
  if (current.starter.auditWarnings > (th.starterAuditWarningsMax || 0)) issues.push(`starter audit-ui warnings=${current.starter.auditWarnings}`);
  if (current.starter.pwaErrors > (th.starterPwaErrorsMax || 0)) issues.push(`starter check-pwa errors=${current.starter.pwaErrors}`);
  if (current.headersGood.errors > 0 || current.headersGood.warnings > 0) issues.push('good header fixture did not pass cleanly');
  if (current.installer.dryRunOk !== true) issues.push('installer dry-run failed');
  if (current.installer.copyInstallCheckOk !== true) issues.push('installer copy install/check failed');
  if (current.packageDryRun !== true) issues.push('package-skill dry-run failed');
  if (current.changelogCurrent !== true) issues.push(`CHANGELOG.md has no section for ${current.version}`);
  if (current.staleProfiles > 0) notes.push(`${current.staleProfiles} app profile(s) have review dates older than the stale threshold; schedule owner review`);
  if (baseline?.metrics) {
    if (current.tests.passed > baseline.metrics.testsPassed) notes.push(`tests improved ${baseline.metrics.testsPassed} → ${current.tests.passed}; run --update-baseline`);
    if (current.skill.filesChecked > baseline.metrics.filesChecked) notes.push(`files checked ${baseline.metrics.filesChecked} → ${current.skill.filesChecked}; run --update-baseline`);
    if (current.version !== baseline.version) notes.push(`version changed ${baseline.version} → ${current.version}; run --update-baseline`);
  }
  return { ok: issues.length === 0, issues, notes };
}

function parseProfileDates() {
  const dir = path.join(SKILL_ROOT, 'references', 'apps');
  const dates = [];
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort()) {
    const text = fs.readFileSync(path.join(dir, file), 'utf8');
    const m = /^status:\s*(.*)$/m.exec(text);
    const d = m && /(\d{4}-\d{2}-\d{2})/.exec(m[1]);
    if (d) dates.push({ file, date: d[1] });
  }
  return dates;
}

function cliJson(script, args, extraEnv = {}) {
  const r = spawnSync(process.execPath, [path.join(SKILL_ROOT, 'scripts', script), ...args], { cwd: SKILL_ROOT, env: { ...process.env, ...extraEnv }, encoding: 'utf8', timeout: 60000 });
  let json = null;
  try { json = JSON.parse(r.stdout); } catch { /* ignore */ }
  return { status: r.status, json, stdout: r.stdout, stderr: r.stderr };
}

function serveDir(dir) {
  return new Promise((resolve, reject) => {
    const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.md': 'text/markdown' };
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
      const file = path.resolve(dir, rel);
      if (!file.startsWith(path.resolve(dir) + path.sep) && file !== path.resolve(dir, 'index.html')) { res.statusCode = 403; res.end(); return; }
      if (!fs.existsSync(file) || !fs.statSync(file).isFile()) { res.statusCode = 404; res.end('not found'); return; }
      res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
      res.end(fs.readFileSync(file));
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

function spawnCollect(command, args, opts, timeoutMs) {
  return new Promise((resolve) => {
    const child = spawn(command, args, { ...opts, stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = ''; let stderr = '';
    const timer = setTimeout(() => { try { child.kill('SIGKILL'); } catch { /* ignore */ } }, timeoutMs);
    child.stdout.on('data', (d) => { stdout += d.toString('utf8'); });
    child.stderr.on('data', (d) => { stderr += d.toString('utf8'); });
    child.on('error', (e) => { clearTimeout(timer); resolve({ status: 127, stdout, stderr: stderr + e.message }); });
    child.on('close', (status) => { clearTimeout(timer); resolve({ status, stdout, stderr }); });
  });
}

async function runChecks(args) {
  const version = JSON.parse(fs.readFileSync(path.join(SKILL_ROOT, 'package.json'), 'utf8')).version;
  const checks = [];
  const skill = validateSkill(SKILL_ROOT);
  const evals = validateEvals(SKILL_ROOT);
  checks.push({ name: 'validate-skill', status: skill.ok ? 'pass' : 'fail', detail: `${skill.bodyLines} lines, ${skill.filesChecked} files, ${skill.errors.length} errors, ${skill.warnings.length} warnings` });
  checks.push({ name: 'validate-evals', status: evals.ok ? 'pass' : 'fail', detail: `${evals.errors.length} errors, ${evals.warnings.length} warnings` });

  const testRun = spawnSync(process.execPath, ['--test', 'tests/'], { cwd: SKILL_ROOT, encoding: 'utf8', timeout: 180000 });
  const testSummary = parseTestSummary(`${testRun.stdout}\n${testRun.stderr}`);
  checks.push({ name: 'node-tests', status: testRun.status === 0 && testSummary.failed === 0 ? 'pass' : 'fail', detail: `${testSummary.passed}/${testSummary.tests} passed, ${testSummary.failed} failed` });

  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'katachi-evolve-'));
  let starterDir = null;
  let starter = { files: 0, auditErrors: 1, auditWarnings: 1, pwaErrors: 1, pwaWarnings: 0 };
  let browser = { status: 'skip', detail: 'not requested (--with-browser)' };
  try {
    starterDir = path.join(tempRoot, 'starter');
    scaffoldProject({ root: starterDir, name: 'Evolution Probe' });
    const audit = auditUi({ root: starterDir });
    const pwa = checkPwa({ root: starterDir, tier: 'shell' });
    starter = { files: fs.readdirSync(starterDir, { recursive: true }).length, auditErrors: audit.errorsCount, auditWarnings: audit.warningsCount, pwaErrors: pwa.errors.length, pwaWarnings: pwa.warnings.length };
    checks.push({ name: 'starter-audit-pwa', status: audit.ok && audit.warningsCount === 0 && pwa.ok ? 'pass' : 'fail', detail: `audit ${audit.errorsCount}e/${audit.warningsCount}w, pwa ${pwa.errors.length}e/${pwa.warnings.length}w` });
    if (args.withBrowser) {
      const server = await serveDir(starterDir);
      try {
        const port = server.address().port;
        const res = await spawnCollect(process.execPath, [path.join(SKILL_ROOT, 'scripts', 'verify-web.mjs'), '--url', `http://127.0.0.1:${port}/`, '--browsers', process.env.KATACHI_EVOLVE_BROWSERS || 'chromium', '--viewports', '390x844,1440x900', '--themes', 'light,dark', '--json'], { cwd: SKILL_ROOT, env: { ...process.env, KATACHI_AXE_CORE: process.env.KATACHI_AXE_CORE || '' } }, 150000);
        let parsed = null;
        try { parsed = JSON.parse(res.stdout); } catch { /* ignore */ }
        if (!parsed || !parsed.runs?.length) browser = { status: 'fail', detail: (res.stderr || res.stdout || 'no browser runs').trim().slice(0, 300) };
        else browser = { status: parsed.ok ? 'pass' : 'fail', detail: `${parsed.runs.length} runs, ${parsed.errors.length} errors, ${parsed.warnings.length} warnings` };
      } finally {
        await new Promise((resolve) => server.close(resolve));
      }
      checks.push({ name: 'browser-verify', status: browser.status, detail: browser.detail });
    }
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }

  const goodHeaders = auditHeaders({
    url: 'https://app.example.test/',
    headers: {
      'content-security-policy': "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
      'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin',
      'permissions-policy': 'camera=(), microphone=()', 'strict-transport-security': 'max-age=63072000; includeSubDomains',
      'cross-origin-opener-policy': 'same-origin'
    },
    setCookies: ['session=x; Secure; HttpOnly; SameSite=Lax; Path=/']
  });
  const badHeaders = auditHeaders({ url: 'http://example.com/', headers: {} });
  checks.push({ name: 'header-check', status: goodHeaders.ok && goodHeaders.warnings.length === 0 && !badHeaders.ok ? 'pass' : 'fail', detail: `good ${goodHeaders.errors.length}e/${goodHeaders.warnings.length}w; bad ${badHeaders.errors.length}e` });

  const home = path.join(tempRoot || os.tmpdir(), 'installer-home');
  fs.mkdirSync(home, { recursive: true });
  const dryRun = cliJson('install.mjs', ['--all', '--copy', '--dry-run', '--json'], { HOME: home });
  const installed = cliJson('install.mjs', ['--all', '--copy', '--no-verify', '--json'], { HOME: home });
  const checked = cliJson('install.mjs', ['--all', '--check', '--json'], { HOME: home });
  cliJson('install.mjs', ['--all', '--uninstall', '--json'], { HOME: home });
  const installer = { dryRunOk: dryRun.json?.ok === true && dryRun.json?.dryRun === true, copyInstallCheckOk: installed.json?.ok === true && checked.json?.ok === true };
  checks.push({ name: 'installer', status: installer.dryRunOk && installer.copyInstallCheckOk ? 'pass' : 'fail', detail: `dryRun=${installer.dryRunOk}, copyCheck=${installer.copyInstallCheckOk}` });
  if (tempRoot) fs.rmSync(tempRoot, { recursive: true, force: true });

  const pkg = cliJson('package-skill.mjs', ['--dry-run', '--json']);
  const packageDryRun = pkg.json?.dryRun === true;
  checks.push({ name: 'package-skill', status: packageDryRun ? 'pass' : 'fail', detail: `dryRun=${packageDryRun}` });

  if (args.withTrigger) {
    const trig = cliJson('run-trigger-evals.mjs', ['--trials', String(args.triggerTrials), '--json']);
    checks.push({ name: 'trigger-eval', status: trig.json?.gatePassed ? 'pass' : 'fail', detail: trig.json ? `${trig.json.tp}/${trig.json.positive_total} positive, ${trig.json.fp}/${trig.json.negative_total} false positive` : (trig.stderr || 'trigger run failed').slice(0, 250) });
  }

  const changelog = fs.readFileSync(path.join(SKILL_ROOT, 'CHANGELOG.md'), 'utf8');
  const profiles = parseProfileDates();
  const newestProfile = profiles.map((p) => p.date).sort().at(-1) || null;
  const staleProfiles = newestProfile ? profiles.filter((p) => (Date.now() - new Date(`${p.date}T00:00:00Z`).getTime()) / 86400000 > args.staleDays).length : profiles.length;
  const metrics = {
    version, skill: { ok: skill.ok, bodyLines: skill.bodyLines, filesChecked: skill.filesChecked, errors: skill.errors.length, warnings: skill.warnings.length },
    evals: { ok: evals.ok, errors: evals.errors.length, warnings: evals.warnings.length },
    tests: testSummary, starter, headersGood: { errors: goodHeaders.errors.length, warnings: goodHeaders.warnings.length }, headersBadErrors: badHeaders.errors.length,
    installer, packageDryRun, changelogCurrent: new RegExp(`^##\\s+${version.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'm').test(changelog), staleProfiles
  };
  let baseline = null;
  try { baseline = JSON.parse(fs.readFileSync(args.baseline, 'utf8')); } catch { /* no baseline yet */ }
  if (browser.status !== 'skip') metrics.browser = browser;
  const comparison = baseline ? compareToBaseline(metrics, baseline) : { ok: true, issues: ['no baseline yet — run --update-baseline'], notes: [] };
  const warnings = [];
  if (!fs.existsSync(args.baseline)) warnings.push('no evals/evolution-baseline.json found');
  if (args.strict && checks.some((c) => c.status === 'warn')) warnings.push('strict mode: warnings present');
  return { version, timestamp: new Date().toISOString(), checks, metrics, baselineComparison: comparison, ok: checks.every((c) => c.status !== 'fail') && comparison.ok && (!args.strict || warnings.length === 0), warnings };
}

function writeBaseline(result, baselinePath) {
  const current = result.metrics;
  const baseline = {
    version: current.version,
    updatedAt: result.timestamp,
    thresholds: {
      skillBodyMax: 400,
      testsPassedMin: current.tests.passed,
      starterAuditErrorsMax: 0,
      starterAuditWarningsMax: 0,
      starterPwaErrorsMax: 0
    },
    metrics: {
      testsPassed: current.tests.passed,
      testsTotal: current.tests.tests,
      filesChecked: current.skill.filesChecked,
      starterFiles: current.starter.files,
      skillBodyLines: current.skill.bodyLines
    },
    recorded: {
      'validate-skill': `${current.skill.errors} errors, ${current.skill.warnings} warnings`,
      'validate-evals': `${current.evals.errors} errors, ${current.evals.warnings} warnings`,
      starter: `audit ${current.starter.auditErrors}e/${current.starter.auditWarnings}w, pwa ${current.starter.pwaErrors}e/${current.starter.pwaWarnings}w`,
      trigger: 'see docs/EVALUATION_LOG.md; run --with-trigger to refresh'
    }
  };
  fs.writeFileSync(baselinePath, JSON.stringify(baseline, null, 2) + '\n');
  return baseline;
}

function appendLog(logPath, result) {
  const row = `| ${result.timestamp.slice(0, 10)} | ${result.version} | ${result.ok ? 'PASS' : 'FAIL'} | ${result.metrics.tests.passed}/${result.metrics.tests.tests} tests; ${result.metrics.skill.filesChecked} files; starter audit ${result.metrics.starter.auditErrors}e/${result.metrics.starter.auditWarnings}w; pwa ${result.metrics.starter.pwaErrors}e | ${result.checks.filter((c) => c.status === 'fail').map((c) => c.name).join(', ') || 'none'} |`;
  if (!fs.existsSync(logPath)) fs.writeFileSync(logPath, '# Evolution log\n\n| Date | Version | Result | Evidence | Failing checks |\n| --- | --- | --- | --- | --- |\n');
  fs.appendFileSync(logPath, row + '\n');
}

async function main(argv = process.argv.slice(2)) {
  let args;
  try { args = parseArgs(argv); }
  catch (error) { console.error(`evolve: ${error.message}`); process.exitCode = 2; return; }
  if (args.help) {
    console.log('Katachi evolution capability self-check\n\nUsage: node scripts/evolve.mjs [options]\n\nRuns validators, tests, starter audit/PWA, header, installer and package checks; compares evals/evolution-baseline.json; optionally runs real Playwright checks and trigger evals.\nOptions: --with-browser (set KATACHI_PLAYWRIGHT); --with-trigger [--trigger-trials 3]; --strict; --dry-run; --json; --update-baseline; --record; --out <dir>; --baseline <file>; --log <file>; --stale-days 180');
    return;
  }
  if (args.dryRun) {
    console.log(args.json ? JSON.stringify({ dryRun: true, baseline: args.baseline, withBrowser: args.withBrowser, withTrigger: args.withTrigger }, null, 2) : `Evolution dry run: baseline=${args.baseline}, browser=${args.withBrowser}, trigger=${args.withTrigger}`);
    return;
  }
  const result = await runChecks(args);
  if (args.updateBaseline) {
    if (!result.checks.every((c) => c.status !== 'fail')) { console.error('evolve: cannot update baseline while checks fail'); process.exitCode = 1; return; }
    writeBaseline(result, args.baseline);
    result.baselineUpdated = true;
    result.baselineComparison = { ok: true, issues: [], notes: ['baseline updated'] };
    result.ok = true;
  }
  if (args.record) appendLog(args.log, result);
  const outDir = args.out || path.join(SKILL_ROOT, 'evals', 'results', 'evolution');
  fs.mkdirSync(outDir, { recursive: true });
  const outFile = path.join(outDir, `${result.timestamp.replace(/[:.]/g, '-')}.json`);
  fs.writeFileSync(outFile, JSON.stringify(result, null, 2));
  if (args.json) console.log(JSON.stringify({ ...result, report: outFile }, null, 2));
  else {
    console.log(`${result.ok ? 'PASS' : 'FAIL'} evolve: v${result.version} — ${result.metrics.tests.passed}/${result.metrics.tests.tests} tests, ${result.metrics.skill.filesChecked} files, starter audit ${result.metrics.starter.auditErrors}e/${result.metrics.starter.auditWarnings}w, pwa ${result.metrics.starter.pwaErrors}e`);
    for (const c of result.checks) console.log(`  ${c.status.toUpperCase().padEnd(4)} ${c.name}: ${c.detail}`);
    for (const i of result.baselineComparison.issues) console.log(`  ISSUE ${i}`);
    for (const n of result.baselineComparison.notes) console.log(`  NOTE  ${n}`);
    console.log(`  report: ${outFile}`);
  }
  process.exitCode = result.ok ? 0 : 1;
}

const isMain = (() => {
  if (!process.argv[1]) return false;
  try { return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); }
  catch { return path.resolve(process.argv[1]) === fileURLToPath(import.meta.url); }
})();
if (isMain) main().catch((error) => { console.error(`evolve: ${error.message}`); process.exitCode = 1; });
