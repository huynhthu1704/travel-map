#!/usr/bin/env node
// REQ-073: one automatic check for every generated design, whichever route made it (portal or Claude session).
// The rules are those of compass/design-kit/INSTRUCTIONS.md. Run: node compass/check-design.mjs [design folder…]
// Without arguments it checks every compass/design/<folder>/design.md. npm test runs it (tests/designCheck.test.mjs).
import { readFileSync, readdirSync, existsSync, statSync, realpathSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const KIT_CSS = '../../design-kit/kit.css';
const KIT_JS = '../../design-kit/kit.js';
// Inline style may only place things (rule 2): no colour, font, shadow or border
const LAYOUT = /^(margin|padding|gap|row-gap|column-gap|width|height|min-width|max-width|min-height|max-height|flex|flex-[\w-]+|grid|grid-[\w-]+|align-[\w-]+|justify-[\w-]+|place-[\w-]+|order|position|top|left|right|bottom|inset|text-align|overflow|display)(-[\w-]+)?$/;
const EN_ATTRS = ['aria-label', 'aria-valuetext', 'placeholder', 'title', 'alt', 'value'];
// Allow-list (rule 2): only these elements and attributes; everything else fails, so no old HTML trick
// (<font color>, bgcolor, <body style> …) can bring in its own look
// Only elements that have no browser look of their own once the kit is loaded, or that the kit styles: no <mark>,
// <hr>, <table>, <progress>, <fieldset> … (they bring browser colours and borders). Headings, links and form
// fields must carry a kit class (KIT_CLASS_REQUIRED).
const ELEMENTS = new Set(('html head meta title link script body main header footer nav section article aside div span p ' +
  'h1 h2 h3 b strong i em small ul ol li a button input label select option textarea img br time figure figcaption ' +
  'svg g path circle rect line polyline polygon ellipse').split(' '));
const KIT_CLASS_REQUIRED = { h1: 'a text style such as dk-h1', h2: 'a text style such as dk-h2', h3: 'a text style such as dk-h3',
  a: 'dk-back or dk-btn (a plain link is browser blue; only inside .dk-toast is it styled)', button: 'dk-btn, dk-chip, dk-option or dk-switch',
  select: 'dk-input', textarea: 'dk-input' };
const TEXT_INPUT = /^(text|search|email|tel|url|number|password|date|time)$/;
// Attribute values are checked as the browser reads them: no character references (&#…; &colon; …) or control
// characters that the browser would decode into something else; write the character itself (only &amp; is fine)
const ENCODED = /&#|&(?!amp;)[a-z][a-z0-9]*;|[\t\n\r\f\v\0\\]/i; // &#104; &#104 &colon; tab, newline, backslash
const PLAIN_FILE = /^[\w-]+(\.[\w-]+)*\.(png|jpe?g|webp|gif|svg)$/i; // an image file in the design folder
const GLOBAL_ATTR = /^(class|id|style|role|tabindex|hidden|data-en|data-same|data-en-[a-z-]+|aria-[a-z]+)$/;
const SVG_GEOMETRY = 'd cx cy r rx ry x y x1 y1 x2 y2 points width height viewbox fill stroke stroke-width stroke-linecap stroke-linejoin fill-rule clip-rule';
const TAG_ATTRS = {
  html: 'lang', head: '', body: '', meta: 'charset name content', title: '', link: 'rel href', script: 'src defer',
  a: 'href', button: 'type disabled', input: 'type name value placeholder checked disabled readonly min max step',
  label: 'for', select: 'name disabled', option: 'value selected disabled', textarea: 'name placeholder rows disabled readonly',
  img: 'src alt width height', time: 'datetime', th: 'colspan rowspan scope', td: 'colspan rowspan', ol: 'start',
  progress: 'value max', meter: 'value min max low high optimum',
  svg: `${SVG_GEOMETRY} xmlns focusable`, g: SVG_GEOMETRY, path: SVG_GEOMETRY, circle: SVG_GEOMETRY, rect: SVG_GEOMETRY,
  line: SVG_GEOMETRY, polyline: SVG_GEOMETRY, polygon: SVG_GEOMETRY, ellipse: SVG_GEOMETRY,
};
// Tags that take no global attributes at all: the page shell stays plain, so the phone frame is only .dk-screen
const PLAIN = new Set(['html', 'head', 'body', 'meta', 'title', 'link', 'script']);
const attrAllowed = (tag, a) => (!PLAIN.has(tag) && GLOBAL_ATTR.test(a)) || (TAG_ATTRS[tag] || '').split(' ').includes(a);
// Spacing comes from the tokens (rule 2): margin, padding, gap and offsets use var(--spacing-…), 0 or auto
const SPACING = /^(margin|padding|gap|row-gap|column-gap|inset|top|left|right|bottom)(-[\w-]+)?$/;
const spacingValue = (v) => v.replace(/!important/, '').replace(/calc\(\s*-1\s*\*\s*var\(--spacing-[\w-]+\)\s*\)|var\(--spacing-[\w-]+\)/g, ' ').trim().split(/\s+/).every((x) => x === '' || /^(0|auto)$/.test(x));
const VOID = /^(input|br|img|meta|link|hr|source|area|col|wbr)$/;
// Same in both languages: numbers, dates, placeholders such as [N], emoji and symbols
const SAME = /^[\s\d.,:/·–\-+%×()[\]N€$₫₩¥#&;]+$|^[\p{Extended_Pictographic}\s️]+$/u;

let kitClasses;
function kitClassNames() {
  if (!kitClasses) kitClasses = new Set([...readFileSync(join(ROOT, 'compass/design-kit/kit.css'), 'utf8').matchAll(/\.(dk-[\w-]+)/g)].map((m) => m[1]));
  return kitClasses;
}

/** Parse design.md: requirement ids, screens with their states, provenance, reasons for requirements without a screen. */
export function parseDesign(md) {
  const reqs = (md.match(/^Requirements:\s*(.+)$/m)?.[1].match(/REQ-\d+/g)) || [];
  const screens = [];
  for (const sec of md.split(/^### /m).slice(1)) {
    const id = sec.match(/^(SCR-\d+)\b/)?.[1];
    if (!id) continue;
    const states = (sec.match(/^- States:\s*(.+)$/m)?.[1] || '').split(/[,·]/).map((s) => s.trim().split(/\s/)[0].toLowerCase()).filter(Boolean);
    const files = [...sec.matchAll(/^- Screens?:\s*(.+)$/gm)].flatMap((m) => m[1].match(/SCR-[\w.-]+\.html/g) || []);
    screens.push({ id, reqs: sec.split('\n')[0].match(/REQ-\d+/g) || [], states, files });
  }
  const noScreen = new Set([...md.matchAll(/^No screen:\s*(REQ-\d+)\s+—\s+\S/gm)].map((m) => m[1]));
  return { reqs, screens, noScreen, status: md.match(/^Status:\s*(.+)$/m)?.[1] || '',
    madeBy: md.match(/^Made by:\s*route ([AB])\b/m)?.[1], model: md.match(/^Model:\s*\S/m) != null,
    instructions: md.match(/^Instructions:\s*[0-9a-f]{7,40}\b/m) != null };
}

/**
 * Tokenize HTML into tags (lower-case names, attributes in a Map with lower-case names; single, double or no quotes)
 * and text. Comments are dropped. Strict on purpose: anything the check cannot read counts against the design.
 */
const ATTR = /([^\s"'=<>`/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
export function tokens(html) {
  const out = [];
  for (const m of html.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<(\/?)([a-zA-Z][\w:-]*)((?:"[^"]*"|'[^']*'|[^"'>])*?)(\/?)>|<!doctype[^>]*>|([^<]+)|</gi)) {
    if (m[5] !== undefined) { out.push({ text: m[5] }); continue; }
    if (!m[2]) { if (m[0] === '<') out.push({ stray: true }); continue; }
    const attrs = new Map(); const dup = [];
    for (const a of (m[3] || '').matchAll(ATTR)) {
      const n = a[1].toLowerCase();
      if (attrs.has(n)) dup.push(n); else attrs.set(n, a[2] ?? a[3] ?? a[4] ?? ''); // browsers keep the first
    }
    out.push({ dup, tag: m[2].toLowerCase(), close: m[1] === '/', selfClose: m[4] === '/', attrs });
  }
  return out;
}

const SVG_PAINT = /^(fill|stroke|color|stop-color|flood-color|lighting-color)$/;
const SVG_OK = /^(none|currentcolor|transparent)$/i;

/** Problems in one screen file (rules 2–4 and 6 of INSTRUCTIONS.md). */
export function screenProblems(name, html) {
  const p = [];
  const add = (msg) => p.push(`${name}: ${msg}`);
  const toks = tokens(html);
  const tags = toks.filter((t) => t.tag && !t.close);
  const metaOf = (n) => tags.find((t) => t.tag === 'meta' && t.attrs.get('name') === n)?.attrs.get('content');
  if (!/^<!doctype html>/i.test(html.trim())) add('must start with <!doctype html>');
  if (tags.find((t) => t.tag === 'html')?.attrs.get('lang') !== 'vi') add('needs <html lang="vi"> (Vietnamese is the default)');
  if (metaOf('viewport') !== 'width=360') add('needs <meta name="viewport" content="width=360">');
  if (!/^SCR-\d+$/.test(metaOf('dk-screen') || '')) add('needs <meta name="dk-screen" content="SCR-n">');
  if (!/REQ-\d+/.test(metaOf('dk-reqs') || '')) add('needs <meta name="dk-reqs" content="REQ-…">');
  if (!/^[a-z][\w-]*$/.test(metaOf('dk-state') || '')) add('needs <meta name="dk-state" content="default|empty|error|…">');

  // Rule 2: only the kit is loaded — no own styles, scripts, frames or remote files
  if (tags.some((t) => t.tag === 'style')) add('has a <style> block — use kit classes (add a missing block to kit.css in its own change)');
  const links = tags.filter((t) => t.tag === 'link').map((t) => t.attrs.get('href') ?? '(no href)');
  if (links.join() !== KIT_CSS) add(`may load only ${KIT_CSS} (found: ${links.join(', ') || 'none'})`);
  const scripts = tags.filter((t) => t.tag === 'script').map((t) => t.attrs.get('src') ?? 'inline script');
  if (scripts.join() !== KIT_JS) add(`may load only ${KIT_JS} (found: ${scripts.join(', ') || 'none'})`);
  if (toks.some((t) => t.stray)) add('has a "<" that is not a readable tag — write &lt; in text, and close every quote');
  for (const t of tags) {
    if (!ELEMENTS.has(t.tag)) { add(`<${t.tag}> is not allowed in a design (only the elements the kit uses)`); continue; }
    for (const a of t.attrs.keys()) if (!attrAllowed(t.tag, a)) add(`<${t.tag}> may not have the attribute ${a}`);
    for (const d of t.dup) add(`<${t.tag}> has the attribute ${d} twice`);
    for (const [a, v] of t.attrs) {
      if (/^on/.test(a)) add(`inline event handler ${a}= — designs have no scripts of their own`);
      if (ENCODED.test(v) && !/^(data-en|data-same|content)/.test(a)) add(`<${t.tag} ${a}="${v.slice(0, 60)}"> contains an encoded or control character — write the character itself`);
      if (t.tag === 'img' && a === 'src' && !PLAIN_FILE.test(v)) add(`<img src="${v.slice(0, 60)}"> — an image is a plain file name in the design folder (e.g. map.png)`);
      if (t.tag === 'a' && a === 'href' && !/^#[\w-]*$/.test(v)) add(`<a href="${v.slice(0, 60)}"> — links in a design point to "#"`);
    }
  }

  const start = toks.findIndex((t) => t.tag === 'body' && !t.close);
  if (start < 0) { add('has no <body>'); return [...new Set(p)]; }
  const body = toks.slice(start + 1);
  if (body.filter((t) => t.tag && !t.close && (t.attrs.get('class') || '').split(/\s+/).includes('dk-screen')).length !== 1) add('needs exactly one element with class dk-screen');

  const kit = kitClassNames();
  const ids = new Set(); const labelFor = new Set();
  for (const t of body) if (t.tag && !t.close) { if (t.attrs.has('id')) ids.add(t.attrs.get('id')); if (t.tag === 'label' && t.attrs.get('for')) labelFor.add(t.attrs.get('for')); }
  const missing = []; const stack = []; // open elements; each keeps whether it holds text, for the name checks
  const closeEl = (el) => {
    if (/^(button|a)$/.test(el.tag) && !el.named && !el.attrs.get('aria-label') && !el.attrs.get('aria-labelledby')) add(`a <${el.tag}> has no name — give an icon-only control aria-label`);
  };
  for (const t of body) {
    if (t.text !== undefined) {
      const text = t.text.replace(/&nbsp;/g, ' ').trim(); const el = stack.at(-1);
      if (!text) continue;
      if (!el) { if (!SAME.test(text)) missing.push(text); continue; }
      for (const e of stack) e.named = true;
      if (SAME.test(text) || el.inSvg && el.tag !== 'text' && el.tag !== 'title') continue;
      const en = el.attrs.get('data-en');
      if (!(en && en.trim()) && !el.attrs.has('data-same')) missing.push(text);
      continue;
    }
    if (t.stray) continue;
    const { tag, attrs } = t;
    if (t.close) {
      if (tag === 'body' || tag === 'html') continue;
      if (!stack.some((el) => el.tag === tag)) { add(`</${tag}> closes nothing`); continue; }
      while (stack.length) { const el = stack.pop(); closeEl(el); if (el.tag === tag) break; }
      continue;
    }
    const parent = stack.at(-1);
    const inSvg = tag === 'svg' || !!parent?.inSvg;
    if (parent && parent.attrs.has('data-en') && tag !== 'br') add(`<${tag}> inside an element with data-en — English replaces the whole content; put data-en on the innermost text element`);
    if (attrs.has('data-en') && !attrs.get('data-en').trim()) add(`<${tag}> has an empty data-en`);
    for (const c of (attrs.get('class') || '').split(/\s+/).filter(Boolean)) if (!kit.has(c)) add(`class "${c}" is not in the kit`);
    const style = attrs.get('style');
    if (style != null && inSvg) add(`<${tag}> in an icon has a style attribute — icons use currentColor`);
    else if (style) for (const d of style.split(';').map((s) => s.trim()).filter(Boolean)) {
      const prop = d.slice(0, d.indexOf(':')).trim().toLowerCase();
      if (!LAYOUT.test(prop) || /url\(|expression/i.test(d)) add(`inline style "${d}" — only layout is allowed inline; colours, fonts and borders come from the kit`);
      else if (SPACING.test(prop) && !spacingValue(d.slice(d.indexOf(':') + 1))) add(`inline style "${d}" — spacing uses the tokens: var(--spacing-…), 0 or auto`);
    }
    if (inSvg) for (const [a, v] of attrs) if (SVG_PAINT.test(a) && !SVG_OK.test(v.trim())) add(`<${tag} ${a}="${v}"> uses a raw colour — icons use currentColor`);
    if (tag === 'svg' && attrs.get('aria-hidden') !== 'true' && !attrs.get('aria-label')) add('an <svg> needs aria-hidden="true" or aria-label');
    const need = KIT_CLASS_REQUIRED[tag] || (tag === 'input' && TEXT_INPUT.test(attrs.get('type') || 'text') && 'dk-input');
    if (need && !(attrs.get('class') || '').split(/\s+/).some((c) => c.startsWith('dk-')) && !(tag === 'a' && stack.some((e) => /\bdk-toast\b/.test(e.attrs.get('class') || '')))) add(`<${tag}> needs a kit class: ${need}`);
    for (const a of EN_ATTRS) if (a === 'value' && !(tag === 'textarea' || (tag === 'input' && TEXT_INPUT.test(attrs.get('type') || 'text')))) continue; // not shown to the user
    else if (attrs.get(a) && !SAME.test(attrs.get(a)) && !attrs.has('data-same') && !(attrs.get(`data-en-${a}`) || '').trim()) add(`${a}="${attrs.get(a)}" has no data-en-${a}`);
    if (tag === 'img' && !attrs.has('alt')) add('an <img> needs alt (alt="" when decorative)');
    if (/^(input|select|textarea)$/.test(tag) && attrs.get('type') !== 'hidden' && !attrs.get('aria-label') && !attrs.get('aria-labelledby') && !(attrs.get('id') && labelFor.has(attrs.get('id')))) add(`<${tag}> has no name (label for=, aria-label or aria-labelledby)`);
    const role = attrs.get('role');
    if (/^(switch|checkbox)$/.test(role || '') && !attrs.has('aria-checked')) add(`role="${role}" needs aria-checked`);
    if (role === 'dialog' && !attrs.get('aria-labelledby') && !attrs.get('aria-label')) add('role="dialog" needs aria-labelledby or aria-label');
    for (const a of ['aria-labelledby', 'aria-describedby', 'for']) if (attrs.get(a)) for (const id of attrs.get(a).split(/\s+/)) if (!ids.has(id)) add(`${a}="${id}" points to no element`);
    if (VOID.test(tag) || t.selfClose) continue;
    stack.push({ tag, attrs, inSvg, named: false });
  }
  while (stack.length) closeEl(stack.pop());
  for (const t of missing) add(`text "${t.slice(0, 60)}" has no data-en (English) on its element — or data-same when it is a name that is the same in both languages`);
  return [...new Set(p)];
}

const meta = (html, name) => tokens(html).find((t) => t.tag === 'meta' && !t.close && t.attrs.get('name') === name)?.attrs.get('content');

/**
 * Problems in one design folder. read(path) returns the file text or null; list() returns the file names in the folder.
 * Rules 1 and 5 (every requirement has a screen, every listed state is drawn) plus each screen's own rules.
 */
export function designFolderProblems(dir, read, list = () => []) {
  const p = [];
  const md = read(`${dir}/design.md`);
  if (md == null) return [`${dir}: no design.md`];
  const d = parseDesign(md);
  if (!d.reqs.length) p.push(`${dir}/design.md: no "Requirements: REQ-…" line`);
  if (!d.madeBy) p.push(`${dir}/design.md: no "Made by: route A (portal)" or "Made by: route B (Claude session)" line`);
  if (!d.model) p.push(`${dir}/design.md: no "Model: <model id>" line`);
  if (!d.instructions) p.push(`${dir}/design.md: no "Instructions: <commit of compass/design-kit/INSTRUCTIONS.md>" line`);
  if (!d.screens.length) p.push(`${dir}/design.md: no "### SCR-n · <name> — REQ-…" section`);

  const drawn = new Map(); // file → {screen, state, reqs}
  const files = new Set([...d.screens.flatMap((s) => s.files), ...list().filter((f) => /^SCR-.*\.html$/.test(f))]);
  for (const f of files) {
    const html = read(`${dir}/${f}`);
    if (html == null) { p.push(`${dir}/design.md lists ${f}, which does not exist`); continue; }
    p.push(...screenProblems(`${dir}/${f}`, html));
    drawn.set(f, { screen: meta(html, 'dk-screen'), state: meta(html, 'dk-state'), reqs: meta(html, 'dk-reqs')?.match(/REQ-\d+/g) || [] });
  }
  for (const s of d.screens) {
    if (!s.files.length) p.push(`${dir}/design.md: ${s.id} lists no "- Screen: SCR-….html" file`);
    if (!s.states.length) p.push(`${dir}/design.md: ${s.id} lists no "- States:" (default, empty, error, success …)`);
    const mine = s.files.map((f) => drawn.get(f)).filter(Boolean);
    for (const x of mine) if (x.screen !== s.id) p.push(`${dir}: a file listed under ${s.id} says dk-screen ${x.screen}`);
    for (const st of s.states) if (!mine.some((x) => x.state === st)) p.push(`${dir}: ${s.id} lists the state "${st}" but no screen file has dk-state "${st}"`);
    for (const x of mine) if (x.state && !s.states.includes(x.state)) p.push(`${dir}: ${s.id} draws the state "${x.state}" that its "- States:" line does not list`);
  }
  for (const f of files) if (drawn.has(f) && !d.screens.some((s) => s.files.includes(f))) p.push(`${dir}/${f} is not listed under any screen in design.md`);
  const covered = new Set([...drawn.values()].flatMap((x) => x.reqs));
  for (const r of d.reqs) if (!covered.has(r) && !d.noScreen.has(r)) p.push(`${dir}: ${r} has no screen — draw one, or add "No screen: ${r} — <reason>" to design.md`);
  for (const r of covered) if (!d.reqs.includes(r)) p.push(`${dir}: a screen lists ${r}, which is not on the "Requirements:" line`);
  return p;
}

/** Every generated design folder: compass/design/<folder>/design.md */
export function designFolders(root = ROOT) {
  const base = join(root, 'compass/design');
  return readdirSync(base).filter((f) => statSync(join(base, f)).isDirectory() && existsSync(join(base, f, 'design.md'))).map((f) => `compass/design/${f}`);
}

export const repoReader = (root = ROOT) => (p) => { try { return readFileSync(join(root, p), 'utf8'); } catch { return null; } };

const isMain = process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
if (isMain) {
  const dirs = process.argv.slice(2).length ? process.argv.slice(2).map((d) => relative(ROOT, resolve(d)).replace(/\\/g, '/').replace(/\/$/, '')) : designFolders();
  const read = repoReader();
  const problems = dirs.flatMap((d) => designFolderProblems(d, read, () => readdirSync(join(ROOT, d))));
  for (const x of problems) console.error(`✗ ${x}`);
  console.log(problems.length ? `Design check failed: ${problems.length} problem(s) in ${dirs.length} design(s).` : `Design check OK: ${dirs.length} design(s).`);
  process.exit(problems.length ? 1 : 0);
}
