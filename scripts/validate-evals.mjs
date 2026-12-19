#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseFrontmatter } from './validate-skill.mjs';

export function validateEvals(root) {
  const errors = [];
  const warnings = [];
  const add = (severity, rule, message) => (severity === 'error' ? errors : warnings).push({ rule, message });
  const evalsDir = path.join(root, 'evals');
  const casesDir = path.join(evalsDir, 'cases');
  if (!fs.existsSync(casesDir)) {
    add('error', 'cases', 'missing evals/cases directory');
  } else {
    const caseNames = fs.readdirSync(casesDir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort();
    if (!caseNames.length) add('error', 'cases', 'no eval cases found');
    for (const name of caseNames) {
      if (!/^[a-z][a-z0-9-]*$/.test(name)) add('error', 'case-name', `${name} must be lowercase letters/digits/hyphens starting with a letter`);
      if (['files', 'results', 'mocks', 'node_modules', 'true', 'false', 'null'].includes(name)) add('error', 'case-name', `${name} is reserved`);
      const dir = path.join(casesDir, name);
      const promptPath = path.join(dir, 'prompt.md');
      if (!fs.existsSync(promptPath)) { add('error', 'prompt', `${name}: missing prompt.md`); continue; }
      const prompt = fs.readFileSync(promptPath, 'utf8');
      const fm = parseFrontmatter(prompt);
      if (!fm.present) add('error', 'prompt', `${name}: prompt.md needs frontmatter`);
      for (const key of Object.keys(fm.rawKeys ? Object.fromEntries(fm.rawKeys.map((k) => [k, true])) : {})) {
        if (!['tags', 'max_turns', 'timeout_seconds', 'allowed_tools'].includes(key)) add('error', 'prompt', `${name}: unknown prompt frontmatter key ${key}`);
      }
      if (!fm.body.trim()) add('error', 'prompt', `${name}: prompt body is empty`);
      const casePath = path.join(dir, 'case.yaml');
      if (!fs.existsSync(casePath)) { add('error', 'case', `${name}: missing case.yaml`); continue; }
      const yaml = fs.readFileSync(casePath, 'utf8');
      if (!/^schema_version:\s*["']1\.1["']\s*$/m.test(yaml)) add('error', 'case', `${name}: case.yaml schema_version must be "1.1"`);
      if (!new RegExp(`^name:\\s*${name}\\s*$`, 'm').test(yaml)) add('error', 'case', `${name}: case.yaml name must match folder`);
      if (!/^expected_outcome:\s*\|\s*$/m.test(yaml)) add('error', 'case', `${name}: case.yaml expected_outcome block required`);
      const gradersDir = path.join(dir, 'graders');
      if (!fs.existsSync(gradersDir)) { add('error', 'graders', `${name}: missing graders/`); continue; }
      const graders = fs.readdirSync(gradersDir).filter((f) => f.endsWith('.md'));
      if (!graders.length) add('error', 'graders', `${name}: no grader markdown files`);
      for (const g of graders) {
        const text = fs.readFileSync(path.join(gradersDir, g), 'utf8');
        const gfm = parseFrontmatter(text);
        if (!gfm.present) add('error', 'graders', `${name}/${g}: missing frontmatter`);
        const required = ['type', 'focus', 'weight'];
        for (const key of required) if (!gfm.data[key]) add('error', 'graders', `${name}/${g}: missing ${key}`);
        if (!gfm.body.trim()) add('error', 'graders', `${name}/${g}: grader body empty`);
      }
    }
  }

  const triggerPath = path.join(evalsDir, 'trigger-evals.json');
  if (!fs.existsSync(triggerPath)) {
    add('error', 'trigger', 'missing evals/trigger-evals.json');
  } else {
    try {
      const data = JSON.parse(fs.readFileSync(triggerPath, 'utf8'));
      if (!Array.isArray(data)) throw new Error('must be an array');
      const positives = data.filter((x) => x?.should_trigger === true).length;
      const negatives = data.filter((x) => x?.should_trigger === false).length;
      if (data.length < 20) add('error', 'trigger', `need at least 20 trigger queries; found ${data.length}`);
      if (positives < 8) add('error', 'trigger', `need at least 8 should-trigger queries; found ${positives}`);
      if (negatives < 8) add('error', 'trigger', `need at least 8 should-not-trigger queries; found ${negatives}`);
      const seen = new Set();
      for (const item of data) {
        if (!item || typeof item.query !== 'string' || !item.query.trim()) add('error', 'trigger', 'each trigger item needs a non-empty query');
        if (typeof item?.should_trigger !== 'boolean') add('error', 'trigger', 'each trigger item needs boolean should_trigger');
        if (seen.has(item?.query)) add('error', 'trigger', `duplicate trigger query: ${item.query}`);
        seen.add(item?.query);
      }
    } catch (error) {
      add('error', 'trigger', `trigger-evals.json invalid: ${error.message}`);
    }
  }
  return { ok: errors.length === 0, errors, warnings };
}

function main() {
  const args = process.argv.slice(2);
  const rootIndex = args.indexOf('--root');
  const root = path.resolve(args.find((a) => a.startsWith('--root='))?.slice(7) || (rootIndex >= 0 ? args[rootIndex + 1] : path.dirname(fileURLToPath(import.meta.url)) + '/..'));
  const result = validateEvals(root);
  if (args.includes('--json')) console.log(JSON.stringify(result, null, 2));
  else {
    console.log(`${result.ok ? 'PASS' : 'FAIL'} validate-evals: ${result.errors.length} errors, ${result.warnings.length} warnings`);
    for (const e of result.errors) console.log(`  ERROR ${e.rule}: ${e.message}`);
    for (const w of result.warnings) console.log(`  WARN  ${w.rule}: ${w.message}`);
  }
  process.exitCode = result.ok ? 0 : 1;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) main();
