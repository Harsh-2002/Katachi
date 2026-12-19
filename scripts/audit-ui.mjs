#!/usr/bin/env node
/**
 * Katachi static UI audit — zero-dependency tripwire for accessibility,
 * responsive, performance, security and token hygiene risks.
 * Static heuristics only; pair with real browser/axe/manual verification.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { lexJs } from './check-pwa.mjs';

export const CATEGORIES = ['a11y', 'responsive', 'perf', 'security', 'tokens'];
const DEFAULT_IGNORE_DIRS = new Set([
  '.git', 'node_modules', 'dist', 'build', 'target', '.svelte-kit', 'coverage',
  'test-results', 'playwright-report', '.next', '.nuxt', '.output', 'vendor',
  '.cache', '.turbo', 'out', '.venv', 'venv'
]);
const DEFAULT_IGNORE_FILES = [
  /\.min\.(?:js|css)$/i, /\.map$/i, /\.d\.ts$/i,
  /(?:^|\/)(?:package-lock\.json|pnpm-lock\.yaml|yarn\.lock)$/i
];
const SCAN_EXTS = new Set(['.html', '.htm', '.css', '.js', '.mjs', '.cjs', '.jsx', '.ts', '.tsx', '.svelte', '.vue']);
const COMPONENT_EXTS = new Set(['.jsx', '.tsx', '.svelte', '.vue']);
const TOKEN_FILE_RE = /(?:^|[\\/])(?:tokens?|theme|themes|design-tokens?|variables)[^\\/]*\.css$/i;
const SECRET_PATTERNS = [
  /ghp_[A-Za-z0-9]{30,}/,
  /AIza[0-9A-Za-z_-]{30,}/,
  /AKIA[0-9A-Z]{16}/,
  /-----BEGIN (?:RSA |EC |OPENSSH |DSA |ENCRYPTED |PGP )?PRIVATE KEY(?: BLOCK)?-----/,
  /\bsk-(?:proj-)?[A-Za-z0-9_-]{20,}\b/,
  /xox[baprs]-[A-Za-z0-9-]{10,}/
];
const LITERAL_COLOR_RE = /#[0-9a-fA-F]{3,8}\b|\brgba?\([^)]*\)|\bhsla?\([^)]*\)|\boklch\([^)]*\)|\boklab\([^)]*\)/;

function parseArgs(argv) {
  const out = { root: process.cwd(), format: 'text', categories: [...CATEGORIES], ignore: [], includeTests: false, strict: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const need = () => {
      if (i + 1 >= argv.length || argv[i + 1].startsWith('--')) throw new Error(`missing value for ${a}`);
      return argv[++i];
    };
    if (a === '--root') out.root = need();
    else if (a.startsWith('--root=')) out.root = a.slice(7);
    else if (a === '--format') out.format = need();
    else if (a.startsWith('--format=')) out.format = a.slice(9);
    else if (a === '--json') out.format = 'json';
    else if (a === '--categories') out.categories = need().split(',').map((s) => s.trim()).filter(Boolean);
    else if (a.startsWith('--categories=')) out.categories = a.slice(13).split(',').map((s) => s.trim()).filter(Boolean);
    else if (a === '--ignore') out.ignore.push(need());
    else if (a.startsWith('--ignore=')) out.ignore.push(a.slice(9));
    else if (a === '--include-tests') out.includeTests = true;
    else if (a === '--strict') out.strict = true;
    else if (a === '--help' || a === '-h') out.help = true;
    else throw new Error(`unknown option: ${a}`);
  }
  if (!['text', 'json'].includes(out.format)) throw new Error('--format must be text or json');
  for (const c of out.categories) if (!CATEGORIES.includes(c)) throw new Error(`unknown category: ${c}`);
  if (!out.categories.length) throw new Error('at least one category is required');
  return out;
}

function lineAt(text, index) {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i++) if (text.charCodeAt(i) === 10) line++;
  return line;
}

function isIgnoredFile(rel, includeTests) {
  if (DEFAULT_IGNORE_FILES.some((re) => re.test(rel))) return true;
  if (!includeTests && /(?:^|\/)(?:tests?|__tests__|fixtures?|spec|specs)\//i.test(rel)) return true;
  if (!includeTests && /\.(?:test|spec)\.[cm]?[jt]sx?$/i.test(rel)) return true;
  return false;
}

function walk(dir, base, opts, out) {
  let entries = [];
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    const rel = path.relative(base, full).split(path.sep).join('/');
    if (opts.ignore.some((p) => rel === p || rel.startsWith(`${p.replace(/\/$/, '')}/`))) continue;
    if (entry.isDirectory()) {
      if (DEFAULT_IGNORE_DIRS.has(entry.name)) continue;
      walk(full, base, opts, out);
    } else if (entry.isFile() || entry.isSymbolicLink()) {
      if (isIgnoredFile(rel, opts.includeTests)) continue;
      const ext = path.extname(entry.name).toLowerCase();
      if (!SCAN_EXTS.has(ext)) continue;
      try {
        const stat = fs.statSync(full);
        if (!stat.isFile() || stat.size > 2 * 1024 * 1024) continue;
        out.push({ full, rel, ext, text: fs.readFileSync(full, 'utf8') });
      } catch { /* skip */ }
    }
  }
}

function blankPreserveNewlines(m) { return m.replace(/[^\n\r]/g, ' '); }
function stripHtmlComments(text) { return text.replace(/<!--[\s\S]*?-->/g, blankPreserveNewlines); }
function stripCssComments(text) { return text.replace(/\/\*[\s\S]*?\*\//g, blankPreserveNewlines); }

function stripTagsAndEntities(inner) {
  return inner
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function parseAttrs(attrText) {
  const map = new Map();
  const re = /([A-Za-z_:][-A-Za-z0-9_:.]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  for (const m of attrText.matchAll(re)) {
    map.set(m[1].toLowerCase(), m[2] ?? m[3] ?? m[4] ?? '');
  }
  return map;
}

function attrValue(map, name) {
  return map.has(name.toLowerCase()) ? map.get(name.toLowerCase()) : null;
}

function hasAttr(map, name) { return map.has(name.toLowerCase()); }

function scanOpenTags(text, tagName) {
  const re = new RegExp(`<${tagName}\\b((?:"[^"]*"|'[^']*'|[^'">])*)>`, 'gi');
  return [...text.matchAll(re)].map((m) => ({ attrs: parseAttrs(m[1] || ''), index: m.index || 0, rawAttrs: m[1] || '' }));
}

function extractPairs(text, tagName) {
  const re = new RegExp(`<${tagName}\\b((?:"[^"]*"|'[^']*'|[^'">])*)>([\\s\\S]*?)<\\/${tagName}>`, 'gi');
  return [...text.matchAll(re)].map((m) => ({ attrs: parseAttrs(m[1] || ''), inner: m[2] || '', index: m.index || 0 }));
}

function isLocalhost(url) {
  try {
    const u = new URL(url, 'https://example.invalid/');
    return ['localhost', '127.0.0.1', '::1'].includes(u.hostname.toLowerCase());
  } catch { return false; }
}

function isRemoteFontUrl(url) {
  if (!url) return false;
  return /^(?:https?:)?\/\/(?:fonts\.googleapis\.com|fonts\.gstatic\.com|use\.typekit\.net|fonts\.adobe\.com|fonts\.bunny\.net|fonts\.cdnfonts\.com)\b/i.test(url.trim());
}

function findLabels(markup) {
  const byFor = new Map();
  for (const lab of scanOpenTags(markup, 'label')) {
    const id = attrValue(lab.attrs, 'for');
    if (id) byFor.set(id, true);
  }
  return byFor;
}

function isWrappedInLabel(markup, index) {
  const before = markup.slice(0, index);
  const lastOpen = Math.max(before.lastIndexOf('<label'), before.lastIndexOf('<LABEL'));
  const lastClose = Math.max(before.lastIndexOf('</label>'), before.lastIndexOf('</LABEL>'));
  if (lastOpen < 0) return false;
  if (lastClose < lastOpen && /<label\b[^>]*>/i.test(before.slice(lastOpen))) return true;
  // Look for an unclosed label within the last ~500 chars (handles nested markup without earlier closes).
  const recent = before.slice(Math.max(0, before.length - 500));
  const openIdx = recent.lastIndexOf('<label');
  const closeIdx = recent.lastIndexOf('</label>');
  return openIdx >= 0 && closeIdx < openIdx;
}

function hasAccessibleName(attrs, innerText) {
  if (hasAttr(attrs, 'aria-label') || hasAttr(attrs, 'aria-labelledby') || hasAttr(attrs, 'title')) return true;
  return innerText.length > 0;
}

function auditMarkup(text, file, add, { fullDoc = false } = {}) {
  const clean = stripHtmlComments(text);
  // Keep script/style tags for specialized checks but blank their bodies for markup attribute checks.
  const markup = clean
    .replace(/(<script\b[^>]*>)[\s\S]*?(<\/script>)/gi, (m, a, b) => `${a}${' '.repeat(Math.max(0, m.length - a.length - b.length))}${b}`)
    .replace(/(<style\b[^>]*>)[\s\S]*?(<\/style>)/gi, (m, a, b) => `${a}${' '.repeat(Math.max(0, m.length - a.length - b.length))}${b}`);

  if (fullDoc) {
    const htmlTag = scanOpenTags(markup, 'html')[0];
    if (!htmlTag || !hasAttr(htmlTag.attrs, 'lang')) add('error', 'a11y', 'html-lang', file, 1, 'root <html> is missing a lang attribute');
    if (!/<title[^>]*>[\s\S]*?[A-Za-z0-9][\s\S]*?<\/title>/i.test(clean)) add('error', 'a11y', 'document-title', file, 1, 'document is missing a non-empty <title>');
    const metas = scanOpenTags(markup, 'meta');
    const vp = metas.find((m) => (attrValue(m.attrs, 'name') || '').toLowerCase() === 'viewport');
    if (!vp) add('warning', 'a11y', 'viewport-meta', file, 1, 'missing viewport meta tag');
    else {
      const content = attrValue(vp.attrs, 'content') || '';
      if (/user-scalable\s*=\s*no|maximum-scale\s*=\s*1(?:\.0+)?\b/i.test(content)) add('error', 'a11y', 'zoom-disabled', file, lineAt(text, vp.index), 'viewport disables user zoom (user-scalable=no / maximum-scale=1)');
    }
    if (!/<main\b/i.test(markup)) add('warning', 'a11y', 'main-landmark', file, 1, 'no <main> landmark found');
  }

  // Images: alt + dimensions + lazy.
  const imgs = scanOpenTags(markup, 'img');
  for (const img of imgs) {
    if (!hasAttr(img.attrs, 'alt')) add('error', 'a11y', 'img-alt', file, lineAt(text, img.index), '<img> is missing an alt attribute');
    if (fullDoc && !hasAttr(img.attrs, 'width') && !hasAttr(img.attrs, 'height') && !/aspect-ratio\s*:/i.test(attrValue(img.attrs, 'style') || '')) {
      add('warning', 'perf', 'img-dimensions', file, lineAt(text, img.index), '<img> has no width/height (layout-shift risk)');
    }
  }
  if (fullDoc && imgs.length >= 4 && !imgs.some((i) => (attrValue(i.attrs, 'loading') || '').toLowerCase() === 'lazy')) add('warning', 'perf', 'lazy-images', file, 1, 'multiple images and none use loading="lazy"');

  // Buttons and links.
  for (const btn of extractPairs(markup, 'button')) {
    if (!hasAccessibleName(btn.attrs, stripTagsAndEntities(btn.inner))) add('error', 'a11y', 'button-name', file, lineAt(text, btn.index), '<button> has no visible text or accessible name');
  }
  for (const link of extractPairs(markup, 'a')) {
    if (!hasAttr(link.attrs, 'href')) continue;
    const text = stripTagsAndEntities(link.inner);
    if (!hasAccessibleName(link.attrs, text)) add('error', 'a11y', 'link-name', file, lineAt(text, link.index), '<a> has no text or accessible name');
    else if (/^(?:click here|here|read more|learn more|more)$/i.test(text)) add('warning', 'a11y', 'generic-link-text', file, lineAt(text, link.index), `link text "${text}" is not descriptive`);
    const href = attrValue(link.attrs, 'href') || '';
    if (/^\s*javascript:/i.test(href)) add('error', 'security', 'javascript-url', file, lineAt(text, link.index), 'javascript: URL in href');
    if (/^http:\/\//i.test(href) && !isLocalhost(href)) add('warning', 'security', 'mixed-content', file, lineAt(text, link.index), 'link uses insecure http://');
    const target = (attrValue(link.attrs, 'target') || '').toLowerCase();
    if (target === '_blank') {
      const rel = (attrValue(link.attrs, 'rel') || '').toLowerCase();
      if (!/\b(?:noopener|noreferrer)\b/.test(rel)) add('warning', 'security', 'target-blank-rel', file, lineAt(text, link.index), 'target="_blank" without rel="noopener noreferrer"');
    }
  }

  // Inputs/selects/textareas.
  const labelFors = findLabels(markup);
  for (const input of scanOpenTags(markup, 'input')) {
    const type = (attrValue(input.attrs, 'type') || 'text').toLowerCase();
    if (['hidden', 'submit', 'button', 'reset', 'image'].includes(type)) continue;
    if (hasAttr(input.attrs, 'aria-label') || hasAttr(input.attrs, 'aria-labelledby') || hasAttr(input.attrs, 'title')) continue;
    const id = attrValue(input.attrs, 'id');
    if (id && labelFors.has(id)) continue;
    if (isWrappedInLabel(markup, input.index)) continue;
    const placeholder = attrValue(input.attrs, 'placeholder');
    add('error', 'a11y', 'input-label', file, lineAt(text, input.index), placeholder ? `<input> relies on placeholder "${placeholder}" instead of a visible label` : '<input> has no visible/associated label');
  }
  for (const field of [...scanOpenTags(markup, 'select'), ...scanOpenTags(markup, 'textarea')]) {
    const tag = markup.slice(field.index, field.index + 9).toLowerCase().startsWith('<textarea') ? 'textarea' : 'select';
    if (hasAttr(field.attrs, 'aria-label') || hasAttr(field.attrs, 'aria-labelledby') || hasAttr(field.attrs, 'title')) continue;
    const id = attrValue(field.attrs, 'id');
    if (id && labelFors.has(id)) continue;
    if (isWrappedInLabel(markup, field.index)) continue;
    add('error', 'a11y', `${tag}-label`, file, lineAt(text, field.index), `<${tag}> has no visible/associated label`);
  }

  // Headings and IDs.
  const headings = [];
  const headingRe = /<h([1-6])\b([^>]*)>([\s\S]*?)<\/h\1>/gi;
  for (const m of markup.matchAll(headingRe)) {
    headings.push({ level: Number(m[1]), index: m.index || 0, inner: m[3] || '' });
  }
  if (headings.length) {
    if (fullDoc) {
      const h1s = headings.filter((h) => h.level === 1);
      if (!h1s.length) add('warning', 'a11y', 'heading-h1', file, 1, 'document has headings but no <h1>');
      if (h1s.length > 1) add('warning', 'a11y', 'heading-h1', file, lineAt(text, h1s[1].index), 'multiple <h1> elements in one document');
    }
    let prev = 0;
    for (const h of headings) {
      if (!stripTagsAndEntities(h.inner) && !/\{[\s\S]*\}/.test(h.inner)) add('warning', 'a11y', 'empty-heading', file, lineAt(text, h.index), `empty <h${h.level}> heading`);
      if (prev && h.level > prev + 1) add('warning', 'a11y', 'heading-order', file, lineAt(text, h.index), `heading level jumps from h${prev} to h${h.level}`);
      prev = h.level;
    }
  }
  const ids = new Map();
  const tagRe = /<([a-z][a-z0-9-]*)\b((?:"[^"]*"|'[^']*'|[^'">])*)>/gi;
  for (const m of markup.matchAll(tagRe)) {
    const attrs = parseAttrs(m[2] || '');
    const id = attrValue(attrs, 'id');
    if (id && !id.includes('{')) {
      if (ids.has(id)) add('error', 'a11y', 'duplicate-id', file, lineAt(text, m.index || 0), `duplicate id "${id}" (first at line ${ids.get(id)})`);
      else ids.set(id, lineAt(text, m.index || 0));
    }
    const ti = attrValue(attrs, 'tabindex');
    if (ti && /^[1-9]\d*$/.test(ti.trim())) add('error', 'a11y', 'positive-tabindex', file, lineAt(text, m.index || 0), `positive tabindex="${ti}" disrupts natural focus order`);
    if (hasAttr(attrs, 'aria-hidden') && attrValue(attrs, 'aria-hidden').toLowerCase() === 'true') {
      const tag = m[1].toLowerCase();
      const focusable = ['button', 'a', 'input', 'select', 'textarea'].includes(tag);
      const hiddenInput = tag === 'input' && (attrValue(attrs, 'type') || '').toLowerCase() === 'hidden';
      const noHref = tag === 'a' && !hasAttr(attrs, 'href');
      const negative = ti !== null && Number(ti) < 0;
      if (focusable && !hiddenInput && !noHref && !negative) add('error', 'a11y', 'aria-hidden-focusable', file, lineAt(text, m.index || 0), 'focusable element is marked aria-hidden="true"');
    }
    // Inline event handlers / clickable non-interactive elements.
    const handlerKeys = [...attrs.keys()].filter((k) => /^on[a-z]+$/.test(k));
    if (handlerKeys.length) {
      add('error', 'security', 'inline-event-handler', file, lineAt(text, m.index || 0), `inline HTML event handler (${handlerKeys.join(', ')}) risks XSS and CSP violations`);
      const tag = m[1].toLowerCase();
      if (!['button', 'a', 'input', 'select', 'textarea', 'summary'].includes(tag) && !hasAttr(attrs, 'role') && !hasAttr(attrs, 'tabindex')) {
        add('error', 'a11y', 'interactive-div', file, lineAt(text, m.index || 0), 'click handler on non-interactive element without role/tabindex');
      }
    }
    // Inline hard-coded colors.
    const style = attrValue(attrs, 'style');
    if (style && LITERAL_COLOR_RE.test(style)) add('warning', 'tokens', 'inline-style-color', file, lineAt(text, m.index || 0), 'inline style hard-codes color; use semantic tokens');
    // Mixed content on media/source/iframe.
    for (const attr of ['src', 'poster']) {
      const url = attrValue(attrs, attr);
      if (url && /^http:\/\//i.test(url) && !isLocalhost(url)) add('warning', 'security', 'mixed-content', file, lineAt(text, m.index || 0), `${attr} uses insecure http://`);
    }
  }

  // Links, meta, scripts and inline style blocks.
  for (const link of scanOpenTags(markup, 'link')) {
    const href = attrValue(link.attrs, 'href') || '';
    if (href && /^http:\/\//i.test(href) && !isLocalhost(href)) add('warning', 'security', 'mixed-content', file, lineAt(text, link.index), '<link> uses insecure http://');
  }
  const metas = scanOpenTags(markup, 'meta');
  for (const meta of metas) {
    const equiv = (attrValue(meta.attrs, 'http-equiv') || '').toLowerCase();
    if (equiv === 'content-security-policy') {
      const csp = attrValue(meta.attrs, 'content') || '';
      if (/unsafe-inline|unsafe-eval|(?:^|[\s;])\*(?:[\s;]|$)/i.test(csp)) add('warning', 'security', 'weak-csp-meta', file, lineAt(text, meta.index), 'CSP meta contains unsafe-inline/unsafe-eval/wildcard');
    }
  }
  const headMatch = clean.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i);
  const headEndIndex = headMatch ? (clean.indexOf(headMatch[0]) + headMatch[0].length) : -1;
  for (const script of [...clean.matchAll(/<script\b((?:"[^"]*"|'[^']*'|[^'">])*)>([\s\S]*?)<\/script>/gi)]) {
    const attrs = parseAttrs(script[1] || '');
    const src = attrValue(attrs, 'src');
    const index = script.index || 0;
    if (src) {
      const inHead = headEndIndex > 0 && index < headEndIndex;
      if (!hasAttr(attrs, 'async') && !hasAttr(attrs, 'defer') && (attrValue(attrs, 'type') || '').toLowerCase() !== 'module' && inHead) {
        add('warning', 'perf', 'blocking-script', file, lineAt(text, index), 'render-blocking <script src> in <head> without async/defer/module');
      }
      if (/^https?:\/\//i.test(src) && !hasAttr(attrs, 'integrity')) add('warning', 'security', 'third-party-script-integrity', file, lineAt(text, index), 'cross-origin script has no integrity attribute');
      if (/^http:\/\//i.test(src) && !isLocalhost(src)) add('warning', 'security', 'mixed-content', file, lineAt(text, index), 'script uses insecure http://');
    } else if ((script[2] || '').trim()) {
      auditCode({ full: file.full, rel: `${file.rel}#inline-script`, ext: '.js', text: script[2] }, add);
    }
  }
  for (const styleBlock of [...clean.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)]) {
    auditCss({ full: file.full, rel: `${file.rel}#inline-style`, ext: '.css', text: styleBlock[1] || '' }, add);
  }

  // Remote font/stylesheet links in all forms (href before rel, preload, protocol-relative).
  for (const link of scanOpenTags(clean, 'link')) {
    const href = attrValue(link.attrs, 'href') || '';
    if (isRemoteFontUrl(href)) add('error', 'perf', 'remote-fonts', file, lineAt(text, link.index), 'remote font/CDN link (fonts must be bundled locally)');
  }
}

export function auditCss(file, add) {
  const text = stripCssComments(file.text);
  const isTokenFile = TOKEN_FILE_RE.test(file.rel);
  for (const m of text.matchAll(/@import\s+(?:url\()?\s*["']?([^"');\s]+)/gi)) {
    const url = m[1] || '';
    if (/^https?:\/\//i.test(url) || url.startsWith('//')) add('error', 'perf', 'remote-css-import', file, lineAt(text, m.index || 0), 'remote CSS @import (blocking/third-party; self-host styles)');
    else add('warning', 'perf', 'css-import', file, lineAt(text, m.index || 0), 'CSS @import can create render-blocking chains');
  }
  for (const m of text.matchAll(/@font-face\s*\{([\s\S]*?)\}/gi)) {
    const body = m[1] || '';
    if (!/font-display\s*:/i.test(body)) add('warning', 'perf', 'font-display', file, lineAt(text, m.index || 0), '@font-face has no font-display');
    if (/url\(\s*["']?(?:https?:)?\/\//i.test(body)) add('error', 'perf', 'remote-fonts', file, lineAt(text, m.index || 0), 'remote font URL in @font-face (bundle fonts locally)');
  }
  if (/@import\s+(?:url\()?\s*["']?(?:https?:)?\/\/fonts\./i.test(text)) add('error', 'perf', 'remote-fonts', file, lineAt(text, text.search(/fonts\./i)), 'Google Fonts/CDN reference (bundle fonts locally)');
  if (/(?:^|[;{\s])outline\s*:\s*(?:none|0)(?:\s*!important)?\s*[;}]/i.test(text) && !/:focus(?:-visible)?\b[^{]*\{[^}]*outline\s*:\s*(?!none|0\b)/i.test(text)) {
    add('warning', 'a11y', 'focus-outline', file, lineAt(text, text.search(/outline\s*:\s*(?:none|0)/i)), 'outline removed without an evident :focus/:focus-visible replacement');
  }
  for (const m of text.matchAll(/(?:min-)?height\s*:\s*100vh\b/gi)) add('warning', 'responsive', 'viewport-unit', file, lineAt(text, m.index || 0), 'raw 100vh is unreliable on mobile browsers; use 100dvh with 100svh fallback');
  for (const m of text.matchAll(/(?:^|[;{\s])(?:min-)?width\s*:\s*(\d{3,})px/gi)) {
    const px = Number(m[1]);
    if (px >= 400 && !isTokenFile) add('warning', 'responsive', 'fixed-wide-width', file, lineAt(text, m.index || 0), `fixed width ${px}px may overflow narrow viewports; verify 320px/200% zoom`);
  }
  if (!isTokenFile) {
    for (const m of text.matchAll(/#[0-9a-f]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)|oklch\([^)]*\)/gi)) {
      const before = text.slice(Math.max(0, (m.index || 0) - 120), m.index || 0);
      if (/--[\w-]+\s*:\s*$/i.test(before)) continue; // custom property definition
      if (/var\(/i.test(before.slice(-20))) continue;
      if (/url\(\s*["']?$/i.test(before.slice(-15))) continue; // SVG paint server id such as url(#gradient)
      add('warning', 'tokens', 'raw-color', file, lineAt(text, m.index || 0), 'hard-coded color in stylesheet; use semantic tokens (token/theme files excluded)');
    }
  }
}

export function auditCode(file, add) {
  const { code, bare } = lexJs(file.text);
  for (const m of bare.matchAll(/\.(?:innerHTML|outerHTML)\s*=/g)) add('warning', 'security', 'unsafe-html', file, lineAt(file.text, m.index || 0), 'innerHTML/outerHTML assignment can XSS; use textContent or sanitize explicitly');
  for (const m of bare.matchAll(/\bdangerouslySetInnerHTML\b/g)) add('warning', 'security', 'unsafe-html', file, lineAt(file.text, m.index || 0), 'raw HTML sink requires sanitized trusted content');
  for (const m of bare.matchAll(/\b(?:eval|new\s+Function)\s*\(/g)) add('error', 'security', 'dynamic-code', file, lineAt(file.text, m.index || 0), 'eval/new Function executes dynamic code');
  for (const m of bare.matchAll(/document\.write\s*\(/g)) add('warning', 'security', 'document-write', file, lineAt(file.text, m.index || 0), 'document.write can clobber pages and enable XSS');
  for (const m of code.matchAll(/postMessage\s*\([^;]{0,200}?,\s*["']\*["']\s*\)/g)) add('warning', 'security', 'postmessage-wildcard', file, lineAt(file.text, m.index || 0), 'postMessage uses wildcard target origin');
  if (COMPONENT_EXTS.has(file.ext)) {
    // Inline style/prop colors in JSX/TSX component expressions (limited heuristic; comments/strings handled by lexer above).
  }
  void code;
}

function auditComponent(file, add) {
  const text = file.text;
  if (file.ext === '.svelte' || file.ext === '.vue') {
    const scriptBits = [];
    const styleBits = [];
    const template = text
      .replace(/<script\b[^>]*>([\s\S]*?)<\/script>/gi, (m, inner) => { scriptBits.push(inner); return blankPreserveNewlines(m); })
      .replace(/<style\b[^>]*>([\s\S]*?)<\/style>/gi, (m, inner) => { styleBits.push(inner); return blankPreserveNewlines(m); });
    scriptBits.forEach((inner, i) => auditCode({ full: file.full, rel: `${file.rel}#script-${i}`, ext: '.js', text: inner }, add));
    styleBits.forEach((inner, i) => auditCss({ full: file.full, rel: `${file.rel}#style-${i}`, ext: '.css', text: inner }, add));
    const cleanTemplate = stripHtmlComments(template);
    for (const m of cleanTemplate.matchAll(/\{@html\b|\bv-html\s*=/g)) add('warning', 'security', 'unsafe-html', file, lineAt(text, m.index || 0), 'raw HTML directive requires sanitized trusted content');
    for (const m of cleanTemplate.matchAll(/\son[a-z]+\s*=\s*["'][^"']+["']/gi)) add('error', 'security', 'inline-event-handler', file, lineAt(text, m.index || 0), 'inline HTML event handler attribute risks XSS/CSP violations');
    for (const m of cleanTemplate.matchAll(/\b(?:href|src)\s*=\s*["']\s*javascript:/gi)) add('error', 'security', 'javascript-url', file, lineAt(text, m.index || 0), 'javascript: URL');
    for (const img of scanOpenTags(cleanTemplate, 'img')) {
      if (!hasAttr(img.attrs, 'alt')) add('error', 'a11y', 'img-alt', file, lineAt(text, img.index), '<img> is missing an alt attribute');
      if (!hasAttr(img.attrs, 'width') && !hasAttr(img.attrs, 'height') && !/aspect-ratio/i.test(attrValue(img.attrs, 'style') || '')) add('warning', 'perf', 'img-dimensions', file, lineAt(text, img.index), '<img> has no width/height (layout-shift risk)');
    }
    for (const m of cleanTemplate.matchAll(/<([a-z][a-z0-9-]*)\b((?:"[^"]*"|'[^']*'|[^'">])*)>/gi)) {
      const attrs = parseAttrs(m[2] || '');
      const style = attrValue(attrs, 'style');
      if (style && LITERAL_COLOR_RE.test(style)) add('warning', 'tokens', 'inline-style-color', file, lineAt(text, m.index || 0), 'inline style hard-codes color');
    }
    return;
  }
  auditCode(file, add);
  if (file.ext === '.jsx' || file.ext === '.tsx') {
    const { code } = lexJs(file.text);
    for (const input of scanOpenTags(code, 'input')) {
      const type = (attrValue(input.attrs, 'type') || 'text').toLowerCase();
      if (['hidden', 'submit', 'button', 'reset', 'image'].includes(type)) continue;
      if (hasAttr(input.attrs, 'aria-label') || hasAttr(input.attrs, 'aria-labelledby') || hasAttr(input.attrs, 'title')) continue;
      add('warning', 'a11y', 'input-label', file, lineAt(file.text, input.index), '<input> may lack an associated label (verify visual label/htmlFor or add aria-label)');
    }
  }
}

const SECRET_PATTERNS_GLOBAL = SECRET_PATTERNS;

export function auditUi({ root, categories = CATEGORIES, ignore = [], includeTests = false } = {}) {
  const errors = [];
  const warnings = [];
  const info = [];
  const resolvedRoot = path.resolve(root);
  if (!fs.existsSync(resolvedRoot) || !fs.statSync(resolvedRoot).isDirectory()) {
    const err = { severity: 'error', category: 'audit', rule: 'root', file: '', line: 0, message: `root directory not found: ${resolvedRoot}` };
    return { ok: false, root: resolvedRoot, filesScanned: 0, errors: [err], warnings, info, categories, errorsCount: 1, warningsCount: 0 };
  }
  const files = [];
  walk(resolvedRoot, resolvedRoot, { ignore, includeTests }, files);
  const enabled = new Set(categories);
  const add = (severity, category, rule, file, line, message) => {
    if (!enabled.has(category)) return;
    const entry = { severity, category, rule, file: file.rel, line, message };
    if (severity === 'error') errors.push(entry);
    else warnings.push(entry);
  };
  for (const file of files) {
    if (file.ext === '.html' || file.ext === '.htm') auditMarkup(file.text, file, add, { fullDoc: true });
    else if (file.ext === '.css') auditCss(file, add);
    else if (file.ext === '.svelte' || file.ext === '.vue') auditComponent(file, add);
    else if (COMPONENT_EXTS.has(file.ext)) auditComponent(file, add);
    else auditCode(file, add);
    for (const re of SECRET_PATTERNS_GLOBAL) {
      const m = file.text.match(re);
      if (m) add('error', 'security', 'potential-secret', file, lineAt(file.text, m.index || 0), 'possible credential/secret literal (value redacted)');
    }
  }
  info.push({ severity: 'info', category: 'audit', rule: 'scope', file: '', line: 0, message: `Scanned ${files.length} files in ${resolvedRoot}; static heuristics only — use browser/axe/manual checks for layout, contrast, ARIA semantics and runtime.` });
  return {
    ok: errors.length === 0,
    root: resolvedRoot,
    categories,
    filesScanned: files.length,
    errors,
    warnings,
    info,
    errorsCount: errors.length,
    warningsCount: warnings.length
  };
}

function printText(result) {
  console.log(`${result.ok ? 'PASS' : 'FAIL'} audit-ui: ${result.root} — ${result.filesScanned} files scanned, ${result.errorsCount} errors, ${result.warningsCount} warnings`);
  for (const e of [...result.errors, ...result.warnings, ...result.info]) {
    const loc = e.file ? `${e.file}${e.line ? `:${e.line}` : ''}` : '(audit)';
    console.log(`  ${e.severity.toUpperCase().padEnd(5)} [${e.category}/${e.rule}] ${loc} — ${e.message}`);
  }
}

function main(argv = process.argv.slice(2)) {
  let args;
  try { args = parseArgs(argv); }
  catch (error) {
    console.error(`audit-ui: ${error.message}`);
    console.error('Usage: node scripts/audit-ui.mjs --root <dir> [--format text|json] [--categories a11y,responsive,perf,security,tokens] [--ignore path] [--include-tests] [--strict]');
    process.exitCode = 2;
    return;
  }
  if (args.help) {
    console.log('Usage: node scripts/audit-ui.mjs --root <dir> [--format text|json] [--categories a11y,responsive,perf,security,tokens] [--ignore path] [--include-tests] [--strict]');
    return;
  }
  const result = auditUi(args);
  if (args.format === 'json') console.log(JSON.stringify(result, null, 2));
  else printText(result);
  const failed = result.errorsCount > 0 || (args.strict && result.warningsCount > 0);
  process.exitCode = failed ? 1 : 0;
}

const isMain = (() => {
  if (!process.argv[1]) return false;
  try { return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); }
  catch { return path.resolve(process.argv[1]) === fileURLToPath(import.meta.url); }
})();
if (isMain) main();
