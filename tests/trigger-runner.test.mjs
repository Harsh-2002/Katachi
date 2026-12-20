import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { parseSkillDescription, buildClassifierPrompt, summarizeTriggerResults, loadQueries } from '../scripts/run-trigger-evals.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const script = path.join(root, 'scripts', 'run-trigger-evals.mjs');

test('trigger eval helpers parse the skill description and summarize gate results', () => {
  const desc = parseSkillDescription(fs.readFileSync(path.join(root, 'SKILL.md'), 'utf8'));
  assert.ok(desc.length >= 80 && desc.length <= 1024);
  const prompt = buildClassifierPrompt(desc, 'audit this screen for accessibility');
  assert.match(prompt, /Answer only YES or NO/);
  assert.ok(prompt.includes(desc));
  const queries = loadQueries(path.join(root, 'evals', 'trigger-evals.json'));
  assert.ok(queries.length >= 20);
  const pass = summarizeTriggerResults([
    { trial: 1, qi: 0, expected: true, predicted: true },
    { trial: 2, qi: 0, expected: true, predicted: true },
    { trial: 3, qi: 0, expected: true, predicted: true },
    { trial: 1, qi: 1, expected: false, predicted: false },
    { trial: 2, qi: 1, expected: false, predicted: false },
    { trial: 3, qi: 1, expected: false, predicted: false }
  ]);
  assert.equal(pass.tp, 3); assert.equal(pass.fp, 0); assert.equal(pass.gatePassed, true);
  const fail = summarizeTriggerResults([
    { trial: 1, qi: 0, expected: true, predicted: false },
    { trial: 1, qi: 1, expected: false, predicted: true }
  ]);
  assert.equal(fail.gatePassed, false);
  assert.equal(fail.unknown, 0);
});

test('trigger eval runner dry-run is write-free and validates the 26-query suite', () => {
  const run = spawnSync(process.execPath, [script, '--dry-run', '--json'], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr + run.stdout);
  const plan = JSON.parse(run.stdout);
  assert.equal(plan.dryRun, true);
  assert.equal(plan.queries, 26);
  assert.equal(plan.positiveQueries, 13);
  assert.equal(plan.negativeQueries, 13);
  assert.equal(plan.trials, 3);
  assert.equal(plan.runs, 78);
  const bad = spawnSync(process.execPath, [script, '--trials', '0'], { encoding: 'utf8' });
  assert.equal(bad.status, 2);
  assert.match(bad.stderr, /--trials must be an integer/);
});
