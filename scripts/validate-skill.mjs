#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ALLOWED_FRONTMATTER_KEYS = new Set(['name', 'description', 'allowed-tools', 'tags', 'metadata', 'license', 'compatibility']);
const REQUIRED_FILES = [
  'SKILL.md',
  'README.md',
  'GUIDE.md',
  'CHANGELOG.md',
  'NOTICE.md',
  'install.sh',
  'install.ps1',
  'package.json',
  'references/craft.md',
  'references/house-rules.md',
  'references/design-scales.md',
  'references/components.md',
  'references/scenarios.md',
  'references/ux.md',
  'references/screens.md',
  'references/accessibility.md',
  'references/platforms.md',
  'references/native-platforms.md',
  'references/pwa-mobile-native.md',
  'references/browsers.md',
  'references/performance.md',
  'references/security.md',
  'references/security-hardening.md',
  'references/offline-pwa.md',
  'references/testing.md',
  'references/pwa.md',
  'references/verification.md',
  'references/starter-profile.md',
  'references/stacks/README.md',
  'references/stacks/sveltekit.md',
  'references/stacks/vanilla-go-embed.md',
  'references/stacks/vue-tailwind.md',
  'references/stacks/react-tailwind.md',
  'references/stacks/hugo.md',
  'references/apps/reader.md',
  'references/apps/buzz.md',
  'references/apps/speak.md',
  'references/apps/lab.md',
  'references/apps/orva.md',
  'references/apps/cairn.md',
  'references/apps/firstfinger.md',
  'assets/design-profile.template.md',
  'assets/audit-report.template.md',
  'assets/starter/index.html',
  'assets/starter/offline.html',
  'assets/starter/manifest.webmanifest',
  'assets/starter/tokens.css',
  'assets/starter/app.css',
  'assets/starter/app.js',
  'assets/starter/register.js',
  'assets/starter/sw.js',
  'assets/starter/DESIGN.md',
  'assets/starter/README.md',
  'scripts/validate-skill.mjs',
  'scripts/validate-evals.mjs',
  'scripts/check-pwa.mjs',
  'scripts/audit-ui.mjs',
  'scripts/check-headers.mjs',
  'scripts/verify-web.mjs',
  'scripts/scaffold.mjs',
  'scripts/install.mjs',
  'scripts/run-trigger-evals.mjs',
  'scripts/run-evals.mjs',
  'scripts/package-skill.mjs',
  'scripts/evolve.mjs',
  'docs/EVOLUTION.md',
  'docs/EVOLUTION_LOG.md',
  'evals/evolution-baseline.json'
];
const SECRET_PATTERNS = [
  ['private-key', /-----BEGIN (?:RSA |EC |OPENSSH |DSA |ENCRYPTED |PGP )?PRIVATE KEY(?: BLOCK)?-----/],
  ['github-token', /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{30,}\b/],
  ['aws-access-key', /\bAKIA[0-9A-Z]{16}\b/],
  ['slack-token', /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/],
  ['openai-key', /\bsk-(?:proj-)?[A-Za-z0-9_-]{20,}\b/],
  ['google-api-key', /\bAIza[0-9A-Za-z_-]{30,}\b/]
];
const RUNTIME_PREFIXES = ['SKILL.md', 'GUIDE.md', 'references/', 'assets/', 'scripts/', 'evals/', 'tests/', 'install.sh'];
const EXTERNAL_SKILL_NAME = 'impe' + 'ccable';
const SKIP_DIRS = new Set(['node_modules', '.git', 'evals/results', 'evals/workspaces', 'tests/.tmp', 'coverage', '.cache']);
const SKIP_FILES = new Set(['.katachi-install.json', '.DS_Store']);
const SKIP_BINARY_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.ico', '.woff', '.woff2', '.ttf', '.otf', '.pdf', '.zip', '.gz', '.br', '.wasm', '.mp4', '.webm', '.mp3', '.wav', '.so', '.dylib']);

function stripYamlComment(raw) {
  let quote = null;
  let out = '';
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (quote) {
      out += ch;
      if (ch === '\\' && quote === '"') { if (i + 1 < raw.length) out += raw[++i]; continue; }
      if (ch === quote) {
        if (quote === "'" && raw[i + 1] === "'") { out += raw[++i]; continue; }
        quote = null;
      }
      continue;
    }
    if (ch === '"' || ch === "'") { quote = ch; out += ch; continue; }
    if (ch === '#' && (i === 0 || /\s/.test(raw[i - 1]))) break;
    out += ch;
  }
  return out.trimEnd();
}

function parseYamlScalar(raw, malformed, lineNo) {
  let value = raw.trim();
  if (!value) return '';
  if (value.startsWith('"')) {
    if (!value.endsWith('"') || value.length === 1) { malformed.push(lineNo); return value.slice(1); }
    try { return JSON.parse(value); } catch { malformed.push(lineNo); return value.slice(1, -1); }
  }
  if (value.startsWith("'")) {
    if (!value.endsWith("'") || value.length === 1) { malformed.push(lineNo); return value.slice(1); }
    return value.slice(1, -1).replace(/''/g, "'");
  }
  return value;
}

export function parseFrontmatter(rawText) {
  const text = String(rawText ?? '').replace(/^\uFEFF/, '');
  const match = /^---\r?\n(?:([\s\S]*?)\r?\n)?---(?:\r?\n|$)/.exec(text);
  if (!match) return { present: false, data: {}, rawKeys: [], body: text, endLine: 0, hadContent: false, duplicateKeys: [], malformedLines: [] };
  const data = {};
  const rawKeys = [];
  const duplicateKeys = [];
  const malformedLines = [];
  const lines = (match[1] ?? '').split(/\r?\n/);
  let current = null;
  let mode = null; // 'block' | 'folded' | 'list' | null
  let buffer = [];
  let previousEmptyValue = false;
  const flush = () => {
    if (!current || !mode) { buffer = []; mode = null; return; }
    if (mode === 'list') {
      data[current] = buffer.slice();
    } else if (mode === 'folded') {
      const paragraphs = [];
      let para = [];
      for (const b of buffer) {
        if (!b.trim()) { if (para.length) { paragraphs.push(para.join(' ')); para = []; } }
        else para.push(b.trim());
      }
      if (para.length) paragraphs.push(para.join(' '));
      data[current] = paragraphs.join('\n').replace(/\n+$/, '');
    } else {
      data[current] = buffer.join('\n').replace(/\n+$/, '');
    }
    buffer = [];
    mode = null;
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lineNo = i + 1;
    if (/^\s*$/.test(line)) {
      if (mode && mode !== 'list') buffer.push('');
      continue;
    }
    if (/^\s/.test(line)) {
      if (mode === 'block' || mode === 'folded') {
        buffer.push(line.replace(/^\s{1,4}/, ''));
      } else if (/^\s*-\s+/.test(line) && (mode === 'list' || previousEmptyValue)) {
        const item = stripYamlComment(line.replace(/^\s*-\s+/, ''));
        if (mode !== 'list') { mode = 'list'; buffer = []; data[current] = buffer; }
        if (item) buffer.push(parseYamlScalar(item, malformedLines, lineNo));
      } else if (!mode) {
        // Nested metadata / list items under non-list keys are ignored for top-level scalar data.
      }
      continue;
    }
    flush();
    if (/^#/.test(line)) continue;
    const m = /^([A-Za-z0-9_-]+):(?:\s*(.*))?$/.exec(line);
    if (!m) { malformedLines.push(lineNo); continue; }
    if (Object.prototype.hasOwnProperty.call(data, m[1]) || rawKeys.includes(m[1])) duplicateKeys.push(m[1]);
    current = m[1];
    if (!rawKeys.includes(m[1])) rawKeys.push(m[1]);
    const raw = stripYamlComment(m[2] ?? '').trim();
    if (/^[>|][+-]?$/.test(raw)) {
      mode = raw.startsWith('>') ? 'folded' : 'block';
      data[current] = '';
      previousEmptyValue = false;
      continue;
    }
    if (!raw) {
      previousEmptyValue = true;
      data[current] = '';
      mode = null;
      continue;
    }
    previousEmptyValue = false;
    data[current] = parseYamlScalar(raw, malformedLines, lineNo);
  }
  flush();
  return {
    present: true,
    data,
    rawKeys,
    body: text.slice(match[0].length),
    endLine: match[0].split(/\r?\n/).length - 1,
    hadContent: rawKeys.length > 0,
    duplicateKeys,
    malformedLines
  };
}

function walkFiles(root, dir = root, out = []) {
  let entries = [];
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; }
  for (const entry of entries) {
    if (SKIP_FILES.has(entry.name) || entry.name.startsWith('.katachi')) continue;
    const rel = path.relative(root, path.join(dir, entry.name)).split(path.sep).join('/');
    if (SKIP_DIRS.has(entry.name) || SKIP_DIRS.has(rel) || rel.startsWith('evals/results/') || rel.startsWith('evals/workspaces/')) continue;
    if (rel === 'contributions' || rel.startsWith('contributions/')) continue; // raw historical handoff evidence, not runtime skill payload
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(root, p, out);
    else if (entry.isFile() || entry.isSymbolicLink()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (SKIP_BINARY_EXTS.has(ext)) continue;
      try {
        const stat = fs.statSync(p);
        if (stat.isFile() && stat.size <= 1024 * 1024) out.push(p);
      } catch { /* ignore broken symlinks */ }
    }
  }
  return out;
}

function relative(root, file) {
  return path.relative(root, file).split(path.sep).join('/');
}

function isRuntimeFile(rel) {
  return RUNTIME_PREFIXES.some((prefix) => rel === prefix || rel.startsWith(prefix));
}

function stripCodeFences(text) {
  return text.replace(/```[\s\S]*?```/g, (m) => m.replace(/[^\n]/g, ' ')).replace(/~~~[\s\S]*?~~~/g, (m) => m.replace(/[^\n]/g, ' '));
}

function extractMarkdownLinkTargets(clean) {
  const targets = [];
  for (let i = 0; i < clean.length - 1; i++) {
    // Skip image syntax (handled the same way; images can also link local files) and links.
    if (clean[i] === ']' && clean[i + 1] === '(') {
      let depth = 1;
      let j = i + 2;
      while (j < clean.length && depth > 0) {
        if (clean[j] === '\\') { j += 2; continue; }
        if (clean[j] === '(') depth++;
        else if (clean[j] === ')') { depth--; if (depth === 0) break; }
        j++;
      }
      if (depth === 0) {
        let target = clean.slice(i + 2, j).trim();
        if (target.startsWith('<') && target.includes('>')) target = target.slice(1, target.indexOf('>'));
        else target = target.split(/\s+["']/)[0];
        targets.push(target);
      }
    }
  }
  return targets;
}

function validateLinks(root, file, rel, text, add) {
  const clean = stripCodeFences(text)
    .replace(/`[^`\n]+`/g, (m) => ' '.repeat(m.length))
    .replace(/<!--[\s\S]*?-->/g, '');
  const targets = [];
  for (const target of extractMarkdownLinkTargets(clean)) targets.push({ target, fromRoot: false });
  for (const m of clean.matchAll(/^\s*\[[^\]]+\]:\s*(\S+)/gm)) targets.push({ target: m[1].replace(/^<|>$/g, ''), fromRoot: false });
  if (rel === 'SKILL.md') {
    for (const m of text.matchAll(/`((?:references|scripts|assets|evals|tests)\/[^`\s:]+)`/g)) {
      const target = m[1];
      if (/[<*$?]/.test(target) || target.endsWith('/')) continue;
      targets.push({ target, fromRoot: true });
    }
  }
  for (const { target, fromRoot } of targets) {
    if (!target || /^(?:https?:|mailto:|tel:|#|data:)/i.test(target)) continue;
    const rawPath = target.split('#')[0].split('?')[0];
    if (!rawPath) continue;
    let decoded;
    try { decoded = decodeURIComponent(rawPath); } catch { decoded = rawPath; }
    if (decoded.startsWith('/')) { add('error', 'broken-link', `${rel}: link must be repo-relative, not absolute: ${target}`); continue; }
    const resolved = fromRoot ? path.resolve(root, decoded) : path.resolve(path.dirname(file), decoded);
    const rootWithSep = root.endsWith(path.sep) ? root : root + path.sep;
    if (!(resolved === root || resolved.startsWith(rootWithSep))) {
      add('error', 'broken-link', `${rel}: link escapes repository root: ${target}`);
      continue;
    }
    if (!fs.existsSync(resolved)) add('error', 'broken-link', `${rel}: link target missing: ${target}`);
  }
}

export function validateSkill(root) {
  const errors = [];
  const warnings = [];
  const add = (severity, rule, message) => (severity === 'error' ? errors : warnings).push({ rule, message });
  const resolvedRoot = path.resolve(root);

  for (const rel of REQUIRED_FILES) {
    if (!fs.existsSync(path.join(resolvedRoot, rel))) add('error', 'missing-file', `missing required file: ${rel}`);
  }

  const skillPath = path.join(resolvedRoot, 'SKILL.md');
  if (!fs.existsSync(skillPath)) {
    return { ok: false, errors, warnings, name: null, bodyLines: 0, filesChecked: 0 };
  }
  const skillText = fs.readFileSync(skillPath, 'utf8');
  const fm = parseFrontmatter(skillText);
  if (!fm.present) add('error', 'frontmatter', 'SKILL.md must start with YAML frontmatter');
  if (fm.duplicateKeys?.length) add('error', 'frontmatter', `duplicate frontmatter keys: ${fm.duplicateKeys.join(', ')}`);
  if (fm.malformedLines?.length) add('error', 'frontmatter', `malformed frontmatter lines: ${fm.malformedLines.join(', ')}`);
  const name = typeof fm.data.name === 'string' ? fm.data.name.trim() : '';
  if (!name) add('error', 'name', 'frontmatter name is required');
  else {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name)) add('error', 'name', 'name must be lowercase letters/digits with single hyphens (Agent Skills spec)');
    if (name.length > 64) add('error', 'name', 'name must be <= 64 characters');
    const folder = path.basename(resolvedRoot).toLowerCase();
    if (folder !== name) add('warning', 'name-folder', `skill folder "${path.basename(resolvedRoot)}" differs from frontmatter name "${name}" (use installer target katachi)`);
  }
  for (const key of fm.rawKeys) {
    if (!ALLOWED_FRONTMATTER_KEYS.has(key)) add('error', 'frontmatter', `unsupported frontmatter key "${key}" (allowed: ${[...ALLOWED_FRONTMATTER_KEYS].join(', ')})`);
  }
  const description = typeof fm.data.description === 'string' ? fm.data.description.trim() : '';
  if (description.length < 80) add('error', 'description', 'description must be a substantial trigger description (>=80 chars)');
  if (description.length > 1024) add('error', 'description', 'description must be <= 1024 chars (Agent Skills spec)');
  if (!/\b(use|when|whenever|not for)\b/i.test(description)) add('warning', 'description', 'description should say what it does and when/when not to use it');
  if (fm.hadContent === false) add('error', 'frontmatter', 'frontmatter has no top-level keys');

  const bodyLines = fm.body.split(/\r?\n/).length;
  if (bodyLines > 400) add('error', 'size', `SKILL.md body is ${bodyLines} lines; keep it under 400 lines (progressive disclosure) and move detail to references`);

  const files = walkFiles(resolvedRoot);
  for (const file of files) {
    const rel = relative(resolvedRoot, file);
    let text;
    try { text = fs.readFileSync(file, 'utf8'); } catch { continue; }
    for (const [rule, re] of SECRET_PATTERNS) {
      if (re.test(text)) add('error', 'secret-pattern', `${rel} matches ${rule}`);
    }
    if (rel.endsWith('.md')) validateLinks(resolvedRoot, file, rel, text, add);

    if (isRuntimeFile(rel)) {
      // Runtime skill payload must be portable and independent of other design skills.
      if (/\/home\/dev\/|(?:\/Users\/[^/\s]+\/)|(?:[A-Za-z]:\\Users\\)/.test(text)) {
        add('error', 'absolute-path', `${rel} contains a machine-specific absolute path; keep runtime skill files portable`);
      }
      const allowedNegation = /\b(?:not|no|without|independently|standalone|inspired|free of)\b/i;
      const isAllowedLine = (line) => allowedNegation.test(line) && !/\bnever\s+skip\b/i.test(line);
      if (new RegExp(EXTERNAL_SKILL_NAME, 'i').test(text)) {
        const offending = text.split(/\r?\n/).filter((line) => new RegExp(EXTERNAL_SKILL_NAME, 'i').test(line) && !isAllowedLine(line));
        if (offending.length) add('error', 'external-design-dependency', `${rel} references another design skill as a runtime dependency: ${offending[0].trim().slice(0, 100)}`);
      }
      const directiveRe = /\b(?:load|invoke|require|compose\s+with)\s+(?:the\s+)?[`"']?([a-z0-9_-]+)[`"']?\s+(?:design\s+)?skill\b/gi;
      for (const line of text.split(/\r?\n/)) {
        for (const m of line.matchAll(directiveRe)) {
          if (m[1].toLowerCase() === 'katachi' || isAllowedLine(line)) continue;
          add('error', 'external-design-dependency', `${rel} requires another design skill: ${line.trim().slice(0, 100)}`);
          break;
        }
      }
    }
  }

  return {
    ok: errors.length === 0,
    name: name || null,
    descriptionLength: description.length,
    bodyLines,
    filesChecked: files.length,
    errors,
    warnings
  };
}

function parseCliArgs(argv) {
  const out = { root: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), json: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') out.help = true;
    else if (a === '--json') out.json = true;
    else if (a === '--root') {
      if (i + 1 >= argv.length || argv[i + 1].startsWith('--')) throw new Error('missing value for --root');
      out.root = path.resolve(argv[++i]);
    } else if (a.startsWith('--root=')) {
      if (!a.slice(7)) throw new Error('missing value for --root');
      out.root = path.resolve(a.slice(7));
    } else throw new Error(`unknown option: ${a}`);
  }
  return out;
}

function main() {
  let args;
  try { args = parseCliArgs(process.argv.slice(2)); }
  catch (error) {
    console.error(`validate-skill: ${error.message}`);
    console.error('Usage: node scripts/validate-skill.mjs [--root <dir>] [--json]');
    process.exitCode = 2;
    return;
  }
  if (args.help) { console.log('Usage: node scripts/validate-skill.mjs [--root <dir>] [--json]'); return; }
  if (!fs.existsSync(args.root) || !fs.statSync(args.root).isDirectory()) {
    console.error(`validate-skill: root directory not found: ${args.root}`);
    process.exitCode = 2;
    return;
  }
  const result = validateSkill(args.root);
  if (args.json) console.log(JSON.stringify(result, null, 2));
  else {
    const status = result.ok ? 'PASS' : 'FAIL';
    console.log(`${status} validate-skill: ${result.name ?? '(unnamed)'}, body ${result.bodyLines} lines, ${result.filesChecked} files checked, ${result.errors.length} errors, ${result.warnings.length} warnings`);
    for (const e of result.errors) console.log(`  ERROR ${e.rule}: ${e.message}`);
    for (const w of result.warnings) console.log(`  WARN  ${w.rule}: ${w.message}`);
  }
  process.exitCode = result.ok ? 0 : 1;
}

const isMain = (() => {
  if (!process.argv[1]) return false;
  try { return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); }
  catch { return path.resolve(process.argv[1]) === fileURLToPath(import.meta.url); }
})();
if (isMain) main();
