import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { auditUi } from '../scripts/audit-ui.mjs';

const script = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'scripts', 'audit-ui.mjs');
const tempDirs = [];
function tempDir(prefix) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}
function write(base, rel, content) {
  const p = path.join(base, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, content);
  return p;
}
test.after(() => { for (const d of tempDirs) fs.rmSync(d, { recursive: true, force: true }); });

function goodFixture() {
  const dir = tempDir('katachi-audit-good-');
  write(dir, 'index.html', `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Fixture</title>
  <link rel="stylesheet" href="/styles.css">
</head>
<body>
  <a class="skip" href="#main">Skip to content</a>
  <main id="main">
    <h1>Settings</h1>
    <form>
      <label for="name">Display name</label>
      <input id="name" name="name" autocomplete="name">
      <button type="submit">Save changes</button>
    </form>
    <img src="/photo.png" alt="Synthetic preview" width="640" height="360">
    <p><a href="/help">Read the setup guide</a></p>
  </main>
</body>
</html>`);
  write(dir, 'styles.css', `:root {
  --paper: #faf9f6;
  --ink: #1c1b19;
}
body { background: var(--paper); color: var(--ink); }
button:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }`);
  write(dir, 'app.js', `export function label(name) { return 'Save ' + name; }\n`);
  return dir;
}

function badFixture() {
  const dir = tempDir('katachi-audit-bad-');
  write(dir, 'index.html', `<!doctype html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter">
</head>
<body>
  <div id="dup">One</div><div id="dup">Two</div>
  <h1>Title</h1><h3>Skipped level</h3>
  <img src="/missing-alt.png">
  <button><svg aria-hidden="true"><path d="M0 0"></path></svg></button>
  <input placeholder="Email">
  <div onclick="run()">Clickable div</div>
  <button tabindex="1">Positive tabindex</button>
  <button aria-hidden="true">Hidden focusable</button>
  <a href="javascript:alert(1)">Bad link</a>
  <a href="/x" target="_blank">New window</a>
  <p><a href="/more">click here</a></p>
</body>
</html>`);
  write(dir, 'styles.css', `button { outline: none; }
.hero { height: 100vh; width: 600px; color: #fff; background: rgb(0, 0, 0); }`);
  write(dir, 'app.js', `const token = '${'ghp_' + 'abcdefghijklmnopqrstuvwxyz0123456789'}';
el.innerHTML = userInput;
eval(code);
document.write('<p>x</p>');
window.postMessage(data, '*');
`);
  return dir;
}

test('auditUi passes a clean synthetic fixture with no errors or warnings', () => {
  const result = auditUi({ root: goodFixture() });
  assert.equal(result.ok, true, JSON.stringify([...result.errors, ...result.warnings], null, 2));
  assert.equal(result.errorsCount, 0);
  assert.equal(result.warningsCount, 0, JSON.stringify(result.warnings, null, 2));
  assert.ok(result.filesScanned >= 3);
});

test('auditUi reports accessibility, responsive, performance, security and token tripwires', () => {
  const result = auditUi({ root: badFixture() });
  assert.equal(result.ok, false);
  const rules = new Set([...result.errors, ...result.warnings].map((x) => x.rule));
  for (const expected of [
    'html-lang', 'document-title', 'zoom-disabled', 'duplicate-id',
    'heading-order', 'img-alt', 'button-name', 'input-label', 'interactive-div',
    'positive-tabindex', 'aria-hidden-focusable', 'javascript-url', 'inline-event-handler',
    'remote-fonts', 'target-blank-rel', 'generic-link-text',
    'viewport-unit', 'fixed-wide-width', 'raw-color',
    'img-dimensions', 'unsafe-html', 'dynamic-code', 'document-write',
    'postmessage-wildcard', 'potential-secret'
  ]) assert.ok(rules.has(expected), `missing rule ${expected}; got ${[...rules].sort().join(', ')}`);
  // Categories filter isolates findings.
  const a11yOnly = auditUi({ root: badFixture(), categories: ['a11y'] });
  assert.ok(a11yOnly.errors.every((e) => e.category === 'a11y'));
  assert.ok(a11yOnly.warnings.every((w) => w.category === 'a11y'));
  assert.ok(a11yOnly.errors.some((e) => e.rule === 'img-alt'));
  assert.equal(a11yOnly.errors.some((e) => e.rule === 'dynamic-code'), false);
});

test('auditUi avoids false positives from comments, strings, valid markup and CSS/JS component blocks', () => {
  const dir = tempDir('katachi-audit-clean-edge-');
  write(dir, 'index.html', `<!doctype html>
<html lang="en"><head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>Edge fixture</title>
  <link rel="stylesheet" href="/styles.css">
  <script src="/app.js" defer></script>
  <style>.inline { color: var(--ink); }</style>
</head><body><main>
  <h1>Edge cases</h1>
  <button><span>Save</span><svg aria-hidden="true"><path d="M0 0"></path></svg></button>
  <div data-id="row-1">One</div><li data-id="row-1">Two</li>
  <div data-tabindex="1">Not a tabindex</div>
  <label for=email>Email</label><input id=email>
  <label>Wrapped <select><option>A</option></select></label>
  <textarea aria-label="Notes"></textarea>
  <input type="hidden" aria-hidden="true">
  <a aria-hidden="true" tabindex="-1">Skip target</a>
  <p style="color: var(--ink)">Token inline style</p>
  <a href="#add">Add</a>
</main>
<script>
  // eval(code); document.write('x');
  const doc = '<button onclick="run()">';
  const url = 'https://example.com/a//b';
</script>
</body></html>`);
  write(dir, 'styles.css', `/*
  @import url('https://fonts.googleapis.com/css?family=Inter');
  outline: none; height: 100vh; width: 600px; color: #fff; background: rgb(0,0,0);
*/
:root { --ink: #111111; }
body { color: var(--ink); }
button:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }`);
  write(dir, 'app.js', `// eval(code); comment only\nexport const html = '<button onclick="run()">';\nexport const colorText = '#fff';\n`);
  write(dir, 'Widget.svelte', `<script>\n  const colorText = '#fff';\n  const html = '<img data-alt="x">';\n</script>\n<a href="#add">Add item</a>\n<style>\n  /* outline: none; width: 600px; height: 100vh; color: #fff; */\n  .widget { color: var(--ink); }\n</style>\n`);
  write(dir, 'Widget.jsx', `// '#fff' comment\nconst label = '#add';\nexport function Widget() { return <input id="email" name="email" aria-label="Email" />; }\n`);
  const result = auditUi({ root: dir });
  assert.equal(result.ok, true, JSON.stringify(result.errors, null, 2));
  assert.equal(result.warningsCount, 0, JSON.stringify(result.warnings, null, 2));
});

test('auditUi catches inline script/style violations and edge-case missing checks', () => {
  const dir = tempDir('katachi-audit-edge-bad-');
  write(dir, 'index.html', `<!doctype html>
<html lang="en"><head>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Bad edge</title>
  <link href="https://fonts.googleapis.com/css2?family=Inter" rel="stylesheet">
  <link href="https://fonts.googleapis.com/css2?family=Other" rel="preload stylesheet">
  <meta content="default-src 'self'; script-src 'self' 'unsafe-inline'" http-equiv="Content-Security-Policy">
  <script src="/same-origin.js"></script>
  <script src="https://cdn.example/a.js"></script>
  <script src="http://localhost.evil.com/app.js"></script>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter');
    button { outline: none; }
    .hero { height: 100vh; width: 600px; color: #fff; }
  </style>
</head><body>
  <h1>Bad</h1>
  <textarea placeholder="Notes"></textarea>
  <img data-alt="x" src="/a.png">
  <img title="alt=x" src="/b.png">
  <script>
    eval(userInput);
    el.innerHTML = userInput;
    document.write('x');
    window.postMessage(data, '*');
  </script>
</body></html>`);
  write(dir, 'Form.jsx', `export function Form() { return <input id="email" name="email" />; }`);
  write(dir, 'Bad.svelte', `<button>Do</button>\n<style>\nbutton { outline: none; }\n.hero { height: 100vh; width: 500px; color: #fff; }\n@import url('https://fonts.googleapis.com/css2?family=Inter');\n</style>`);
  const result = auditUi({ root: dir });
  const rules = new Set([...result.errors, ...result.warnings].map((x) => x.rule));
  for (const expected of [
    'remote-fonts', 'weak-csp-meta', 'blocking-script', 'third-party-script-integrity',
    'mixed-content', 'remote-css-import', 'focus-outline', 'viewport-unit', 'fixed-wide-width', 'raw-color',
    'textarea-label', 'img-alt', 'dynamic-code', 'unsafe-html', 'document-write', 'postmessage-wildcard', 'input-label'
  ]) assert.ok(rules.has(expected), `missing rule ${expected}; got ${[...rules].sort().join(', ')}`);
});

test('auditUi CLI works through a symlink, supports JSON output and exit codes', () => {
  const dir = goodFixture();
  const bad = badFixture();
  const fakeSkill = tempDir('katachi-audit-link-');
  const link = path.join(fakeSkill, 'audit-ui.mjs');
  fs.symlinkSync(script, link);

  const goodRun = spawnSync(process.execPath, [link, '--root', dir, '--json'], { encoding: 'utf8' });
  assert.equal(goodRun.status, 0, goodRun.stderr);
  const parsed = JSON.parse(goodRun.stdout);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.errorsCount, 0);

  const badRun = spawnSync(process.execPath, [link, '--root', bad], { encoding: 'utf8' });
  assert.equal(badRun.status, 1);
  assert.match(badRun.stdout, /FAIL audit-ui/);

  const usage = spawnSync(process.execPath, [link, '--root'], { encoding: 'utf8' });
  assert.equal(usage.status, 2);
  assert.match(usage.stderr, /missing value/);

  const strict = spawnSync(process.execPath, [link, '--root', dir, '--categories', 'responsive', '--strict'], { encoding: 'utf8' });
  assert.equal(strict.status, 0, strict.stdout + strict.stderr);
});
