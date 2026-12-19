#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ALLOWED_FRONTMATTER_KEYS = new Set(['name', 'description', 'allowed-tools', 'tags', 'metadata']);
const REQUIRED_FILES = [
  'SKILL.md',
  'references/house-rules.md',
  'references/screens.md',
  'references/pwa.md',
  'references/verification.md',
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
  'assets/design-profile.template.md'
];
const SECRET_PATTERNS = [
  ['private-key', /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/],
  ['github-token', /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{30,}\b/],
  ['aws-access-key', /\bAKIA[0-9A-Z]{16}\b/],
  ['slack-token', /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/],
  ['openai-key', /\bsk-(?:proj-)?[A-Za-z0-9_-]{32,}\b/]
];

export function parseFrontmatter(text) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text);
  if (!match) return { present: false, data: {}, body: text, endLine: 0 };
  const data = {};
  const lines = match[1].split(/\r?\n/);
  let current = null;
  for (const line of lines) {
    if (!line.trim()) continue;
    if (/^\s/.test(line)) continue; // nested metadata / list items
    const m = /^([A-Za-z0-9_-]+):(?:\s*(.*))?$/.exec(line);
    if (!m) continue;
    current = m[1];
    let value = (m[2] ?? '').trim();
    if (value.startsWith('"') && value.endsWith('"')) {
      try { value = JSON.parse(value); } catch { value = value.slice(1, -1); }
    } else if (value.startsWith("'") && value.endsWith("'")) {
      value = value.slice(1, -1);
    }
    data[current] = value;
  }
  return {
    present: true,
    data,
    rawKeys: Object.keys(data),
    body: text.slice(match[0].length),
    endLine: match[0].split(/\r?\n/).length - 1,
    hadContent: lines.length > 0 && current !== null
  };
}

function walkFiles(root, dir = root, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.git', 'evals', 'tests'].includes(entry.name)) continue;
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(root, p, out);
    else if (/\.(md|mjs|js|json|txt|yml|yaml)$/.test(entry.name)) out.push(p);
  }
  return out;
}

function relative(root, file) {
  return path.relative(root, file).split(path.sep).join('/');
}

export function validateSkill(root) {
  const errors = [];
  const warnings = [];
  const add = (severity, rule, message) => (severity === 'error' ? errors : warnings).push({ rule, message });

  for (const rel of REQUIRED_FILES) {
    if (!fs.existsSync(path.join(root, rel))) add('error', 'missing-file', `missing required file: ${rel}`);
  }

  const skillPath = path.join(root, 'SKILL.md');
  if (!fs.existsSync(skillPath)) {
    return { ok: false, errors, warnings, name: null, bodyLines: 0, filesChecked: 0 };
  }
  const skillText = fs.readFileSync(skillPath, 'utf8');
  const fm = parseFrontmatter(skillText);
  if (!fm.present) add('error', 'frontmatter', 'SKILL.md must start with YAML frontmatter');
  const name = typeof fm.data.name === 'string' ? fm.data.name.trim() : '';
  if (!name) add('error', 'name', 'frontmatter name is required');
  else if (!/^[a-z0-9_-]{1,64}$/.test(name)) add('error', 'name', 'name must match ^[a-z0-9_-]{1,64}$');
  for (const key of fm.rawKeys) {
    if (!ALLOWED_FRONTMATTER_KEYS.has(key)) {
      add('error', 'frontmatter', `unsupported frontmatter key "${key}" (only name, description, allowed-tools, tags, metadata survive OpenViking)`);
    }
  }
  const description = typeof fm.data.description === 'string' ? fm.data.description.trim() : '';
  if (description.length < 80) add('error', 'description', 'description must be a substantial trigger description (>=80 chars)');
  if (description.length > 1024) add('warning', 'description', 'description is over 1024 chars; consider tightening it');
  if (!/\b(use|when|whenever|not for)\b/i.test(description)) {
    add('warning', 'description', 'description should say when to use and when not to use the skill');
  }
  if (fm.hadContent === false) add('error', 'frontmatter', 'frontmatter has no top-level keys');

  const bodyLines = fm.body.split(/\r?\n/).length;
  if (bodyLines > 500) add('error', 'size', `SKILL.md body is ${bodyLines} lines; keep it under 500 and move detail to references`);

  const files = walkFiles(root);
  for (const file of [skillPath, ...files]) {
    const rel = relative(root, file);
    const text = fs.readFileSync(file, 'utf8');
    for (const [rule, re] of SECRET_PATTERNS) {
      if (re.test(text)) add('error', 'secret-pattern', `${rel} matches ${rule}`);
    }
    if (rel.endsWith('.md')) {
      const linkRe = /\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
      let m;
      while ((m = linkRe.exec(text))) {
        const target = m[1];
        if (/^(?:https?:|mailto:|tel:|#)/i.test(target)) continue;
        const clean = target.split('#')[0];
        if (!clean || /\s/.test(clean)) continue;
        const resolved = path.resolve(path.dirname(file), clean);
        if (!fs.existsSync(resolved)) {
          add('error', 'broken-link', `${rel}: link target missing: ${target}`);
        }
      }
    }
  }
  // A skill must not depend on machine-specific absolute paths (docs/README/contributions may document local paths).
  for (const file of [skillPath, ...files]) {
    const rel = relative(root, file);
    if (rel.startsWith('docs/') || rel.startsWith('contributions/') || rel === 'README.md' || rel.startsWith('evals/') || rel.startsWith('tests/')) continue;
    const text = fs.readFileSync(file, 'utf8');
    if (/\/home\/dev\//.test(text)) add('warning', 'absolute-path', `${rel} contains /home/dev path; keep skill files portable`);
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

function main() {
  const args = process.argv.slice(2);
  const rootArg = args.find((a) => a.startsWith('--root='))?.slice(7);
  const rootIndex = args.indexOf('--root');
  const root = path.resolve(rootArg || (rootIndex >= 0 ? args[rootIndex + 1] : path.dirname(fileURLToPath(import.meta.url)) + '/..'));
  const json = args.includes('--json');
  const result = validateSkill(root);
  if (json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    const status = result.ok ? 'PASS' : 'FAIL';
    console.log(`${status} validate-skill: ${result.name ?? '(unnamed)'}, body ${result.bodyLines} lines, ${result.filesChecked} files checked, ${result.errors.length} errors, ${result.warnings.length} warnings`);
    for (const e of result.errors) console.log(`  ERROR ${e.rule}: ${e.message}`);
    for (const w of result.warnings) console.log(`  WARN  ${w.rule}: ${w.message}`);
  }
  process.exitCode = result.ok ? 0 : 1;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) main();
