import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { compareToBaseline, parseTestSummary } from '../scripts/evolve.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const script = path.join(root, 'scripts', 'evolve.mjs');

function cleanCurrent(overrides = {}) {
  return {
    version: '0.4.0',
    skill: { ok: true, errors: 0, warnings: 0, bodyLines: 122, filesChecked: 140 },
    evals: { ok: true, errors: 0, warnings: 0 },
    tests: { tests: 47, passed: 47, failed: 0 },
    starter: { files: 14, auditErrors: 0, auditWarnings: 0, pwaErrors: 0, pwaWarnings: 1 },
    headersGood: { errors: 0, warnings: 0 },
    installer: { dryRunOk: true, copyInstallCheckOk: true },
    packageDryRun: true,
    changelogCurrent: true,
    staleProfiles: 0,
    ...overrides
  };
}

const baseline = {
  version: '0.4.0',
  thresholds: { skillBodyMax: 400, testsPassedMin: 45, starterAuditErrorsMax: 0, starterAuditWarningsMax: 0, starterPwaErrorsMax: 0 },
  metrics: { testsPassed: 45, filesChecked: 140 }
};

test('evolve baseline comparison passes clean metrics and flags regressions', () => {
  const clean = compareToBaseline(cleanCurrent(), baseline);
  assert.equal(clean.ok, true, JSON.stringify(clean.issues));
  assert.ok(clean.notes.some((n) => /tests improved/.test(n)));

  const bad = compareToBaseline(cleanCurrent({
    skill: { ok: true, errors: 0, warnings: 1, bodyLines: 450, filesChecked: 140 },
    tests: { tests: 47, passed: 47, failed: 1 },
    starter: { files: 14, auditErrors: 1, auditWarnings: 2, pwaErrors: 1, pwaWarnings: 1 },
    installer: { dryRunOk: false, copyInstallCheckOk: false },
    packageDryRun: false,
    changelogCurrent: false
  }), baseline);
  assert.equal(bad.ok, false);
  const text = bad.issues.join('\n');
  for (const needle of ['warnings', 'exceeds', 'tests failed', 'starter audit-ui errors', 'starter audit-ui warnings', 'starter check-pwa errors', 'installer dry-run', 'installer copy', 'package-skill', 'CHANGELOG.md']) {
    assert.ok(text.includes(needle), `expected issue containing ${needle}: ${text}`);
  }

  const fewer = compareToBaseline(cleanCurrent({ tests: { tests: 40, passed: 40, failed: 0 } }), baseline);
  assert.equal(fewer.ok, false);
  assert.ok(fewer.issues.some((i) => /baseline minimum/.test(i)));
});

test('evolve test summary parser handles Node test reporters and CLI dry-run', () => {
  const a = parseTestSummary('ℹ tests 45\nℹ suites 0\nℹ pass 45\nℹ fail 0\n');
  assert.equal(a.tests, 45); assert.equal(a.passed, 45); assert.equal(a.failed, 0);
  const b = parseTestSummary('# tests 12\n# pass 11\n# fail 1\n');
  assert.equal(b.tests, 12); assert.equal(b.passed, 11); assert.equal(b.failed, 1);
  const dry = spawnSync(process.execPath, [script, '--dry-run', '--json'], { encoding: 'utf8' });
  assert.equal(dry.status, 0, dry.stderr + dry.stdout);
  assert.equal(JSON.parse(dry.stdout).dryRun, true);
});
