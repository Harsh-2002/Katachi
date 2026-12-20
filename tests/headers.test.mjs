import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { auditHeaders } from '../scripts/check-headers.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const script = path.join(root, 'scripts', 'check-headers.mjs');

const GOOD_HEADERS = {
  'content-security-policy': "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
  'strict-transport-security': 'max-age=63072000; includeSubDomains',
  'cross-origin-opener-policy': 'same-origin',
  'cross-origin-resource-policy': 'same-origin'
};

test('header audit passes a strict synthetic production policy', () => {
  const result = auditHeaders({
    url: 'https://app.example.test/',
    headers: GOOD_HEADERS,
    setCookies: ['session=abc; Secure; HttpOnly; SameSite=Lax; Path=/']
  });
  assert.equal(result.ok, true, JSON.stringify(result.errors, null, 2));
  assert.equal(result.errors.length, 0);
  assert.equal(result.warnings.length, 0, JSON.stringify(result.warnings, null, 2));
});

test('header audit catches missing, weak and insecure production headers/cookies', () => {
  const result = auditHeaders({
    url: 'https://app.example.test/',
    headers: {
      'content-security-policy': "default-src *; script-src * 'unsafe-inline' 'unsafe-eval'; object-src *; base-uri *; frame-ancestors *; form-action *; style-src 'unsafe-inline'; img-src *; connect-src http:; worker-src blob:",
      'x-content-type-options': 'sniff',
      'referrer-policy': 'unsafe-url',
      'strict-transport-security': 'max-age=60',
      'cross-origin-opener-policy': 'weird'
    },
    setCookies: ['session=abc; SameSite=None; Path=/']
  });
  assert.equal(result.ok, false);
  const rules = new Set([...result.errors, ...result.warnings].map((e) => e.rule));
  for (const expected of ['csp-weak-script', 'csp-object-src', 'csp-base-uri', 'csp-frame-ancestors', 'csp-form-action', 'csp-style-inline', 'csp-img-wildcard', 'csp-connect-wildcard', 'csp-worker-src', 'nosniff', 'referrer-policy', 'permissions-policy', 'hsts', 'coop', 'cookie-secure', 'cookie-httponly', 'cookie-samesite']) {
    assert.ok(rules.has(expected), `missing rule ${expected}; got ${[...rules].sort().join(', ')}`);
  }
  const plain = auditHeaders({ url: 'http://example.com/', headers: {} });
  assert.ok(plain.errors.some((e) => e.rule === 'https'));
  const reportOnly = auditHeaders({ url: 'https://x.test/', headers: { ...GOOD_HEADERS, 'content-security-policy': '', 'content-security-policy-report-only': "default-src 'self'" } });
  assert.ok(reportOnly.warnings.some((e) => e.rule === 'csp-report-only'));
});

function runCli(args) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [script, ...args], { encoding: 'utf8' });
    let stdout = ''; let stderr = '';
    child.stdout.on('data', (d) => { stdout += d; });
    child.stderr.on('data', (d) => { stderr += d; });
    child.on('close', (status) => resolve({ status, stdout, stderr }));
  });
}

test('check-headers CLI fetches a live local endpoint and exits by result', async () => {
  const server = http.createServer((req, res) => {
    if (req.url === '/good') {
      for (const [k, v] of Object.entries(GOOD_HEADERS)) res.setHeader(k, v);
      res.setHeader('Set-Cookie', 'session=abc; Secure; HttpOnly; SameSite=Lax; Path=/');
      res.end('<html><body>ok</body></html>');
    } else if (req.url === '/bad') {
      res.end('missing headers');
    } else {
      res.statusCode = 200;
      for (const [k, v] of Object.entries(GOOD_HEADERS)) res.setHeader(k, v);
      res.end('ok');
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  try {
    const good = await runCli([`--url=http://127.0.0.1:${port}/good`, '--json', '--strict']);
    assert.equal(good.status, 0, good.stderr + good.stdout);
    const goodJson = JSON.parse(good.stdout);
    assert.equal(goodJson.ok, true);
    assert.equal(goodJson.warnings.length, 0, JSON.stringify(goodJson.warnings, null, 2));

    const bad = await runCli(['--url', `http://127.0.0.1:${port}/bad`, '--json']);
    assert.equal(bad.status, 1);
    const badJson = JSON.parse(bad.stdout);
    assert.equal(badJson.ok, false);
    assert.ok(badJson.errors.some((e) => e.rule === 'csp-missing'));

    const usage = await runCli(['--wat']);
    assert.equal(usage.status, 2);
    assert.match(usage.stderr, /unknown option/);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
