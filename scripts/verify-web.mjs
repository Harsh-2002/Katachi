#!/usr/bin/env node
/**
 * Browser verification for web UIs using an existing Playwright installation.
 * Optional axe-core integration when the package is resolvable.
 * No runtime dependencies are bundled; install Playwright in the target app or set
 * KATACHI_PLAYWRIGHT / --playwright to a Playwright module path.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DEFAULT_VIEWPORTS = ['320x568', '390x844', '768x1024', '1024x768', '1440x900'];

function parseArgs(argv) {
  const out = {
    url: null, paths: null, browsers: ['chromium', 'webkit'], viewports: DEFAULT_VIEWPORTS,
    themes: ['light', 'dark'], timeout: 15000, waitMs: 150, reducedMotion: 'no-preference',
    screenshots: null, json: false, strict: false, axe: true, playwright: null, help: false
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const need = () => {
      if (i + 1 >= argv.length || argv[i + 1].startsWith('--')) throw new Error(`missing value for ${a}`);
      return argv[++i];
    };
    if (a === '--url') out.url = need();
    else if (a.startsWith('--url=')) out.url = a.slice(6);
    else if (a === '--paths') out.paths = need().split(',').map((s) => s.trim()).filter(Boolean);
    else if (a.startsWith('--paths=')) out.paths = a.slice(8).split(',').map((s) => s.trim()).filter(Boolean);
    else if (a === '--browsers') out.browsers = need().split(',').map((s) => s.trim()).filter(Boolean);
    else if (a.startsWith('--browsers=')) out.browsers = a.slice(11).split(',').map((s) => s.trim()).filter(Boolean);
    else if (a === '--viewports') out.viewports = need().split(',').map((s) => s.trim()).filter(Boolean);
    else if (a.startsWith('--viewports=')) out.viewports = a.slice(12).split(',').map((s) => s.trim()).filter(Boolean);
    else if (a === '--themes') out.themes = need().split(',').map((s) => s.trim()).filter(Boolean);
    else if (a.startsWith('--themes=')) out.themes = a.slice(9).split(',').map((s) => s.trim()).filter(Boolean);
    else if (a === '--timeout') out.timeout = Number(need());
    else if (a === '--wait') out.waitMs = Number(need());
    else if (a === '--reduced-motion') out.reducedMotion = 'reduce';
    else if (a === '--screenshots') out.screenshots = need();
    else if (a === '--playwright') out.playwright = need();
    else if (a === '--no-axe') out.axe = false;
    else if (a === '--json') out.json = true;
    else if (a === '--strict') out.strict = true;
    else if (a === '--help' || a === '-h') out.help = true;
    else throw new Error(`unknown option: ${a}`);
  }
  if (out.help) return out;
  if (!out.url) throw new Error('--url is required');
  let parsed;
  try { parsed = new URL(out.url); } catch { throw new Error(`invalid --url: ${out.url}`); }
  if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('--url must be http(s)');
  if (!out.paths) out.paths = [parsed.pathname || '/'];
  for (const b of out.browsers) if (!['chromium', 'webkit', 'firefox'].includes(b)) throw new Error(`unsupported browser: ${b} (use chromium, webkit, firefox)`);
  for (const t of out.themes) if (!['light', 'dark'].includes(t)) throw new Error(`unsupported theme: ${t}`);
  out.viewports = out.viewports.map((v) => {
    const m = /^(\d+)x(\d+)$/.exec(v);
    if (!m) throw new Error(`invalid viewport: ${v} (use WIDTHxHEIGHT)`);
    return { label: v, width: Number(m[1]), height: Number(m[2]) };
  });
  if (!Number.isFinite(out.timeout) || out.timeout <= 0) throw new Error('--timeout must be > 0');
  if (!Number.isFinite(out.waitMs) || out.waitMs < 0) throw new Error('--wait must be >= 0');
  return out;
}

function resolveFromCwd(specifier, envBase) {
  const bases = [process.cwd(), envBase, path.dirname(fileURLToPath(import.meta.url)) + '/..'].filter(Boolean);
  for (const base of bases) {
    try {
      const req = createRequire(path.join(path.resolve(base), 'package.json'));
      return req.resolve(specifier);
    } catch { /* try next */ }
  }
  return null;
}

async function loadModule(explicit, envName, specifier) {
  const candidates = [];
  if (explicit) candidates.push(explicit);
  if (process.env[envName]) candidates.push(process.env[envName]);
  for (const c of candidates) {
    try {
      if (fs.existsSync(c)) {
        let file = c;
        if (fs.statSync(c).isDirectory()) {
          const pkgPath = path.join(c, 'package.json');
          let main = 'index.js';
          if (fs.existsSync(pkgPath)) {
            const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
            const exp = pkg.exports && (typeof pkg.exports === 'string' ? pkg.exports : pkg.exports['.']);
            if (typeof pkg.main === 'string') main = pkg.main;
            else if (typeof exp === 'string') main = exp;
          }
          file = path.join(c, main);
        }
        return await import(pathToFileURL(file).href);
      }
      const resolved = resolveFromCwd(c, null);
      if (resolved) return await import(pathToFileURL(resolved).href);
    } catch { /* try next */ }
  }
  try {
    const resolved = resolveFromCwd(specifier, null);
    if (resolved) return await import(pathToFileURL(resolved).href);
  } catch { /* ignore */ }
  return null;
}

async function loadPlaywright(explicit) {
  const mod = await loadModule(explicit, 'KATACHI_PLAYWRIGHT', 'playwright');
  if (!mod) {
    throw new Error('Playwright module not found. Install Playwright in the app (npm i -D playwright), or pass --playwright <path> / set KATACHI_PLAYWRIGHT to a Playwright module or package directory.');
  }
  return mod.chromium ? mod : (mod.default && mod.default.chromium ? mod.default : mod);
}

function resolveAxe() {
  try {
    const explicit = process.env.KATACHI_AXE_CORE;
    if (explicit && fs.existsSync(explicit)) return explicit;
    const resolved = resolveFromCwd('axe-core/axe.min.js', null);
    return resolved && fs.existsSync(resolved) ? resolved : null;
  } catch { return null; }
}

function fullUrl(base, p) {
  const u = new URL(base);
  if (/^https?:\/\//i.test(p)) return p;
  return new URL(p, u.origin).href;
}

function safeName(s) {
  return s.replace(/[^a-z0-9._-]+/gi, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'page';
}

async function inspectPage(page, axePath) {
  const data = await page.evaluate(() => {
    const visible = (el) => {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none';
    };
    const nameOf = (el) => {
      const aria = el.getAttribute('aria-label');
      if (aria && aria.trim()) return aria.trim();
      const labelledby = el.getAttribute('aria-labelledby');
      if (labelledby) {
        const text = labelledby.split(/\s+/).map((id) => document.getElementById(id)?.textContent || '').join(' ').trim();
        if (text) return text;
      }
      if ('labels' in el && el.labels && el.labels.length) {
        const text = [...el.labels].map((l) => l.textContent || '').join(' ').trim();
        if (text) return text;
      }
      const text = (el.innerText || el.textContent || '').trim();
      if (text) return text;
      return (el.getAttribute('title') || el.querySelector('img[alt]')?.getAttribute('alt') || '').trim();
    };
    const scrollWidth = document.documentElement.scrollWidth;
    const clientWidth = document.documentElement.clientWidth;
    const overflow = scrollWidth > clientWidth + 1;
    const offenders = [];
    if (overflow) {
      for (const el of document.querySelectorAll('body *')) {
        if (!visible(el)) continue;
        const r = el.getBoundingClientRect();
        if (r.right > window.innerWidth + 1 || r.left < -1) {
          const tag = el.tagName.toLowerCase();
          const id = el.id ? `#${el.id}` : '';
          offenders.push(`${tag}${id}`.slice(0, 80));
          if (offenders.length >= 6) break;
        }
      }
    }
    const imagesMissingAlt = [...document.querySelectorAll('img')].filter((el) => !el.hasAttribute('alt')).map((el) => (el.getAttribute('src') || 'img').slice(0, 80));
    const ids = new Map();
    const duplicates = [];
    for (const el of document.querySelectorAll('[id]')) {
      const id = el.id;
      if (!id) continue;
      if (ids.has(id)) duplicates.push(id);
      else ids.set(id, true);
    }
    const nameIssues = [];
    const targets = document.querySelectorAll('a[href], button, input:not([type="hidden"]), select, textarea, [role="button"], [tabindex]:not([tabindex="-1"])');
    const smallTargets = [];
    for (const el of targets) {
      if (!visible(el)) continue;
      const tag = el.tagName.toLowerCase();
      if (!nameOf(el)) nameIssues.push(`${tag}${el.id ? `#${el.id}` : ''}`);
      const r = el.getBoundingClientRect();
      if (r.width < 24 || r.height < 24) smallTargets.push(`${tag}${el.id ? `#${el.id}` : ''} ${Math.round(r.width)}x${Math.round(r.height)}`);
    }
    const headings = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map((h) => Number(h.tagName[1]));
    const headingJumps = [];
    for (let i = 1; i < headings.length; i++) if (headings[i] > headings[i - 1] + 1) headingJumps.push(`h${headings[i - 1]}→h${headings[i]}`);
    return {
      title: document.title,
      lang: document.documentElement.getAttribute('lang') || '',
      scrollWidth,
      clientWidth,
      innerWidth: window.innerWidth,
      horizOverflow: overflow,
      overflowOffenders: offenders,
      visibleMain: [...document.querySelectorAll('main')].filter(visible).length,
      h1Count: headings.filter((h) => h === 1).length,
      headingJumps,
      imagesMissingAlt,
      duplicateIds: [...new Set(duplicates)],
      nameIssues: [...new Set(nameIssues)],
      smallTargets: [...new Set(smallTargets)].slice(0, 10),
      interactions: targets.length
    };
  });
  let axe = null;
  if (axePath) {
    try {
      await page.addScriptTag({ path: axePath });
      axe = await page.evaluate(async () => {
        const result = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } });
        return result.violations.map((v) => ({
          id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length,
          targets: v.nodes.slice(0, 3).map((n) => n.target.join(' '))
        }));
      });
    } catch (error) {
      axe = { error: String(error.message || error).slice(0, 300) };
    }
  }
  return { data, axe };
}

async function runCheck(args, report) {
  const pw = await loadPlaywright(args.playwright);
  const axePath = args.axe ? resolveAxe() : null;
  if (args.axe && !axePath) report.warnings.push({ rule: 'axe-unavailable', message: 'axe-core not found; continue without automated WCAG scanning' });
  if (axePath) report.info.push({ rule: 'axe-enabled', message: 'axe-core loaded from resolved package' });
  if (args.screenshots) fs.mkdirSync(args.screenshots, { recursive: true });

  for (const browserName of args.browsers) {
    const browserType = pw[browserName];
    if (!browserType) { report.errors.push({ rule: 'browser-missing', message: `Playwright has no browser type "${browserName}"` }); continue; }
    let browser;
    try { browser = await browserType.launch({ headless: true }); }
    catch (error) {
      report.errors.push({ rule: 'browser-launch', message: `${browserName}: ${String(error.message || error).split('\n')[0].slice(0, 260)}` });
      continue;
    }
    let version = 'unknown';
    try { version = String(await browser.version()); } catch { /* version unavailable */ }
    report.info.push({ rule: 'browser', message: `${browserName} launched (${version})` });
    try {
      for (const p of args.paths) {
        for (const theme of args.themes) {
          for (const vp of args.viewports) {
            const tag = `${browserName}/${safeName(p)}/${theme}/${vp.label}`;
            let context;
            try {
              context = await browser.newContext({
                viewport: { width: vp.width, height: vp.height },
                colorScheme: theme,
                reducedMotion: args.reducedMotion,
                hasTouch: vp.width <= 768,
                bypassCSP: Boolean(axePath)
              });
            } catch (error) {
              report.errors.push({ rule: 'context', message: `${tag}: ${String(error.message || error).slice(0, 200)}` });
              continue;
            }
            const page = await context.newPage();
            const consoleErrors = [];
            const pageErrors = [];
            page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text().slice(0, 300)); });
            page.on('pageerror', (error) => pageErrors.push(String(error.message || error).slice(0, 300)));
            let response;
            let inspected = null;
            let navError = null;
            try {
              response = await page.goto(fullUrl(args.url, p), { waitUntil: 'domcontentloaded', timeout: args.timeout });
              if (args.waitMs) await page.waitForTimeout(args.waitMs);
              inspected = await inspectPage(page, axePath);
            } catch (error) {
              navError = String(error.message || error).split('\n')[0].slice(0, 300);
            }
            if (args.screenshots) {
              try {
                const shot = path.join(args.screenshots, `${safeName(browserName)}-${safeName(p)}-${theme}-${vp.label}.png`);
                await page.screenshot({ path: shot, fullPage: true });
                report.screenshots.push(shot);
              } catch { /* ignore screenshot failure */ }
            }
            const findings = { errors: [], warnings: [] };
            if (navError) findings.errors.push({ rule: 'navigation', message: navError });
            const status = response ? response.status() : null;
            if (status !== null && status >= 400) findings.errors.push({ rule: 'http-status', message: `HTTP ${status}` });
            if (consoleErrors.length) findings.errors.push({ rule: 'console-error', message: consoleErrors.slice(0, 3).join(' | ') });
            if (pageErrors.length) findings.errors.push({ rule: 'page-error', message: pageErrors.slice(0, 3).join(' | ') });
            if (inspected) {
              const d = inspected.data;
              if (!d.lang) findings.errors.push({ rule: 'html-lang', message: 'html element has no lang' });
              if (!d.title.trim()) findings.warnings.push({ rule: 'document-title', message: 'empty document title' });
              if (d.horizOverflow) findings.errors.push({ rule: 'horizontal-overflow', message: `scrollWidth ${d.scrollWidth} > clientWidth ${d.clientWidth}` + (d.overflowOffenders.length ? ` (${d.overflowOffenders.join(', ')})` : '') });
              if (d.visibleMain !== 1) findings.errors.push({ rule: 'main-landmark', message: `visible <main> count is ${d.visibleMain}` });
              if (d.h1Count !== 1) findings.warnings.push({ rule: 'h1-count', message: `h1 count is ${d.h1Count}` });
              if (d.headingJumps.length) findings.warnings.push({ rule: 'heading-order', message: `heading level jumps: ${d.headingJumps.join(', ')}` });
              if (d.imagesMissingAlt.length) findings.errors.push({ rule: 'img-alt', message: `images missing alt: ${d.imagesMissingAlt.join(', ')}` });
              if (d.duplicateIds.length) findings.errors.push({ rule: 'duplicate-id', message: `duplicate ids: ${d.duplicateIds.join(', ')}` });
              if (d.nameIssues.length) findings.errors.push({ rule: 'accessible-name', message: `interactive elements without accessible names: ${d.nameIssues.join(', ')}` });
              if (d.smallTargets.length) findings.warnings.push({ rule: 'small-target', message: `targets under 24 CSS px (check WCAG 2.5.8 exceptions/spacing): ${d.smallTargets.join('; ')}` });
              if (inspected.axe && Array.isArray(inspected.axe)) {
                for (const v of inspected.axe) {
                  const target = v.impact === 'critical' || v.impact === 'serious' ? findings.errors : findings.warnings;
                  target.push({ rule: `axe:${v.id}`, message: `${v.help} (${v.nodes} node(s): ${v.targets.join(', ')})` });
                }
              } else if (inspected.axe?.error) {
                findings.warnings.push({ rule: 'axe-error', message: inspected.axe.error });
              }
            }
            const run = { tag, browser: browserName, path: p, theme, viewport: vp.label, status, ...findings };
            report.runs.push(run);
            for (const e of findings.errors) report.errors.push({ rule: e.rule, message: `${tag}: ${e.message}` });
            for (const w of findings.warnings) report.warnings.push({ rule: w.rule, message: `${tag}: ${w.message}` });
            await page.close().catch(() => {});
            await context.close().catch(() => {});
          }
        }
      }
    } finally {
      await browser.close().catch(() => {});
    }
  }
}

function printResult(result) {
  console.log(`${result.ok ? 'PASS' : 'FAIL'} verify-web: ${result.runs.length} browser runs — ${result.errors.length} errors, ${result.warnings.length} warnings`);
  for (const e of result.errors.slice(0, 80)) console.log(`  ERROR [${e.rule}] ${e.message}`);
  for (const w of result.warnings.slice(0, 40)) console.log(`  WARN  [${w.rule}] ${w.message}`);
  for (const i of result.info.slice(0, 10)) console.log(`  INFO  [${i.rule}] ${i.message}`);
  if (result.errors.length > 80) console.log(`  … ${result.errors.length - 80} more errors (use --json)`);
  if (result.warnings.length > 40) console.log(`  … ${result.warnings.length - 40} more warnings (use --json)`);
}

async function main(argv = process.argv.slice(2)) {
  let args;
  try { args = parseArgs(argv); }
  catch (error) {
    console.error(`verify-web: ${error.message}`);
    console.error('Usage: node scripts/verify-web.mjs --url <url> [--paths /,/settings] [--browsers chromium,webkit] [--viewports 320x568,390x844,768x1024,1024x768,1440x900] [--themes light,dark] [--reduced-motion] [--screenshots dir] [--no-axe] [--strict] [--json]');
    process.exitCode = 2;
    return;
  }
  if (args.help) {
    console.log('Usage: node scripts/verify-web.mjs --url <url> [options]\n\nChecks horizontal overflow, main/heading structure, duplicate IDs, labels/names, image alt, target sizes, console/page errors, optional axe-core WCAG rules across browsers/viewports/themes. Requires an existing Playwright installation (npm i -D playwright, --playwright, or KATACHI_PLAYWRIGHT). Optional axe-core via app dependency or KATACHI_AXE_CORE.');
    return;
  }
  const report = { ok: false, url: args.url, runs: [], errors: [], warnings: [], info: [], screenshots: [], startedAt: new Date().toISOString() };
  try { await runCheck(args, report); }
  catch (error) { report.errors.push({ rule: 'setup', message: String(error.message || error).slice(0, 500) }); }
  report.ok = report.errors.length === 0 && (!args.strict || report.warnings.length === 0);
  if (args.json) console.log(JSON.stringify(report, null, 2));
  else printResult(report);
  process.exitCode = report.ok ? 0 : 1;
}

const isMain = (() => {
  if (!process.argv[1]) return false;
  try { return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); }
  catch { return path.resolve(process.argv[1]) === fileURLToPath(import.meta.url); }
})();
if (isMain) main();
