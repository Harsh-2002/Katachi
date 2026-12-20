#!/usr/bin/env node
/**
 * Fetch a URL and audit security headers/CSP/cookies (zero dependencies).
 * Static header checks are not a penetration test.
 */
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

function parseCsp(value) {
  const directives = new Map();
  for (const part of String(value || '').split(';')) {
    const tokens = part.trim().split(/\s+/).filter(Boolean);
    if (!tokens.length) continue;
    const name = tokens.shift().toLowerCase();
    if (!directives.has(name)) directives.set(name, tokens.map((t) => t.toLowerCase()));
  }
  return directives;
}

function hostOf(url) {
  try { return new URL(url).hostname.toLowerCase(); } catch { return ''; }
}

export function auditHeaders({ url, headers = {}, setCookies = [] }) {
  const errors = [];
  const warnings = [];
  const info = [];
  const add = (severity, rule, message) => (severity === 'error' ? errors : severity === 'warning' ? warnings : info).push({ rule, message });
  const h = {};
  for (const [k, v] of Object.entries(headers || {})) h[k.toLowerCase()] = Array.isArray(v) ? v.join(', ') : String(v ?? '');
  const parsedUrl = (() => { try { return new URL(url); } catch { return null; } })();
  const localhost = ['localhost', '127.0.0.1', '::1'].includes(hostOf(url));
  if (!parsedUrl) add('error', 'url', `invalid URL: ${url}`);
  if (parsedUrl && parsedUrl.protocol === 'http:') {
    if (localhost) add('info', 'http-local', 'HTTP localhost is acceptable for development only; verify production over HTTPS');
    else add('error', 'https', 'URL is not HTTPS; production apps must use HTTPS');
  }

  const cspHeader = h['content-security-policy'] || '';
  if (!cspHeader) {
    if (h['content-security-policy-report-only']) add('warning', 'csp-report-only', 'CSP is report-only; no enforcing policy found');
    else add('error', 'csp-missing', 'missing Content-Security-Policy header');
  } else {
    const csp = parseCsp(cspHeader);
    const fallback = csp.get('default-src') || [];
    const script = csp.get('script-src') || fallback;
    if (!csp.has('script-src') && !csp.has('default-src')) add('error', 'csp-script-src', 'CSP has neither script-src nor default-src');
    if (script.some((t) => t === "'unsafe-inline'" || t === "'unsafe-eval'" || t === '*' || t === 'http:' || t === 'https:')) add('error', 'csp-weak-script', 'script-src allows unsafe-inline/unsafe-eval or wildcard schemes');
    const objectSrc = csp.get('object-src') || fallback;
    if (!objectSrc.includes("'none'")) add('warning', 'csp-object-src', "object-src (or default-src) should be 'none'");
    const baseUri = csp.get('base-uri');
    if (!baseUri || !(baseUri.includes("'none'") || baseUri.includes("'self'"))) add('warning', 'csp-base-uri', "base-uri should be 'none' or 'self'");
    const frameAncestors = csp.get('frame-ancestors');
    if (!frameAncestors) add('warning', 'csp-frame-ancestors', 'frame-ancestors is missing (clickjacking protection)');
    else if (frameAncestors.includes('*') || frameAncestors.includes('http:') || frameAncestors.includes('https:')) add('error', 'csp-frame-ancestors', 'frame-ancestors uses a wildcard/insecure scheme');
    const formAction = csp.get('form-action');
    if (!formAction) add('warning', 'csp-form-action', 'form-action is missing');
    else if (formAction.some((t) => t === '*' || t === 'http:' || t === 'https:')) add('error', 'csp-form-action', 'form-action allows wildcard/insecure schemes');
    const style = csp.get('style-src') || fallback;
    if (style.includes("'unsafe-inline'")) add('warning', 'csp-style-inline', "style-src allows 'unsafe-inline'");
    if ((csp.get('img-src') || fallback).includes('*')) add('warning', 'csp-img-wildcard', 'img-src allows any origin (*)');
    if ((csp.get('connect-src') || fallback).some((t) => t === '*' || t === 'http:')) add('warning', 'csp-connect-wildcard', 'connect-src allows wildcard/insecure origins');
    if ((csp.get('worker-src') || []).some((t) => t === '*' || t === 'data:' || t === 'blob:')) add('warning', 'csp-worker-src', 'worker-src allows wildcard/data/blob workers');
  }

  if ((h['x-content-type-options'] || '').toLowerCase() !== 'nosniff') add('error', 'nosniff', 'X-Content-Type-Options: nosniff is missing');
  const referrer = (h['referrer-policy'] || '').toLowerCase();
  if (!referrer) add('warning', 'referrer-policy', 'Referrer-Policy header is missing');
  else if (!/[;,\s]*(?:no-referrer|strict-origin-when-cross-origin|strict-origin|same-origin)(?:[;,\s]|$)/i.test(` ${referrer} `)) add('warning', 'referrer-policy', `weak or unsupported Referrer-Policy: ${referrer}`);
  if (!h['permissions-policy']) add('warning', 'permissions-policy', 'Permissions-Policy header is missing');
  if (parsedUrl?.protocol === 'https:') {
    const hsts = h['strict-transport-security'] || '';
    const maxAge = /max-age=(\d+)/i.exec(hsts);
    if (!hsts) add('error', 'hsts', 'Strict-Transport-Security is missing on HTTPS');
    else if (!maxAge || Number(maxAge[1]) < 15552000) add('error', 'hsts', 'HSTS max-age should be at least 15552000 seconds (180 days)');
  }
  const coop = (h['cross-origin-opener-policy'] || '').toLowerCase();
  if (!coop) add('warning', 'coop', 'Cross-Origin-Opener-Policy header is missing');
  else if (!['same-origin', 'same-origin-allow-popups', 'unsafe-none'].includes(coop)) add('warning', 'coop', `unexpected COOP value: ${coop}`);
  const corp = (h['cross-origin-resource-policy'] || '').toLowerCase();
  if (corp && !['same-origin', 'same-site', 'cross-origin'].includes(corp)) add('warning', 'corp', `unexpected CORP value: ${corp}`);

  for (const raw of Array.isArray(setCookies) ? setCookies : []) {
    const cookie = String(raw);
    const name = cookie.split('=')[0].trim() || 'cookie';
    const lower = cookie.toLowerCase();
    if (!/;\s*secure\b/.test(lower) && parsedUrl?.protocol === 'https:') add('error', 'cookie-secure', `cookie "${name}" lacks Secure`);
    if (!/;\s*httponly\b/.test(lower)) add('warning', 'cookie-httponly', `cookie "${name}" lacks HttpOnly (required for session cookies; verify non-session cookies)`);
    if (!/;\s*samesite=(lax|strict)\b/.test(lower)) {
      if (/;\s*samesite=none\b/.test(lower) && !/;\s*secure\b/.test(lower)) add('error', 'cookie-samesite', `cookie "${name}" has SameSite=None without Secure`);
      else if (/;\s*samesite=none\b/.test(lower)) add('warning', 'cookie-samesite', `cookie "${name}" uses SameSite=None (cross-site); prefer Lax/Strict where possible`);
      else add('warning', 'cookie-samesite', `cookie "${name}" lacks SameSite=Lax/Strict`);
    }
  }
  info.push({ rule: 'scope', message: 'Header checks are static hygiene only; verify CSP/behavior in real browsers and review auth/CSRF/upload flows manually.' });
  return { ok: errors.length === 0, url, status: null, errors, warnings, info };
}

function parseArgs(argv) {
  const out = { url: null, json: false, strict: false, timeoutMs: 15000, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const need = () => {
      if (i + 1 >= argv.length || argv[i + 1].startsWith('--')) throw new Error(`missing value for ${a}`);
      return argv[++i];
    };
    if (a === '--url') out.url = need();
    else if (a.startsWith('--url=')) out.url = a.slice(6);
    else if (a === '--json') out.json = true;
    else if (a === '--strict') out.strict = true;
    else if (a === '--timeout') out.timeoutMs = Number(need());
    else if (a === '--help' || a === '-h') out.help = true;
    else throw new Error(`unknown option: ${a}`);
  }
  if (out.help) return out;
  if (!out.url) throw new Error('--url is required');
  let u;
  try { u = new URL(out.url); } catch { throw new Error('invalid --url'); }
  if (!['http:', 'https:'].includes(u.protocol)) throw new Error('--url must be http(s)');
  if (!Number.isFinite(out.timeoutMs) || out.timeoutMs <= 0) throw new Error('--timeout must be > 0');
  return out;
}

function printResult(result) {
  console.log(`${result.ok ? 'PASS' : 'FAIL'} check-headers: ${result.url}${result.status ? ` (HTTP ${result.status})` : ''} — ${result.errors.length} errors, ${result.warnings.length} warnings`);
  for (const e of result.errors) console.log(`  ERROR [${e.rule}] ${e.message}`);
  for (const w of result.warnings) console.log(`  WARN  [${w.rule}] ${w.message}`);
  for (const i of result.info) console.log(`  INFO  [${i.rule}] ${i.message}`);
}

async function main(argv = process.argv.slice(2)) {
  let args;
  try { args = parseArgs(argv); }
  catch (error) {
    console.error(`check-headers: ${error.message}`);
    console.error('Usage: node scripts/check-headers.mjs --url <url> [--json] [--strict] [--timeout ms]');
    process.exitCode = 2;
    return;
  }
  if (args.help) { console.log('Usage: node scripts/check-headers.mjs --url <url> [--json] [--strict] [--timeout ms]'); return; }
  let response;
  try {
    response = await fetch(args.url, { redirect: 'follow', signal: AbortSignal.timeout(args.timeoutMs) });
  } catch (error) {
    const result = { ok: false, url: args.url, status: null, errors: [{ rule: 'fetch', message: String(error.message || error).slice(0, 300) }], warnings: [], info: [] };
    if (args.json) console.log(JSON.stringify(result, null, 2)); else printResult(result);
    process.exitCode = 1;
    return;
  }
  const headers = {};
  response.headers.forEach((v, k) => { if (k !== 'set-cookie') headers[k] = v; });
  const setCookies = typeof response.headers.getSetCookie === 'function' ? response.headers.getSetCookie() : (response.headers.get('set-cookie') ? [response.headers.get('set-cookie')] : []);
  try { await response.body?.cancel(); } catch { /* ignore */ }
  const result = auditHeaders({ url: response.url || args.url, headers, setCookies });
  result.status = response.status;
  const failed = !result.ok || (args.strict && result.warnings.length > 0);
  if (args.json) console.log(JSON.stringify(result, null, 2)); else printResult(result);
  process.exitCode = failed ? 1 : 0;
}

const isMain = (() => {
  if (!process.argv[1]) return false;
  try { return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); }
  catch { return path.resolve(process.argv[1]) === fileURLToPath(import.meta.url); }
})();
if (isMain) main();
