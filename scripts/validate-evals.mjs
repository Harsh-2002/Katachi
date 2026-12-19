#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseFrontmatter } from './validate-skill.mjs';

const PROMPT_KEYS = new Set(['tags', 'max_turns', 'timeout_seconds', 'allowed_tools']);
const CASE_KEYS = new Set(['schema_version', 'name', 'expected_outcome']);
const GRADER_KEYS = new Set(['type', 'focus', 'weight']);
const GRADER_TYPES = new Set(['llm', 'code', 'executable']);
const GRADER_FOCUS = new Set(['trace', 'outcome', 'visual']);

function safeStat(p) {
  try { return fs.statSync(p); } catch { return null; }
}

function parseFlowList(value) {
  if (Array.isArray(value)) return value.map((s) => String(s).trim()).filter(Boolean);
  if (typeof value !== 'string') return [];
  const t = value.trim();
  if (!t) return [];
  if (t.startsWith('[') && t.endsWith(']')) {
    return t.slice(1, -1).split(',').map((s) => s.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
  }
  return [t];
}

function stripComment(line) {
  let quote = null;
  let out = '';
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote) {
      out += ch;
      if (ch === '\\' && quote === '"') { if (i + 1 < line.length) out += line[++i]; continue; }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") { quote = ch; out += ch; continue; }
    if (ch === '#' && (i === 0 || /\s/.test(line[i - 1]))) break;
    out += ch;
  }
  return out.trim();
}

function parseScalar(raw) {
  let v = raw.trim();
  if (v.startsWith('"') && v.endsWith('"') && v.length >= 2) { try { return { value: JSON.parse(v), ok: true }; } catch { return { value: v.slice(1, -1), ok: false }; } }
  if (v.startsWith("'") && v.endsWith("'") && v.length >= 2) return { value: v.slice(1, -1).replace(/''/g, "'"), ok: true };
  if ((v.startsWith('"') && !v.endsWith('"')) || (v.startsWith("'") && !v.endsWith("'"))) return { value: v, ok: false };
  return { value: v, ok: true };
}

function validateCaseYaml(yaml, folderName, add) {
  const lines = String(yaml).replace(/^\uFEFF/, '').split(/\r?\n/);
  const data = {};
  const seen = new Set();
  let blockKey = null;
  let blockLines = [];
  const flushBlock = () => {
    if (!blockKey) return;
    data[blockKey] = blockLines.join('\n');
    blockKey = null;
    blockLines = [];
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (blockKey !== null) {
      if (/^\s/.test(line)) { blockLines.push(line); continue; }
      if (!line.trim() || /^\s*#/.test(line)) { continue; }
      flushBlock();
    }
    if (!line.trim() || /^\s*#/.test(line)) continue;
    if (/^\s/.test(line)) { add('error', 'case', `${folderName}: unexpected indentation in case.yaml line ${i + 1}`); continue; }
    const m = /^([A-Za-z0-9_-]+):(?:\s*(.*))?$/.exec(line);
    if (!m) { add('error', 'case', `${folderName}: malformed case.yaml line ${i + 1}`); continue; }
    const key = m[1];
    if (seen.has(key)) add('error', 'case', `${folderName}: duplicate case.yaml key ${key}`);
    seen.add(key);
    if (!CASE_KEYS.has(key)) add('error', 'case', `${folderName}: unknown case.yaml key ${key}`);
    const raw = stripComment(m[2] ?? '');
    if (key === 'expected_outcome') {
      if (!/^[|>][+-]?$/.test(raw)) add('error', 'case', `${folderName}: expected_outcome must be a | block scalar`);
      else blockKey = key;
      continue;
    }
    const parsed = parseScalar(raw);
    if (!parsed.ok) add('error', 'case', `${folderName}: malformed YAML value for ${key}`);
    data[key] = parsed.value;
  }
  flushBlock();
  if (String(data.schema_version ?? '') !== '1.1') add('error', 'case', `${folderName}: case.yaml schema_version must be "1.1"`);
  if (String(data.name ?? '') !== folderName) add('error', 'case', `${folderName}: case.yaml name must match folder`);
  if (!Object.prototype.hasOwnProperty.call(data, 'expected_outcome')) add('error', 'case', `${folderName}: case.yaml expected_outcome block required`);
  else if (!data.expected_outcome.split(/\r?\n/).some((l) => /^\s+\S/.test(l) && !/^\s*#/.test(l.trim()))) add('error', 'case', `${folderName}: expected_outcome block is empty`);
}

export function validateEvals(root) {
  const errors = [];
  const warnings = [];
  const add = (severity, rule, message) => (severity === 'error' ? errors : warnings).push({ rule, message });
  const resolvedRoot = path.resolve(root);
  const evalsDir = path.join(resolvedRoot, 'evals');
  const casesDir = path.join(evalsDir, 'cases');
  const casesStat = safeStat(casesDir);
  if (!casesStat || !casesStat.isDirectory()) {
    add('error', 'cases', 'missing evals/cases directory');
  } else {
    let entries = [];
    try { entries = fs.readdirSync(casesDir, { withFileTypes: true }); } catch (error) { add('error', 'cases', `cannot read cases directory: ${error.message}`); }
    const caseNames = entries.filter((e) => e.isDirectory()).map((e) => e.name).sort();
    if (!caseNames.length) add('error', 'cases', 'no eval cases found');
    for (const name of caseNames) {
      const nameValid = /^[a-z][a-z0-9-]*$/.test(name) && !['files', 'results', 'mocks', 'node_modules', 'true', 'false', 'null'].includes(name);
      if (!nameValid) add('error', 'case-name', `${name} must be lowercase letters/digits/hyphens starting with a letter and not reserved`);
      const dir = path.join(casesDir, name);
      const promptPath = path.join(dir, 'prompt.md');
      const promptStat = safeStat(promptPath);
      if (!promptStat || !promptStat.isFile()) { add('error', 'prompt', `${name}: missing prompt.md`); continue; }
      const prompt = fs.readFileSync(promptPath, 'utf8');
      const fm = parseFrontmatter(prompt);
      if (!fm.present) add('error', 'prompt', `${name}: prompt.md needs frontmatter`);
      if (fm.duplicateKeys?.length) add('error', 'prompt', `${name}: duplicate prompt frontmatter keys: ${fm.duplicateKeys.join(', ')}`);
      if (fm.malformedLines?.length) add('error', 'prompt', `${name}: malformed prompt frontmatter lines: ${fm.malformedLines.join(', ')}`);
      for (const key of fm.rawKeys || []) if (!PROMPT_KEYS.has(key)) add('error', 'prompt', `${name}: unknown prompt frontmatter key ${key}`);
      if (!fm.body.trim()) add('error', 'prompt', `${name}: prompt body is empty`);
      if (fm.hadContent === false) add('error', 'prompt', `${name}: prompt frontmatter has no keys`);
      const tags = parseFlowList(fm.data.tags);
      if (!tags.length) add('error', 'prompt', `${name}: prompt frontmatter needs non-empty tags`);
      if (Object.prototype.hasOwnProperty.call(fm.data, 'allowed_tools')) {
        const tools = parseFlowList(fm.data.allowed_tools);
        if (!tools.length) add('error', 'prompt', `${name}: allowed_tools cannot be empty`);
      }
      if (Object.prototype.hasOwnProperty.call(fm.data, 'max_turns')) {
        const raw = String(fm.data.max_turns).trim();
        const n = Number(raw);
        if (!/^\d+$/.test(raw) || n < 1 || n > 200) add('error', 'prompt', `${name}: max_turns must be an integer 1..200`);
      }
      if (Object.prototype.hasOwnProperty.call(fm.data, 'timeout_seconds')) {
        const raw = String(fm.data.timeout_seconds).trim();
        const n = Number(raw);
        if (!/^\d+(?:\.\d+)?$/.test(raw) || !Number.isFinite(n) || n <= 0 || n > 3600) add('error', 'prompt', `${name}: timeout_seconds must be 1..3600`);
      }

      const casePath = path.join(dir, 'case.yaml');
      const caseStat = safeStat(casePath);
      if (!caseStat || !caseStat.isFile()) { add('error', 'case', `${name}: missing case.yaml`); continue; }
      validateCaseYaml(fs.readFileSync(casePath, 'utf8'), name, add);

      const gradersDir = path.join(dir, 'graders');
      const gradersStat = safeStat(gradersDir);
      if (!gradersStat || !gradersStat.isDirectory()) { add('error', 'graders', `${name}: missing graders/`); continue; }
      let graderEntries = [];
      try { graderEntries = fs.readdirSync(gradersDir, { withFileTypes: true }); } catch (error) { add('error', 'graders', `${name}: cannot read graders/: ${error.message}`); continue; }
      for (const entry of graderEntries) {
        if (entry.isDirectory()) add('error', 'graders', `${name}/${entry.name}: grader path must be a file, not a directory`);
      }
      const graders = graderEntries.filter((e) => e.isFile() && e.name.endsWith('.md')).map((e) => e.name).sort();
      if (!graders.length) add('error', 'graders', `${name}: no grader markdown files`);
      let expectedNum = 1;
      for (const g of graders) {
        if (!/^\d{2}-[a-z0-9-]+\.md$/.test(g)) add('error', 'graders', `${name}/${g}: filename must be NN-slug.md`);
        const fileNum = Number(g.slice(0, 2));
        if (Number.isFinite(fileNum)) {
          if (fileNum !== expectedNum) add('error', 'graders', `${name}/${g}: grader numbering must be sequential from 01`);
          expectedNum = fileNum + 1;
        }
        const text = fs.readFileSync(path.join(gradersDir, g), 'utf8');
        const gfm = parseFrontmatter(text);
        if (!gfm.present) add('error', 'graders', `${name}/${g}: missing frontmatter`);
        if (gfm.duplicateKeys?.length) add('error', 'graders', `${name}/${g}: duplicate frontmatter keys`);
        if (gfm.malformedLines?.length) add('error', 'graders', `${name}/${g}: malformed frontmatter lines`);
        for (const key of gfm.rawKeys || []) if (!GRADER_KEYS.has(key)) add('error', 'graders', `${name}/${g}: unknown frontmatter key ${key}`);
        if (!GRADER_TYPES.has(gfm.data.type)) add('error', 'graders', `${name}/${g}: type must be one of ${[...GRADER_TYPES].join(', ')}`);
        if (!GRADER_FOCUS.has(gfm.data.focus)) add('error', 'graders', `${name}/${g}: focus must be one of ${[...GRADER_FOCUS].join(', ')}`);
        const w = String(gfm.data.weight ?? '').trim();
        const weight = Number(w);
        if (!/^\d+(?:\.\d+)?$/.test(w) || !Number.isFinite(weight) || weight <= 0 || weight > 10) add('error', 'graders', `${name}/${g}: weight must be a number > 0 and <= 10`);
        if (!gfm.body.trim()) add('error', 'graders', `${name}/${g}: grader body empty`);
      }
    }
  }

  const triggerPath = path.join(evalsDir, 'trigger-evals.json');
  const triggerStat = safeStat(triggerPath);
  if (!triggerStat || !triggerStat.isFile()) {
    add('error', 'trigger', 'missing evals/trigger-evals.json');
  } else {
    try {
      const data = JSON.parse(fs.readFileSync(triggerPath, 'utf8').replace(/^\uFEFF/, ''));
      if (!Array.isArray(data)) throw new Error('must be an array');
      const positives = data.filter((x) => x?.should_trigger === true).length;
      const negatives = data.filter((x) => x?.should_trigger === false).length;
      if (data.length < 20) add('error', 'trigger', `need at least 20 trigger queries; found ${data.length}`);
      if (positives < 8) add('error', 'trigger', `need at least 8 should-trigger queries; found ${positives}`);
      if (negatives < 8) add('error', 'trigger', `need at least 8 should-not-trigger queries; found ${negatives}`);
      if (Math.abs(positives - negatives) > 2) add('error', 'trigger', `trigger set should be balanced (found ${positives} positive, ${negatives} negative)`);
      const seen = new Set();
      for (const [index, item] of data.entries()) {
        if (!item || typeof item !== 'object' || Array.isArray(item)) { add('error', 'trigger', `query ${index} must be an object`); continue; }
        for (const key of Object.keys(item)) if (!['query', 'should_trigger'].includes(key)) add('error', 'trigger', `query ${index} has unknown key ${key}`);
        if (typeof item.query !== 'string' || !item.query.trim()) add('error', 'trigger', 'each trigger item needs a non-empty query');
        if (typeof item.should_trigger !== 'boolean') add('error', 'trigger', 'each trigger item needs boolean should_trigger');
        const normalized = String(item.query || '').trim().toLowerCase().replace(/\s+/g, ' ');
        if (seen.has(normalized)) add('error', 'trigger', `duplicate trigger query: ${item.query}`);
        seen.add(normalized);
      }
    } catch (error) {
      add('error', 'trigger', `trigger-evals.json invalid: ${error.message}`);
    }
  }
  return { ok: errors.length === 0, errors, warnings };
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
    console.error(`validate-evals: ${error.message}`);
    console.error('Usage: node scripts/validate-evals.mjs [--root <dir>] [--json]');
    process.exitCode = 2;
    return;
  }
  if (args.help) { console.log('Usage: node scripts/validate-evals.mjs [--root <dir>] [--json]'); return; }
  const stat = safeStat(args.root);
  if (!stat || !stat.isDirectory()) {
    console.error(`validate-evals: root directory not found: ${args.root}`);
    process.exitCode = 2;
    return;
  }
  const result = validateEvals(args.root);
  if (args.json) console.log(JSON.stringify(result, null, 2));
  else {
    console.log(`${result.ok ? 'PASS' : 'FAIL'} validate-evals: ${result.errors.length} errors, ${result.warnings.length} warnings`);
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
