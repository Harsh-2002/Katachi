import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateSkill } from '../scripts/validate-skill.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

test('design scales cover token layers, sizing/density, layering, motion and data-viz parameters', () => {
  const text = read('references/design-scales.md');
  const required = [
    /## 1\. Token architecture/,
    /## 2\. Typography scale/,
    /## 3\. Spacing, sizing and layout scale/,
    /## 4\. Radius, borders, elevation and z-index/,
    /## 5\. Color roles, contrast and data-visualization palettes/,
    /## 6\. Motion scale/,
    /## 7\. Iconography, brand marks and assets/,
    /## 8\. Density, breakpoints and parameter checklist/,
    /## 9\. Verification checks for scales/,
    /token parity/i,
    /density/i,
    /forced-colors/i,
    /data-viz/i,
    /z-index/i,
    /reduced motion/i,
  ];
  for (const re of required) assert.match(text, re, `design-scales.md missing ${re}`);
});

test('component inventory covers actions, forms, overlays, data display, media/chat and layout acceptance', () => {
  const text = read('references/components.md');
  const required = [
    /## 1\. Component contract/,
    /## 2\. Actions and navigation controls/,
    /## 3\. Forms and inputs/,
    /## 4\. Overlays and feedback/,
    /## 5\. Data display and content components/,
    /## 6\. Media and conversational components/,
    /## 7\. Layout primitives and responsive patterns/,
    /## 8\. Component acceptance checklist/,
    /### Button/,
    /### Select, combobox/,
    /### File upload/,
    /### Dialog and alert dialog/,
    /### Data table/,
    /### Charts and data visualization/,
    /### Audio and video player/,
    /### Chat, assistant and streaming surfaces/,
    /keyboard/i,
    /screen reader/i,
    /320/,
  ];
  for (const re of required) assert.match(text, re, `components.md missing ${re}`);
});

test('scenario guide covers parameter model, archetypes, modifiers and gap-audit procedure', () => {
  const text = read('references/scenarios.md');
  const required = [
    /## 1\. Parameter model/,
    /## 2\. Archetype selection matrix/,
    /## 3\. Detailed parameters by scenario/,
    /## 4\. Scenario modifiers/,
    /## 5\. Scenario selection and audit procedure/,
    /Operator console/,
    /Reading \/ library \/ archive/,
    /Create \/ editor \/ compose/,
    /Communicate \/ chat \/ assistant/,
    /Media player \/ recorder/,
    /Settings \/ account \/ security/,
    /Auth \/ onboarding \/ setup/,
    /Transaction \/ import \/ wizard/,
    /Analytics \/ dashboard \/ data-viz/,
    /Marketing \/ landing \/ portfolio/,
    /Offline \/ field capture/,
    /Embedded \/ native \/ hybrid/,
    /failure cost/i,
    /offline.*PWA/i,
    /synthetic/i,
  ];
  for (const re of required) assert.match(text, re, `scenarios.md missing ${re}`);
});

test('skill, guide, README, rubric and templates route the new scale/component/scenario references', () => {
  const skill = read('SKILL.md');
  for (const ref of ['references/design-scales.md', 'references/components.md', 'references/scenarios.md']) {
    assert.ok(skill.includes(ref), `SKILL.md must reference ${ref}`);
  }
  const guide = read('GUIDE.md');
  for (const ref of ['references/design-scales.md', 'references/components.md', 'references/scenarios.md', 'docs/GAP_AUDIT.md']) {
    assert.ok(guide.includes(ref), `GUIDE.md must reference ${ref}`);
  }
  assert.match(read('README.md'), /token scales[\s\S]*component behavior[\s\S]*scenario-specific/i);
  const audit = read('assets/audit-report.template.md');
  assert.match(audit, /Visual system, scales & tokens/);
  assert.match(audit, /Components & scenario coverage/);
  assert.match(audit, /Coverage checklist/);
  const profile = read('assets/design-profile.template.md');
  assert.match(profile, /## Scales and parameters/);
  assert.match(profile, /## Components and states/);
  assert.match(profile, /## Scenario and verification matrix/);
  const rubric = read('references/craft.md');
  assert.match(rubric, /Components & scenario coverage/);
  assert.match(rubric, /Visual system, scales & tokens/);
  assert.match(rubric, /design-scales\.md/);
});

test('mobile-native PWA guide covers phone app shell, PWA behavior, desktop adaptation and verification limits', () => {
  const text = read('references/pwa-mobile-native.md');
  const required = [
    /## 1\. Principles/,
    /## 2\. App shell and navigation/,
    /## 3\. Mobile-native interactions and controls/,
    /## 4\. Visual system and motion for app feel/,
    /## 5\. PWA platform behavior/,
    /## 6\. Desktop compatibility requirements/,
    /## 7\. Platform-specific notes/,
    /## 8\. Component and screen pattern mapping/,
    /## 9\. Verification matrix/,
    /## 10\. Anti-patterns/,
    /bottom tab/i,
    /safe-area-inset/,
    /beforeinstallprompt/,
    /apple-touch-startup-image/,
    /sidebar|navigation rail/i,
    /keyboard/i,
    /standalone/,
    /emulation/i,
  ];
  for (const re of required) assert.match(text, re, `pwa-mobile-native.md missing ${re}`);
  const skill = read('SKILL.md');
  assert.ok(skill.includes('references/pwa-mobile-native.md'), 'SKILL.md must route pwa-mobile-native.md');
  const guide = read('GUIDE.md');
  assert.ok(guide.includes('references/pwa-mobile-native.md'), 'GUIDE.md must list pwa-mobile-native.md');
  const validator = read('scripts/validate-skill.mjs');
  assert.ok(validator.includes("'references/pwa-mobile-native.md'"), 'pwa-mobile-native.md must be in required files');
});

test('offline PWA guide covers storage layers, downloads, outbox/conflicts, sync UX, security and testing', () => {
  const text = read('references/offline-pwa.md');
  const required = [
    /## 1\. Decide the offline contract first/,
    /## 2\. Storage architecture/,
    /## 3\. Explicit downloads/,
    /## 4\. Offline reads, writes and outbox sync/,
    /## 5\. Service worker and app update interactions/,
    /## 6\. Offline PWA testing and verification/,
    /## 7\. Offline PWA checklist/,
    /IndexedDB/,
    /Cache Storage/,
    /HttpOnly/,
    /idempotency/i,
    /conflict/i,
    /logout/i,
    /QuotaExceededError/,
    /setOffline/,
  ];
  for (const re of required) assert.match(text, re, `offline-pwa.md missing ${re}`);
  const guide = read('GUIDE.md');
  assert.ok(guide.includes('references/offline-pwa.md'), 'GUIDE.md must reference offline-pwa.md');
  const skill = read('SKILL.md');
  assert.ok(skill.includes('references/offline-pwa.md'), 'SKILL.md must route offline-pwa.md');
  const validator = read('scripts/validate-skill.mjs');
  assert.ok(validator.includes("'references/offline-pwa.md'"), 'offline-pwa.md must be required');
});

test('security hardening guide covers HttpOnly cookies, storage rules, CSRF/CORS/OIDC, PWA security and major/minor checklist', () => {
  const text = read('references/security-hardening.md');
  const required = [
    /## 1\. Threat model and priorities/,
    /## 2\. Authentication, session and token handling/,
    /## 3\. Client-side storage rules/,
    /## 4\. Output encoding, XSS, DOM and CSP/,
    /## 5\. Inputs, uploads, SSRF and injection/,
    /## 6\. PWA, service-worker and offline security/,
    /## 7\. Third-party code, dependencies and supply chain/,
    /## 8\. Major vs minor security checklist/,
    /## 9\. Verification and evidence/,
    /HttpOnly/,
    /Secure/,
    /SameSite/,
    /never in `localStorage`|never in localStorage|Never put auth tokens in localStorage/i,
    /CSRF/,
    /CORS/,
    /PKCE/,
    /Content Security Policy|CSP/,
    /Trusted Types/,
    /SSRF/,
    /Cache Storage/,
    /__Host-/,
    /P0\/P1/,
  ];
  for (const re of required) assert.match(text, re, `security-hardening.md missing ${re}`);
  const guide = read('GUIDE.md');
  assert.ok(guide.includes('references/security-hardening.md'), 'GUIDE.md must reference security-hardening.md');
  const skill = read('SKILL.md');
  assert.ok(skill.includes('references/security-hardening.md'), 'SKILL.md must route security-hardening.md');
  const validator = read('scripts/validate-skill.mjs');
  assert.ok(validator.includes("'references/security-hardening.md'"), 'security-hardening.md must be required');
});

test('skill package validates with the new required design references', () => {
  const result = validateSkill(ROOT);
  assert.equal(result.ok, true, JSON.stringify(result.errors));
  const validator = read('scripts/validate-skill.mjs');
  for (const ref of ['references/design-scales.md', 'references/components.md', 'references/scenarios.md']) {
    assert.ok(validator.includes(`'${ref}'`), `${ref} must be in required files`);
  }
});
