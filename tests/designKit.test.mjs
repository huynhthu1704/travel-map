// TC-131 — shared design instructions and kit, one source for both design routes (REQ-072)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const KIT = 'compass/design-kit/';

test('TC-131: the instructions, kit, language switch and gallery exist', () => {
  for (const f of ['INSTRUCTIONS.md', 'kit.css', 'kit.js', 'kit.html']) assert.ok(existsSync(new URL(KIT + f, root)), `missing ${KIT}${f}`);
});

test('TC-131: the instructions serve both routes and define one output format and its rules', () => {
  const md = read(KIT + 'INSTRUCTIONS.md');
  for (const s of ['Route A', 'Route B', 'REQ-075', 'REQ-076', 'Made by:', 'dk-reqs', 'dk-screen', 'dk-state', 'data-en', 'kit.css', 'tokens.css', '360']) {
    assert.ok(md.includes(s), `INSTRUCTIONS.md must mention ${s}`);
  }
});

test('TC-131: the kit is built on the brand tokens; raw colours only in its documented :root block', () => {
  const css = read(KIT + 'kit.css');
  assert.match(css, /@import url\('\.\.\/\.\.\/src\/styles\/tokens\.css'\)/);
  const rootBlock = css.match(/:root \{[\s\S]*?\n\}/);
  assert.ok(rootBlock, 'kit.css has a :root block of kit-only values');
  const rest = css.replace(rootBlock[0], '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/@import url\([^)]*\);/g, '');
  const raw = rest.match(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/g) || [];
  assert.deepEqual(raw, [], 'colours outside :root must use a token');
  for (const m of rootBlock[0].matchAll(/^\s*(--[\w-]+):[^;]+;(.*)$/gm)) {
    assert.ok(m[1].startsWith('--dk-'), `${m[1]}: kit-only values are named --dk-…`);
    assert.match(m[2], /\/\*.+\*\//, `${m[1]}: says where the value comes from`);
  }
  assert.ok(!/--color-text-muted/.test(rest), 'small text uses --color-text-secondary (contrast)');
});

test('TC-131: every var() in the kit and gallery names a real token; no named colours', () => {
  const css = read(KIT + 'kit.css');
  const defined = new Set([...(read('src/styles/tokens.css') + css).matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]));
  const used = [...(css + read(KIT + 'kit.html')).matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]);
  assert.ok(used.length > 50, 'the kit uses tokens');
  assert.deepEqual([...new Set(used.filter((v) => !defined.has(v)))], [], 'unknown tokens');
  const named = /\b(red|green|blue|white|black|gray|grey|yellow|orange|purple|pink|brown|navy|teal|gold|silver|maroon|olive|lime|aqua|cyan|magenta|fuchsia|beige|tan|coral|salmon|tomato|crimson|indigo|violet)\b/i;
  const values = [...css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@import[^;]*;/g, '').matchAll(/(?:^|[;{]\s*)([\w-]+)\s*:\s*([^;}]+)/gm)]
    .filter((m) => !/^(content|font|font-family|transition|animation)$/.test(m[1]));
  assert.ok(values.length > 20, 'colour declarations found');
  const bad = values.map((m) => m[2].replace(/var\((--[\w-]+)\)/g, '')).filter((v) => named.test(v));
  assert.deepEqual(bad, [], 'named colours: use a token');
});

test('TC-131: every gallery text has VI and EN, every control a name, and no own styling', () => {
  const html = read(KIT + 'kit.html');
  const body = html.slice(html.indexOf('<body>')).replace(/<!--[\s\S]*?-->/g, '').replace(/<svg[\s\S]*?<\/svg>/g, '');
  assert.ok(!/<style\b/.test(html), 'no <style> block');
  assert.deepEqual([...html.matchAll(/<link [^>]*href="([^"]+)"/g)].map((m) => m[1]), ['kit.css']);
  assert.deepEqual([...html.matchAll(/<script\b([^>]*)>/g)].map((m) => m[1].match(/src="([^"]+)"/)?.[1] || 'inline'), ['kit.js'], 'only kit.js');
  assert.ok(!/style="[^"]*(color|font|background|shadow)/.test(body), 'no colours or fonts in inline style');
  // Text that is the same in both languages: place and trip names, numbers, placeholders, emoji
  const same = /^(Singapore|Singapore &amp; Malaysia|Kyoto 2027|Bali 2027|SG|KY|BA|\[N\]|🐝|[\s\d·–\-]+)$/;
  const missing = [];
  const stack = []; // open elements, so text after a closing tag is checked against its real parent
  const VOID = /^(input|br|img|meta|link|hr)$/;
  for (const m of body.matchAll(/<(\/?)([a-z0-9]+)((?:\s[^>]*)?)>|([^<]+)/g)) {
    if (m[4] !== undefined) {
      const text = m[4].trim(); const el = stack.at(-1);
      if (!text || !el || same.test(text) || /dk-board__label/.test(el.attrs)) continue;
      if (!/\sdata-en="/.test(el.attrs)) missing.push(text);
    } else if (m[1]) {
      while (stack.length && stack.pop().tag !== m[2]);
    } else {
      if (/\sdata-en="/.test(stack.at(-1)?.attrs || '')) missing.push(`<${m[2]}> inside an element with data-en (English would remove it)`);
      if (!VOID.test(m[2])) stack.push({ tag: m[2], attrs: m[3] });
    }
  }
  assert.deepEqual(missing, [], 'texts without data-en');
  for (const m of body.matchAll(/<(input|select|textarea)\b([^>]*)>/g)) {
    const id = m[2].match(/\sid="([^"]+)"/)?.[1];
    assert.ok(/aria-label/.test(m[2]) || (id && body.includes(`for="${id}"`)), `${m[1]} without a name: ${m[2]}`);
  }
  for (const m of body.matchAll(/<(button|a)\b([^>]*)>([\s\S]*?)<\/\1>/g)) {
    const named = /aria-label(ledby)?="/.test(m[2]) || m[3].replace(/<[^>]+>/g, '').trim();
    assert.ok(named, `${m[1]} without a name: ${m[0].slice(0, 80)}`);
  }
  for (const m of body.matchAll(/<[a-z0-9]+\b([^>]*)>/g)) {
    for (const a of ['aria-label', 'placeholder', 'title']) {
      if (new RegExp(`\\s${a}="`).test(m[1])) assert.ok(m[1].includes(` data-en-${a}="`), `${a} without data-en-${a}: ${m[1]}`);
    }
  }
});

test('TC-131: ?lang=en swaps text, aria-label and placeholder', () => {
  const js = read(KIT + 'kit.js');
  for (const a of ['data-en', 'data-en-aria-label', 'data-en-placeholder', "'lang'"]) assert.ok(js.includes(a), `kit.js handles ${a}`);
});
