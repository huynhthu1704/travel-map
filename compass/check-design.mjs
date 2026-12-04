#!/usr/bin/env node
// REQ-073: one automatic check for every generated design, whichever route made it (portal or Claude session).
// The rules are those of compass/design-kit/INSTRUCTIONS.md. Run: node compass/check-design.mjs [design folder…]
// Without arguments it checks every compass/design/<folder>/design.md. npm test runs it (tests/designCheck.test.mjs).
import { readFileSync, readdirSync, existsSync, statSync, realpathSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const KIT_CSS = '../../design-kit/kit.css';
const KIT_JS = '../../design-kit/kit.js';
// Inline style may only place things (rule 2): no colour, font, shadow or border
const LAYOUT = /^(margin|padding|gap|row-gap|column-gap|width|height|min-width|max-width|min-height|max-height|flex|flex-[\w-]+|grid|grid-[\w-]+|align-[\w-]+|justify-[\w-]+|place-[\w-]+|order|position|top|left|right|bottom|inset|text-align|overflow|display)(-[\w-]+)?$/;
const EN_ATTRS = ['aria-label', 'placeholder', 'title', 'alt'];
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

const attr = (attrs, name) => attrs.match(new RegExp(`(?:^|\\s)${name}="([^"]*)"`))?.[1];
const meta = (html, name) => html.match(new RegExp(`<meta name="${name}" content="([^"]*)"`))?.[1];

/** Problems in one screen file (rules 2–4 and 6 of INSTRUCTIONS.md). */
export function screenProblems(name, html) {
  const p = [];
  const add = (msg) => p.push(`${name}: ${msg}`);
  if (!/^<!doctype html>/i.test(html.trim())) add('must start with <!doctype html>');
  if (!/<html lang="vi">/.test(html)) add('needs <html lang="vi"> (Vietnamese is the default)');
  if (!/<meta name="viewport" content="width=360">/.test(html)) add('needs <meta name="viewport" content="width=360">');
  if (!/^SCR-\d+$/.test(meta(html, 'dk-screen') || '')) add('needs <meta name="dk-screen" content="SCR-n">');
  if (!/REQ-\d+/.test(meta(html, 'dk-reqs') || '')) add('needs <meta name="dk-reqs" content="REQ-…">');
  if (!/^[a-z][\w-]*$/.test(meta(html, 'dk-state') || '')) add('needs <meta name="dk-state" content="default|empty|error|…">');
  if (/<style\b/i.test(html)) add('has a <style> block — use kit classes (add a missing block to kit.css in its own change)');
  const links = [...html.matchAll(/<link\b([^>]*)>/g)].map((m) => attr(m[1], 'href'));
  if (links.join() !== KIT_CSS) add(`may load only ${KIT_CSS} (found: ${links.join(', ') || 'none'})`);
  const scripts = [...html.matchAll(/<script\b([^>]*)>/g)].map((m) => attr(m[1], 'src') || 'inline script');
  if (scripts.join() !== KIT_JS) add(`may load only ${KIT_JS} (found: ${scripts.join(', ') || 'none'})`);
  if (/\son[a-z]+="/i.test(html)) add('has an inline event handler (on…=) — designs have no scripts of their own');

  const body = html.slice(html.search(/<body\b/)).replace(/<!--[\s\S]*?-->/g, '').replace(/<svg\b[\s\S]*?<\/svg>/g, (svg) => {
    // decorative icons are hidden; an icon with meaning needs a name in both languages
    if (!/aria-hidden="true"/.test(svg) && !/aria-label="/.test(svg)) add('an <svg> needs aria-hidden="true" or aria-label');
    if (/fill="#|stroke="#|fill="rgb|stroke="rgb/.test(svg)) add('an <svg> uses a raw colour — use currentColor');
    return '<svg-icon></svg-icon>';
  });
  if ((body.match(/class="[^"]*\bdk-screen\b/g) || []).length !== 1) add('needs exactly one element with class dk-screen');

  const kit = kitClassNames();
  const missing = []; const stack = [];
  for (const m of body.matchAll(/<(\/?)([a-z][\w-]*)((?:\s[^>]*)?)>|([^<]+)/g)) {
    if (m[4] !== undefined) {
      const text = m[4].replace(/&nbsp;/g, ' ').trim(); const el = stack.at(-1);
      if (!text || !el || SAME.test(text)) continue;
      if (attr(el.attrs, 'data-en') == null && !/\sdata-same(\s|>|$|=)/.test(el.attrs)) missing.push(text);
      continue;
    }
    const [, close, tag, attrs] = m;
    if (close) { while (stack.length && stack.pop().tag !== tag); continue; }
    const parent = stack.at(-1);
    if (parent && attr(parent.attrs, 'data-en') != null) add(`<${tag}> inside an element with data-en — English replaces the whole content; put data-en on the innermost text element`);
    for (const c of (attr(attrs, 'class') || '').split(/\s+/).filter(Boolean)) if (!kit.has(c)) add(`class "${c}" is not in the kit`);
    const style = attr(attrs, 'style');
    if (style) for (const d of style.split(';').map((s) => s.trim()).filter(Boolean)) {
      const prop = d.slice(0, d.indexOf(':')).trim().toLowerCase();
      if (!LAYOUT.test(prop)) add(`inline style "${d}" — only layout is allowed inline; colours, fonts and borders come from the kit`);
    }
    for (const a of EN_ATTRS) if (attr(attrs, a) && attr(attrs, `data-en-${a}`) == null) add(`${a}="${attr(attrs, a)}" has no data-en-${a}`);
    if (tag === 'img' && attr(attrs, 'alt') == null) add('an <img> needs alt (alt="" when decorative)');
    if (!VOID.test(tag) && tag !== 'svg-icon') stack.push({ tag, attrs });
  }
  for (const t of missing) add(`text "${t.slice(0, 60)}" has no data-en (English) on its element`);

  // Rule 4: accessible names
  for (const m of body.matchAll(/<(input|select|textarea)\b([^>]*)>/g)) {
    if (attr(m[2], 'type') === 'hidden') continue;
    const id = attr(m[2], 'id');
    if (!attr(m[2], 'aria-label') && !attr(m[2], 'aria-labelledby') && !(id && body.includes(`for="${id}"`))) add(`<${m[1]}> has no name (label for=, aria-label or aria-labelledby)`);
  }
  for (const m of body.matchAll(/<(button|a)\b([^>]*)>([\s\S]*?)<\/\1>/g)) {
    const text = m[3].replace(/<svg-icon><\/svg-icon>/g, '').replace(/<[^>]+>/g, '').trim();
    if (!text && !attr(m[2], 'aria-label') && !attr(m[2], 'aria-labelledby')) add(`a <${m[1]}> has no name — give an icon-only control aria-label`);
  }
  for (const m of body.matchAll(/<[a-z][\w-]*\b([^>]*\brole="(switch|checkbox)"[^>]*)>/g)) {
    if (attr(m[1], 'aria-checked') == null) add(`role="${m[2]}" needs aria-checked`);
  }
  for (const m of body.matchAll(/<[a-z][\w-]*\b([^>]*\brole="dialog"[^>]*)>/g)) {
    if (!attr(m[1], 'aria-labelledby') && !attr(m[1], 'aria-label')) add('role="dialog" needs aria-labelledby or aria-label');
  }
  return [...new Set(p)];
}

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
  const dirs = process.argv.slice(2).length ? process.argv.slice(2).map((d) => relative(ROOT, join(process.cwd(), d)).replace(/\\/g, '/').replace(/\/$/, '')) : designFolders();
  const read = repoReader();
  const problems = dirs.flatMap((d) => designFolderProblems(d, read, () => readdirSync(join(ROOT, d))));
  for (const x of problems) console.error(`✗ ${x}`);
  console.log(problems.length ? `Design check failed: ${problems.length} problem(s) in ${dirs.length} design(s).` : `Design check OK: ${dirs.length} design(s).`);
  process.exit(problems.length ? 1 : 0);
}
