import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const script = path.join(root, 'scripts', 'run-evals.mjs');

function run(args) {
  return spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });
}

test('capability eval harness dry-run plans fixture and empty cases without writes', () => {
  const audit = run(['--case', 'standalone-ui-audit', '--dry-run', '--json']);
  assert.equal(audit.status, 0, audit.stderr + audit.stdout);
  const plan = JSON.parse(audit.stdout);
  assert.equal(plan.dryRun, true);
  assert.equal(plan.trials, 3);
  assert.equal(plan.runs, 6);
  assert.equal(plan.cases.length, 1);
  assert.equal(plan.cases[0].source, 'fixture');
  assert.equal(plan.cases[0].graders, 4);

  const fresh = run(['--case', 'new-svelte-pwa-status', '--configs', 'with_skill', '--trials', '1', '--dry-run', '--json']);
  assert.equal(fresh.status, 0, fresh.stderr + fresh.stdout);
  const freshPlan = JSON.parse(fresh.stdout);
  assert.equal(freshPlan.cases[0].source, 'empty');
  assert.equal(freshPlan.runs, 1);

  const quick = run(['--case', 'quick-reading-list', '--configs', 'with_skill', '--trials', '1', '--dry-run', '--json']);
  assert.equal(quick.status, 0, quick.stderr + quick.stdout);
  const quickPlan = JSON.parse(quick.stdout);
  assert.equal(quickPlan.cases[0].source, 'empty');
  assert.equal(quickPlan.cases[0].graders, 5);
  assert.equal(quickPlan.cases[0].timeoutSeconds, 900);
  assert.equal(quickPlan.cases[0].maxTurns, 35);
  assert.equal(quickPlan.cases[0].effectiveTimeoutMs, 900000);
  assert.equal(quickPlan.runs, 1);
});

test('capability eval harness rejects missing external workspaces and skipped provisional cases', () => {
  const missing = run(['--case', 'buzz-queue-sheet', '--dry-run']);
  assert.equal(missing.status, 2);
  assert.match(missing.stderr, /requires --workspace buzz-queue-sheet=/);
  const lab = run(['--case', 'lab-ask-status', '--dry-run']);
  assert.equal(lab.status, 2);
  assert.match(lab.stderr, /no runnable cases/);
  const unknown = run(['--case', 'nope', '--dry-run']);
  assert.equal(unknown.status, 2);
  assert.match(unknown.stderr, /unknown eval case/);
  const help = run(['--help']);
  assert.equal(help.status, 0);
  assert.match(help.stdout, /Capability eval harness/);
  assert.match(help.stdout, /--regrade/);
  const badRegrade = run(['--regrade', path.join(root, 'no-such-eval-run')]);
  assert.equal(badRegrade.status, 1);
  assert.match(badRegrade.stderr, /--regrade directory not found/);
  const workspaceDry = run(['--case', 'buzz-queue-sheet', '--workspace', `buzz-queue-sheet=${root}`, '--trials', '1', '--configs', 'baseline', '--dry-run', '--json']);
  assert.equal(workspaceDry.status, 0, workspaceDry.stderr + workspaceDry.stdout);
  assert.equal(JSON.parse(workspaceDry.stdout).cases[0].source, 'external');
});
