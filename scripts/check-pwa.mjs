#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SW_CANDIDATES = [
  'src/service-worker/index.ts',
  'src/service-worker/index.js',
  'src/service-worker.ts',
  'src/service-worker.js',
  'src/sw.ts',
  'src/sw.js',
  'service-worker.js',
  'service-worker.ts',
  'sw.js',
  'static/sw.js',
  'static/sw.ts',
  'static/service-worker.js',
  'public/sw.js',
  'public/service-worker.js',
  'frontend/static/sw.js',
  'frontend/public/sw.js',
  'frontend/public/service-worker.js',
  'frontend/sw.js',
  'frontend/src/service-worker.ts',
  'frontend/src/service-worker.js',
  'frontend/src/service-worker/index.ts',
  'frontend/src/service-worker/index.js',
  'web/public/sw.js',
  'web/static/sw.js',
  'web/src/service-worker.ts',
  'web/src/service-worker.js',
  'web/dist/sw.js',
  'frontend/dist/sw.js',
  'dist/sw.js',
  'build/sw.js'
];
const HTML_CANDIDATES = [
  'index.html', 'src/index.html', 'src/app.html', 'frontend/index.html', 'frontend/src/app.html',
  'frontend/public/index.html', 'web/index.html', 'web/app.html', 'web/public/index.html', 'public/index.html'
];
const PUBLIC_DIRS = ['static', 'public', 'frontend/static', 'frontend', 'frontend/public', 'web/public', 'web/static', 'src'];
const SKIP_DISCOVERY_DIRS = new Set(['node_modules', '.git', 'dist', 'build', 'target', '.svelte-kit', 'coverage', 'test-results', 'vendor', '.next', '.nuxt', '.output', 'evals/results']);
const NAMED_COLORS = new Set((
  'aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood ' +
  'cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray ' +
  'darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen ' +
  'darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue ' +
  'firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew ' +
  'hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan ' +
  'lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray ' +
  'lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid ' +
  'mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream ' +
  'mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen ' +
  'paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown ' +
  'royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow ' +
  'springgreen steelblue tan teal thistle tomato transparent turquoise violet wheat white whitesmoke yellow yellowgreen ' +
  'currentcolor'
).split(' '));

function parseArgs(argv) {
  const out = { tier: 'shell', json: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const need = () => {
      if (i + 1 >= argv.length || argv[i + 1].startsWith('--')) throw new Error(`missing value for ${a}`);
      return argv[++i];
    };
    if (a === '--help' || a === '-h') out.help = true;
    else if (a === '--root') out.root = need();
    else if (a.startsWith('--root=')) out.root = a.slice(7);
    else if (a === '--tier') out.tier = need();
    else if (a.startsWith('--tier=')) out.tier = a.slice(8);
    else if (a === '--manifest') out.manifest = need();
    else if (a.startsWith('--manifest=')) out.manifest = a.slice(11);
    else if (a === '--service-worker') out.serviceWorker = need();
    else if (a.startsWith('--service-worker=')) out.serviceWorker = a.slice(17);
    else if (a === '--json') out.json = true;
    else throw new Error(`unknown option: ${a}`);
  }
  if (!out.help && out.tier !== 'shell' && out.tier !== 'full') throw new Error('--tier must be shell or full');
  return out;
}

function findFirst(root, candidates) {
  for (const rel of candidates) {
    const p = path.join(root, rel);
    if (fs.existsSync(p) && fs.statSync(p).isFile()) return p;
  }
  return null;
}

function discoverWebmanifests(root, dir = root, out = []) {
  let entries = [];
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; }
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    if (SKIP_DISCOVERY_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) discoverWebmanifests(root, full, out);
    else if (entry.isFile() && /\.webmanifest$/i.test(entry.name)) out.push(path.resolve(full));
  }
  return out;
}

function relativeOrName(root, p) {
  return path.relative(root, p).split(path.sep).join('/');
}

// Tokenizes JavaScript enough to separate comments/strings/regex literals from executable code.
// Returns {code, bare}: code has comments removed but strings intact; bare blanks string/regex contents
// while preserving offsets so handler-brace analysis and call checks cannot be fooled by comments/strings.
export function lexJs(text) {
  let code = '';
  let bare = '';
  let i = 0;
  let prevChar = '';
  let prevWord = '';
  let lastWasValue = false;
  const REGEX_KEYWORDS = new Set(['return', 'case', 'throw', 'else', 'do', 'typeof', 'instanceof', 'in', 'of', 'void', 'delete', 'new', 'yield', 'await', 'if', 'while', 'for', 'with']);
  const OPERATOR_CHARS = new Set('([{,:;=!?&|+-*%^~<>'.split(''));
  const appendBoth = (s) => { code += s; bare += s; };
  const appendBlank = (s) => {
    const blank = s.replace(/[^\n\r]/g, ' ');
    code += blank;
    bare += blank;
  };
  const appendQuoted = (s) => {
    code += s;
    if (s.length >= 2) bare += s[0] + ' '.repeat(s.length - 2) + s[s.length - 1];
    else bare += s;
  };
  while (i < text.length) {
    const ch = text[i];
    const next = text[i + 1];
    if (ch === '/' && next === '/') {
      let j = i + 2;
      while (j < text.length && text[j] !== '\n' && text[j] !== '\r') j++;
      appendBlank(text.slice(i, j));
      i = j;
      continue;
    }
    if (ch === '/' && next === '*') {
      let j = i + 2;
      while (j < text.length && !(text[j] === '*' && text[j + 1] === '/')) j++;
      j = Math.min(text.length, j + 2);
      appendBlank(text.slice(i, j));
      i = j;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      let j = i + 1;
      while (j < text.length) {
        if (text[j] === '\\') { j += 2; continue; }
        if (text[j] === ch) { j++; break; }
        j++;
      }
      const raw = text.slice(i, j);
      appendQuoted(raw);
      i = j;
      prevChar = 's'; prevWord = ''; lastWasValue = true;
      continue;
    }
    if (ch === '/') {
      const regexAllowed = !lastWasValue || REGEX_KEYWORDS.has(prevWord);
      if (regexAllowed) {
        let j = i + 1;
        let inClass = false;
        let closed = false;
        while (j < text.length) {
          const c = text[j];
          if (c === '\\') { j += 2; continue; }
          if (c === '[') inClass = true;
          else if (c === ']') inClass = false;
          else if (c === '/' && !inClass) { j++; closed = true; break; }
          else if (c === '\n' || c === '\r') break;
          j++;
        }
        if (closed) {
          while (j < text.length && /[a-z]/i.test(text[j])) j++;
          const raw = text.slice(i, j);
          code += raw;
          bare += raw[0] + ' '.repeat(Math.max(0, raw.length - 2)) + raw[raw.length - 1];
          i = j;
          prevChar = 's'; prevWord = ''; lastWasValue = true;
          continue;
        }
      }
    }
    if (/[A-Za-z0-9_$]/.test(ch)) {
      let j = i + 1;
      while (j < text.length && /[A-Za-z0-9_$.-]/.test(text[j])) j++;
      const tok = text.slice(i, j);
      appendBoth(tok);
      i = j;
      if (/^[A-Za-z_$]/.test(tok) && REGEX_KEYWORDS.has(tok)) { prevChar = 'k'; prevWord = tok; lastWasValue = false; }
      else { prevChar = 'v'; prevWord = ''; lastWasValue = true; }
      continue;
    }
    appendBoth(ch);
    if (OPERATOR_CHARS.has(ch) || ch === '.') { prevChar = ch; prevWord = ''; lastWasValue = false; }
    else if (/\s/.test(ch)) { /* preserve state */ }
    else { prevChar = ch; prevWord = ''; lastWasValue = ch === ')' || ch === ']'; }
    i++;
  }
  return { code, bare };
}

function handlerRanges(code, bare) {
  const ranges = [];
  const addRange = (type, openIndex, start) => {
    if (openIndex < 0) return;
    let depth = 0;
    let end = -1;
    for (let j = openIndex; j < bare.length; j++) {
      if (bare[j] === '{') depth++;
      else if (bare[j] === '}') { depth--; if (depth === 0) { end = j; break; } }
    }
    if (end > openIndex) ranges.push({ type, start, end });
  };
  const re = /addEventListener\s*\(\s*['"](install|activate|message|fetch)['"]\s*,/g;
  for (const m of code.matchAll(re)) {
    const brace = bare.indexOf('{', m.index + m[0].length);
    if (brace >= 0) addRange(m[1], brace, m.index);
  }
  for (const m of code.matchAll(/\bonmessage\s*=/g)) {
    const brace = bare.indexOf('{', m.index + m[0].length);
    if (brace >= 0) addRange('message', brace, m.index);
  }
  for (const m of code.matchAll(/\bonfetch\s*=/g)) {
    const brace = bare.indexOf('{', m.index + m[0].length);
    if (brace >= 0) addRange('fetch', brace, m.index);
  }
  return ranges;
}

function enclosingHandler(ranges, pos) {
  const containing = ranges.filter((r) => r.start <= pos && pos <= r.end).sort((a, b) => (a.end - a.start) - (b.end - b.start));
  return containing[0] || null;
}

const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngInfo(file) {
  try {
    const buf = fs.readFileSync(file);
    const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    if (buf.length < 33 || !buf.subarray(0, 8).equals(sig)) return null;
    let offset = 8;
    let width = 0;
    let height = 0;
    let sawIHDR = false;
    let sawIDAT = false;
    let sawIEND = false;
    while (offset + 12 <= buf.length) {
      const length = buf.readUInt32BE(offset);
      if (length > buf.length - offset - 12) return null;
      const type = buf.toString('ascii', offset + 4, offset + 8);
      const data = buf.subarray(offset + 8, offset + 8 + length);
      const stored = buf.readUInt32BE(offset + 8 + length);
      if (crc32(buf.subarray(offset + 4, offset + 8 + length)) !== stored) return null;
      if (!sawIHDR) {
        if (type !== 'IHDR' || length !== 13) return null;
        width = data.readUInt32BE(0);
        height = data.readUInt32BE(4);
        const bitDepth = data[8];
        const colorType = data[9];
        if (!width || !height) return null;
        if (![1, 2, 4, 8, 16].includes(bitDepth)) return null;
        if (![0, 2, 3, 4, 6].includes(colorType)) return null;
        sawIHDR = true;
      } else if (type === 'IHDR') return null;
      else if (type === 'IDAT') sawIDAT = true;
      else if (type === 'IEND') {
        if (length !== 0) return null;
        sawIEND = true;
        offset += 12;
        break;
      }
      offset += 12 + length;
    }
    if (!sawIHDR || !sawIDAT || !sawIEND || offset !== buf.length) return null;
    return { width, height };
  } catch { return null; }
}

function hasIconSize(icons, size) {
  return icons.some((icon) => typeof icon?.sizes === 'string' && icon.sizes.split(/\s+/).includes(size));
}

function validColor(value) {
  if (typeof value !== 'string') return false;
  const v = value.trim();
  if (!v) return false;
  if (NAMED_COLORS.has(v.toLowerCase())) return true;
  if (/^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(v)) return true;
  const fn = /^([a-z]+)\(([^()]*)\)$/i.exec(v);
  if (!fn) return false;
  const name = fn[1].toLowerCase();
  const inner = fn[2].trim();
  if (name === 'rgb' || name === 'rgba') return /^\d*\.?\d+%?(?:[\s,/]+\d*\.?\d+%?){2,3}(?:\s*\/\s*\d*\.?\d+%?)?$/i.test(inner);
  if (name === 'hsl' || name === 'hsla') {
    return /^(?:\d*\.?\d+(?:deg|rad|grad|turn)?|none)(?:[\s,/]+(?:\d*\.?\d+%|none)){2}(?:\s*\/\s*(?:\d*\.?\d+%?|none))?$/i.test(inner);
  }
  if (['hwb', 'lab', 'lch', 'oklab', 'oklch', 'color'].includes(name)) {
    if (!/^[0-9a-z.%+\-/\s,]+$/i.test(inner)) return false;
    const words = inner.match(/[a-z][a-z0-9-]*/gi) || [];
    const allowed = new Set(['deg', 'rad', 'grad', 'turn', 'none', 'srgb', 'display-p3', 'a98-rgb', 'prophoto-rgb', 'rec2020', 'xyz', 'xyz-d50', 'xyz-d65', 'oklab', 'oklch', 'lab', 'lch']);
    return words.every((w) => allowed.has(w.toLowerCase()));
  }
  return false;
}

function validateManifestUrl(value, field, add) {
  if (typeof value !== 'string' || !value.trim()) return false;
  const v = value.trim();
  if (/\s/.test(v)) { add('error', 'manifest', `${field} must not contain whitespace`); return false; }
  if (/^(?:javascript|data|blob|file):/i.test(v)) { add('error', 'manifest', `${field} uses a forbidden URL scheme`); return false; }
  if (v.startsWith('//')) { add('error', 'manifest', `${field} must not be protocol-relative`); return false; }
  if (/^http:\/\//i.test(v) && !/^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?(?:\/|$)/i.test(v)) {
    add('error', 'manifest', `${field} must use HTTPS (except localhost development)`);
    return false;
  }
  try { new URL(v, 'https://manifest.invalid/manifest.webmanifest'); return true; }
  catch { add('error', 'manifest', `${field} is not a valid URL`); return false; }
}

function validateManifest(manifest, root, manifestPath, add) {
  const required = ['name', 'short_name', 'description', 'id', 'start_url', 'scope', 'display', 'theme_color', 'background_color'];
  for (const key of required) {
    if (!manifest || typeof manifest[key] !== 'string' || !manifest[key].trim()) add('error', 'manifest', `manifest missing required field "${key}"`);
  }
  if (manifest?.display && !['standalone', 'minimal-ui', 'fullscreen'].includes(manifest.display)) {
    add('error', 'manifest', `manifest display should be standalone/minimal-ui/fullscreen (found ${manifest.display})`);
  }
  validateManifestUrl(manifest?.id, 'id', add);
  const startOk = validateManifestUrl(manifest?.start_url, 'start_url', add);
  const scopeOk = validateManifestUrl(manifest?.scope, 'scope', add);
  if (typeof manifest?.theme_color === 'string' && !validColor(manifest.theme_color)) add('error', 'manifest', `theme_color is not a valid CSS color: ${manifest.theme_color}`);
  if (typeof manifest?.background_color === 'string' && !validColor(manifest.background_color)) add('error', 'manifest', `background_color is not a valid CSS color: ${manifest.background_color}`);

  // Resolve scope/start_url (absolute, root-relative, ./ or plain relative) and check containment.
  if (startOk && scopeOk && typeof manifest.start_url === 'string' && typeof manifest.scope === 'string') {
    const rawStart = manifest.start_url.trim();
    const rawScope = manifest.scope.trim();
    const startAbs = /^https?:\/\//i.test(rawStart);
    const scopeAbs = /^https?:\/\//i.test(rawScope);
    const fake = 'https://app.invalid/manifest.webmanifest';
    let scopeUrl;
    let startUrl;
    try {
      scopeUrl = scopeAbs ? new URL(rawScope) : new URL(rawScope, fake);
      if (startAbs) startUrl = new URL(rawStart);
      else if (rawScope.startsWith('/') && !rawStart.startsWith('/')) {
        startUrl = new URL(rawStart, scopeUrl.origin + scopeUrl.pathname);
      } else {
        const startOrigin = scopeAbs ? scopeUrl.origin : 'https://app.invalid';
        startUrl = new URL(rawStart, `${startOrigin}/manifest.webmanifest`);
      }
      if (startAbs && !scopeAbs) scopeUrl = new URL(rawScope, startUrl.origin + '/manifest.webmanifest');
      if (startAbs && scopeAbs) {
        if (startUrl.origin !== scopeUrl.origin) add('error', 'manifest', 'start_url and scope must share an origin');
      }
      const scopePath = scopeUrl.pathname;
      const prefix = scopePath.endsWith('/') ? scopePath : `${scopePath}/`;
      if (!(startUrl.pathname === scopePath || startUrl.pathname.startsWith(prefix) || scopePath === '/')) {
        add('error', 'manifest', `start_url "${manifest.start_url}" is outside scope "${manifest.scope}"`);
      }
    } catch { /* URL errors already reported */ }
  }

  const icons = Array.isArray(manifest?.icons) ? manifest.icons : [];
  if (!icons.length) add('error', 'manifest', 'manifest has no icons');
  const hasAny = (size) => icons.some((i) => i?.type === 'image/png' && hasIconSize([i], size) && (!i.purpose || String(i.purpose).split(/\s+/).includes('any')));
  const hasMaskable = (size) => icons.some((i) => i?.type === 'image/png' && hasIconSize([i], size) && String(i.purpose || '').split(/\s+/).includes('maskable'));
  for (const size of ['192x192', '512x512']) {
    if (!hasAny(size)) add('error', 'manifest', `manifest icons missing ${size} PNG purpose "any"`);
  }
  if (!hasMaskable('512x512')) add('error', 'manifest', 'manifest lacks a 512x512 maskable PNG icon');
  if (!icons.some((i) => i?.type === 'image/png')) add('error', 'manifest', 'manifest must include PNG icons');
  if (icons.some((i) => typeof i?.purpose === 'string' && i.purpose.trim().split(/\s+/).includes('any') && i.purpose.trim().split(/\s+/).includes('maskable'))) {
    add('warning', 'manifest', 'icon purpose combines "any maskable"; provide separate icons for best masking');
  }

  const rootDirs = PUBLIC_DIRS.map((d) => path.join(root, d));
  const base = path.dirname(manifestPath);
  const rootResolved = path.resolve(root);
  for (const icon of icons) {
    if (!icon?.src || typeof icon.src !== 'string') { add('error', 'manifest', 'icon entry missing src'); continue; }
    if (/^https?:\/\//i.test(icon.src) || icon.src.startsWith('//')) { add('error', 'manifest', `icon must be self-hosted/local, not remote: ${icon.src}`); continue; }
    const rawSrc = icon.src.split(/[?#]/)[0].replace(/^\//, '');
    if (rawSrc.split('/').includes('..')) { add('error', 'manifest', `icon path must not traverse directories: ${icon.src}`); continue; }
    const candidates = [path.join(base, rawSrc), ...rootDirs.map((d) => path.join(d, rawSrc))];
    const found = candidates.find((p) => fs.existsSync(p) && fs.statSync(p).isFile() && (path.resolve(p) === rootResolved || path.resolve(p).startsWith(rootResolved + path.sep)));
    if (!found) { add('error', 'manifest', `icon file not found next to manifest/public dirs: ${icon.src}`); continue; }
    if (icon.type === 'image/png' || /\.png$/i.test(rawSrc)) {
      const info = pngInfo(found);
      if (!info) { add('error', 'manifest', `icon is not a valid PNG: ${icon.src}`); continue; }
      const declared = typeof icon.sizes === 'string' ? icon.sizes.match(/\d+x\d+/g) || [] : [];
      if (declared.length && !declared.includes(`${info.width}x${info.height}`)) {
        add('error', 'manifest', `icon ${icon.src} is ${info.width}x${info.height} but manifest declares ${icon.sizes}`);
      }
    }
  }
}

function findServiceWorkerRegistration(root, swPath) {
  const relSw = swPath ? path.relative(root, swPath).split(path.sep).join('/') : '';
  // SvelteKit automatically registers `src/service-worker.{js,ts}` / index variants.
  if (/^src\/service-worker(?:\/index)?\.[jt]s$/.test(relSw)) return `sveltekit:${relSw}`;
  const exts = /\.(?:html?|js|mjs|ts|svelte|vue|tsx|jsx)$/i;
  const stack = [root];
  while (stack.length) {
    const dir = stack.pop();
    let entries = [];
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { continue; }
    for (const entry of entries) {
      if (['node_modules', '.git', 'build', 'target', 'dist', '.svelte-kit', 'test-results', 'coverage', 'vendor', 'evals', 'tests', 'test', '__tests__'].includes(entry.name)) continue;
      const p = path.join(dir, entry.name);
      if (entry.isDirectory()) stack.push(p);
      else if (entry.isFile() && exts.test(entry.name)) {
        try {
          if (fs.statSync(p).size > 1024 * 1024) continue;
          const text = fs.readFileSync(p, 'utf8');
          if (/serviceWorker\s*(?:\?\.)?\.?\s*register\s*\(|serviceWorker\.register\s*\(|registerSW\s*\(|virtual:pwa-register|useRegisterSW|workbox-window/.test(text)) return p;
        } catch { /* skip */ }
      }
    }
  }
  return null;
}

export function checkPwa({ root, tier = 'shell', manifest, serviceWorker }) {
  const errors = [];
  const warnings = [];
  const info = [];
  const add = (severity, rule, message) => (severity === 'error' ? errors : severity === 'warning' ? warnings : info).push({ rule, message });
  const resolvedRoot = path.resolve(root);
  const emptyResult = (errs) => ({
    ok: false, root: resolvedRoot, tier, manifest: null, manifests: [], serviceWorker: null, errors: errs, warnings, info
  });
  if (!fs.existsSync(resolvedRoot) || !fs.statSync(resolvedRoot).isDirectory()) {
    return emptyResult([{ rule: 'root', message: `root not found: ${resolvedRoot}` }]);
  }

  let manifestPath = null;
  let manifestPaths = [];
  if (manifest) {
    const p = path.resolve(resolvedRoot, manifest);
    if (!fs.existsSync(p) || !fs.statSync(p).isFile()) add('error', 'manifest', `explicit manifest path not found: ${manifest}`);
    else { manifestPath = p; manifestPaths = [p]; }
  } else {
    manifestPaths = discoverWebmanifests(resolvedRoot);
    manifestPath = manifestPaths[0] || null;
  }

  if (!manifestPaths.length) {
    add('error', 'manifest', 'no manifest.webmanifest/site.webmanifest found');
  } else {
    for (const p of manifestPaths) {
      const rel = relativeOrName(resolvedRoot, p);
      const fileAdd = (severity, rule, message) => add(severity, rule, `${rel}: ${message}`);
      try {
        const raw = fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, '');
        const data = JSON.parse(raw);
        validateManifest(data, resolvedRoot, p, fileAdd);
      } catch (error) {
        add('error', 'manifest', `${rel}: manifest JSON invalid: ${error.message}`);
      }
    }
  }

  let swPath = null;
  if (serviceWorker) {
    const p = path.resolve(resolvedRoot, serviceWorker);
    if (!fs.existsSync(p) || !fs.statSync(p).isFile()) add('error', 'service-worker', `explicit service worker path not found: ${serviceWorker}`);
    else swPath = p;
  } else {
    swPath = findFirst(resolvedRoot, SW_CANDIDATES);
    if (!swPath) {
      const themesDir = path.join(resolvedRoot, 'themes');
      if (fs.existsSync(themesDir) && fs.statSync(themesDir).isDirectory()) {
        for (const theme of fs.readdirSync(themesDir).sort()) {
          for (const name of ['sw.js', 'service-worker.js']) {
            const p = path.join(themesDir, theme, 'static', name);
            if (fs.existsSync(p) && fs.statSync(p).isFile()) { swPath = p; break; }
          }
          if (swPath) break;
        }
      }
    }
  }
  if (!swPath) {
    add('error', 'service-worker', 'no service worker found');
  } else {
    const raw = fs.readFileSync(swPath, 'utf8').replace(/^\uFEFF/, '');
    const { code, bare } = lexJs(raw);
    const ranges = handlerRanges(code, bare);
    const hasFetch = ranges.some((r) => r.type === 'fetch');
    const hasMessage = ranges.some((r) => r.type === 'message') || /\bonmessage\s*=/.test(bare);
    if (!/(?:caches\.open\s*\(|caches\.keys\s*\(|\.put\s*\(|\.add(?:All)?\s*\()/.test(bare)) add('error', 'service-worker', 'service worker does not manage a Cache');
    if (!hasFetch) add('error', 'service-worker', 'service worker has no fetch handler');
    else if (!/(?:respondWith\s*\(|caches?\.match\s*\(|\bfetch\s*\()/.test(bare)) add('error', 'service-worker', 'fetch handler has no response/fetch/fallback logic');

    const hasDelete = /\bcaches\s*\.\s*delete\s*\(/.test(bare);
    const hasKeys = /\bcaches\s*\.\s*keys\s*\(/.test(bare);
    if (!hasDelete) add('error', 'service-worker', 'service worker never removes old caches (caches.delete)');
    else {
      const keysPos = bare.search(/\bcaches\s*\.\s*keys\s*\(/);
      const windowCode = keysPos >= 0 ? code.slice(keysPos, keysPos + 1400) : '';
      const scoped = hasKeys && /(?:\.startsWith|\.includes|\.indexOf)\s*\(|CACHE_PREFIX/.test(windowCode);
      if (!scoped) add('error', 'service-worker', 'cache cleanup does not filter by the app cache prefix/version');
    }

    const dangerousPaths = String.raw`\/api\/|\/auth(?:\/|['"\`])|\/login(?:\/|['"\`])|\/share\/|\/events\/|\/v1\/|\/pagefind\/|Authorization`;
    const cacheCall = new RegExp(String.raw`(?:cache(?:\.[A-Za-z]+)?\.(?:add(?:All)?|put)\s*\(|\.(?:add(?:All)?|put)\s*\()([^;]{0,600})`, 'gi');
    for (const m of code.matchAll(cacheCall)) {
      if (new RegExp(dangerousPaths, 'i').test(m[1] || '')) {
        add('error', 'service-worker', 'service worker appears to cache an API/auth/private response');
        break;
      }
    }
    if (/\/api\//.test(code)) add('warning', 'service-worker', 'service worker mentions /api/; confirm it is an exclusion and never cached');

    const skipCalls = [...bare.matchAll(/\bskipWaiting\s*\(/g)];
    if (skipCalls.length) {
      let bad = false;
      for (const m of skipCalls) {
        const holder = enclosingHandler(ranges, m.index);
        if (!holder) {
          if (hasMessage) { add('warning', 'service-worker', 'skipWaiting appears outside a message handler (verify it is only called after explicit user/idle intent)'); }
          else { add('error', 'service-worker', 'skipWaiting is present without a message handler; updates must wait for user/idle'); bad = true; break; }
        } else if (holder.type !== 'message') {
          add('error', 'service-worker', `skipWaiting appears inside the ${holder.type} handler; it must wait for an explicit message/idle path`);
          bad = true; break;
        }
      }
      if (!bad && skipCalls.some((m) => enclosingHandler(ranges, m.index)?.type === 'message')) {
        add('info', 'service-worker', 'skipWaiting guarded by a message handler (verify idle policy at runtime)');
      }
    }
    if (!/(?:message|SKIP_WAITING|update)/i.test(code)) add('warning', 'service-worker', 'no explicit update/message flow found');
    const cacheName = /(?:CACHE_PREFIX|CACHE_NAME|cacheName|cache-|shell-)/i.test(code);
    if (!cacheName) add('warning', 'service-worker', 'no versioned cache naming pattern found');

    const hasMethodGuard = /request\.method\s*!==?\s*['"]GET['"]|['"]GET['"]\s*!==?\s*request\.method|request\.method\s*===?\s*['"]GET['"]/.test(code);
    if (!hasMethodGuard) add('error', 'service-worker', 'fetch handler does not exclude non-GET requests');
    const hasOriginGuard = /\.origin\s*!==?\s*(?:self\.)?location\.origin|(?:self\.)?location\.origin\s*!==?[^;\n]*\.origin|request\.url\.startsWith\s*\(\s*(?:self\.)?location\.origin|new URL\([^)]*\)\.origin\s*!==?/.test(code);
    if (!hasOriginGuard) add('error', 'service-worker', 'fetch handler does not restrict to same-origin requests');
    const hasPrivateBypass = code.split(/\r?\n/).some((line) => !/console\./.test(line) && /['"`][^'"`]*\/(?:api|auth|login|share|events|pagefind)\//.test(line) && /if\s*\(|return|startsWith|includes|test\s*\(|===|!==/.test(line));
    if (!hasPrivateBypass) add('error', 'service-worker', 'fetch handler does not exclude API/auth/private routes');
    if (/(?:cache\.match|caches\.match)/.test(bare) && !/mode\s*===?\s*['"]navigate['"]|destination\s*===?\s*['"]document['"]/.test(code)) {
      add('warning', 'service-worker', 'no explicit navigation network-first guard found (verify navigation/offline fallback behavior)');
    }
    if (!/(?:offline|fallback)/i.test(code)) add('warning', 'service-worker', 'service worker has no offline/fallback navigation marker');

    if (tier === 'full') {
      let sawOfflineStore = false;
      const stack = [resolvedRoot];
      while (stack.length && !sawOfflineStore) {
        const dir = stack.pop();
        let entries = [];
        try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { continue; }
        for (const entry of entries) {
          if (['node_modules', '.git', 'build', 'target', 'dist', '.svelte-kit', 'test-results', 'tests', 'test', '__tests__', 'coverage', 'vendor', '.next', '.output'].includes(entry.name)) continue;
          const p = path.join(dir, entry.name);
          if (entry.isDirectory()) stack.push(p);
          else if (/\.(ts|js|svelte|vue|tsx|jsx|mjs)$/.test(entry.name)) {
            try {
              const text = lexJs(fs.readFileSync(p, 'utf8')).code;
              if (/(?:indexedDB|\bidb\b|localForage|openDB\s*\(|deleteDB\s*\()/.test(text)) { sawOfflineStore = true; break; }
            } catch { /* skip */ }
          }
        }
      }
      if (!sawOfflineStore) add('warning', 'offline-store', 'tier=full but no IndexedDB/offline store implementation found (heuristic)');
    }
  }

  if (swPath && !findServiceWorkerRegistration(resolvedRoot, swPath)) {
    add('error', 'service-worker-registration', 'no service worker registration found in app source (e.g. navigator.serviceWorker.register)');
  }

  let htmlSeen = false;
  let manifestLink = false;
  let manifestLinkMismatch = false;
  let themeColorSeen = false;
  let viewportSeen = false;
  let viewportFit = false;
  const manifestBases = new Set(manifestPaths.map((p) => path.basename(p).toLowerCase()));
  for (const rel of HTML_CANDIDATES) {
    const p = path.join(resolvedRoot, rel);
    if (!fs.existsSync(p) || !fs.statSync(p).isFile()) continue;
    htmlSeen = true;
    const text = fs.readFileSync(p, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
    for (const link of text.matchAll(/<link\b[^>]*>/gi)) {
      const tag = link[0];
      const relMatch = tag.match(/\brel\s*=\s*["']([^"']+)["']/i);
      if (!relMatch) continue;
      const rels = relMatch[1].toLowerCase().split(/\s+/);
      if (!rels.includes('manifest')) continue;
      const href = tag.match(/\bhref\s*=\s*["']([^"']+)["']/i)?.[1] || '';
      if (!href) continue;
      manifestLink = true;
      const base = path.basename(href.split(/[?#]/)[0]).toLowerCase();
      if (manifestPaths.length && base && !manifestBases.has(base)) manifestLinkMismatch = true;
    }
    if (/<meta\b[^>]*\bname\s*=\s*["']theme-color["']/i.test(text)) themeColorSeen = true;
    const vp = text.match(/<meta\b[^>]*\bname\s*=\s*["']viewport["'][^>]*>/i);
    if (vp) {
      viewportSeen = true;
      if (/viewport-fit\s*=\s*cover/i.test(vp[0])) viewportFit = true;
    }
  }
  if (htmlSeen && !manifestLink) add('warning', 'manifest-link', 'HTML source does not visibly link a manifest (check dynamic/runtime linking)');
  if (htmlSeen && manifestLinkMismatch) add('warning', 'manifest-link', 'HTML manifest link href does not match discovered manifest filename');
  if (htmlSeen && !themeColorSeen) add('warning', 'theme-color', 'HTML source has no <meta name="theme-color">');
  if (htmlSeen && !viewportSeen) add('warning', 'viewport-meta', 'HTML source has no viewport meta tag');
  if (htmlSeen && viewportSeen && !viewportFit) add('warning', 'viewport-fit', 'viewport meta lacks viewport-fit=cover (needed for safe-area insets in standalone PWA)');
  if (!htmlSeen) add('info', 'html', 'no root HTML candidate found; skip manifest-link/meta checks');

  return {
    ok: errors.length === 0,
    root: resolvedRoot,
    tier,
    manifest: manifestPath ? relativeOrName(resolvedRoot, manifestPath) : null,
    manifests: manifestPaths.map((p) => relativeOrName(resolvedRoot, p)),
    serviceWorker: swPath ? relativeOrName(resolvedRoot, swPath) : null,
    errors,
    warnings,
    info
  };
}

function usage() {
  console.error('Usage: node scripts/check-pwa.mjs --root <app-dir> [--tier shell|full] [--manifest path] [--service-worker path] [--json]');
}

function main() {
  let args;
  try { args = parseArgs(process.argv.slice(2)); }
  catch (error) { console.error(`check-pwa: ${error.message}`); usage(); process.exit(2); }
  if (args.help) { console.log('Usage: node scripts/check-pwa.mjs --root <app-dir> [--tier shell|full] [--manifest path] [--service-worker path] [--json]'); return; }
  if (!args.root) { usage(); process.exit(2); }
  const result = checkPwa(args);
  if (args.json) console.log(JSON.stringify(result, null, 2));
  else {
    console.log(`${result.ok ? 'PASS' : 'FAIL'} check-pwa: ${result.root} (tier=${result.tier}) manifests=${result.manifests?.length ?? 0} (${result.manifest ?? 'missing'}) sw=${result.serviceWorker ?? 'missing'} — ${result.errors.length} errors, ${result.warnings.length} warnings`);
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
