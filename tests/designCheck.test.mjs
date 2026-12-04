// TC-132 — automatic design check with screenshots (REQ-073); TC-133 — no Figma for new requirements (REQ-074)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { designFolderProblems, designFolders, repoReader } from '../compass/check-design.mjs';
import { designProblems } from '../compass/build-views.mjs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const DIR = 'compass/design/2026-12-04-test';

const screen = (body, { scr = 'SCR-1', reqs = 'REQ-990', state = 'default', head = '' } = {}) => `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=360">
  <meta name="dk-screen" content="${scr}">
  <meta name="dk-reqs" content="${reqs}">
  <meta name="dk-state" content="${state}">
  <title>${scr}</title>
  <link rel="stylesheet" href="../../design-kit/kit.css">
  <script src="../../design-kit/kit.js" defer></script>${head}
</head>
<body>
  <main class="dk-screen">${body}</main>
</body>
</html>
`;
const HOME = `
    <a class="dk-back" href="#" data-en="← All guides">← Tất cả cẩm nang</a>
    <h1 class="dk-h1" data-same>Singapore</h1>
    <div class="dk-chips" role="group" aria-label="Chủ đề" data-en-aria-label="Topic">
      <button class="dk-chip" type="button" aria-pressed="true" data-en="Documents">Giấy tờ</button>
    </div>
    <div class="dk-row" style="gap: 8px">
      <p class="dk-body dk-grow"><b data-en="Passport">Hộ chiếu</b> <span data-en="valid for 6 months.">còn hạn 6 tháng.</span></p>
      <button class="dk-btn dk-btn--soft dk-btn--sm" type="button" aria-label="Thêm vào checklist" data-en-aria-label="Add to checklist">
        <svg class="dk-icon dk-icon--sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><path d="M12 5v14"/></svg>
      </button>
    </div>
    <div class="dk-field"><label for="q" data-en="Search">Tìm</label><input class="dk-input" id="q" placeholder="VD: visa" data-en-placeholder="e.g. visa"></div>`;
const DESIGN = `# Design: test

Status: Draft
Requirements: REQ-990, REQ-991
Made by: route B (Claude session)
Model: test-model
Instructions: 44762bd

## Screens
### SCR-1 · Guide — REQ-990
- Purpose: read a tip
- States: default · empty
- Screen: SCR-1-guide.html, SCR-1-guide-empty.html

## Notes
No screen: REQ-991 — a storage rule with nothing to draw
`;
const good = () => ({
  [`${DIR}/design.md`]: DESIGN,
  [`${DIR}/SCR-1-guide.html`]: screen(HOME),
  [`${DIR}/SCR-1-guide-empty.html`]: screen('<h1 class="dk-h2" data-en="No tips yet">Chưa có gợi ý</h1>', { state: 'empty' }),
});
const check = (files) => designFolderProblems(DIR, (p) => files[p] ?? null, () => Object.keys(files).filter((f) => f.startsWith(`${DIR}/`)).map((f) => f.slice(DIR.length + 1)));
const expectFail = (files, re, why) => {
  const p = check(files);
  assert.ok(p.some((x) => re.test(x)), `${why}: expected a problem matching ${re}, got:\n${p.join('\n') || '(none)'}`);
};
const withScreen = (body, opts) => ({ ...good(), [`${DIR}/SCR-1-guide.html`]: screen(body, opts) });

test('TC-132: a design that follows INSTRUCTIONS.md passes', () => {
  assert.deepEqual(check(good()), []);
});

test('TC-132: every requirement needs a screen (or a reason), every listed state a file', () => {
  expectFail({ ...good(), [`${DIR}/design.md`]: DESIGN.replace('No screen: REQ-991 — a storage rule with nothing to draw\n', '') }, /REQ-991 has no screen/, 'requirement without screen');
  expectFail({ ...good(), [`${DIR}/design.md`]: DESIGN.replace('default · empty', 'default · empty · error') }, /state "error" but no screen file/, 'missing state');
  expectFail({ ...good(), [`${DIR}/design.md`]: DESIGN.replace('default · empty', 'default') }, /draws the state "empty"/, 'state not listed');
  expectFail({ ...good(), [`${DIR}/SCR-9-extra.html`]: screen(HOME, { scr: 'SCR-9' }) }, /SCR-9-extra.html is not listed/, 'unlisted file');
  expectFail({ ...good(), [`${DIR}/design.md`]: DESIGN.replace(', SCR-1-guide-empty.html', ', SCR-1-gone.html') }, /SCR-1-gone.html, which does not exist/, 'listed file missing');
  expectFail(withScreen(HOME, { reqs: 'REQ-990, REQ-999' }), /lists REQ-999, which is not on the "Requirements:"/, 'unknown requirement');
  expectFail({ ...good(), [`${DIR}/design.md`]: DESIGN.replace('Made by: route B (Claude session)\n', '') }, /no "Made by: route A/, 'route not recorded');
  expectFail({ ...good(), [`${DIR}/design.md`]: DESIGN.replace('Instructions: 44762bd\n', '') }, /no "Instructions:/, 'instructions commit not recorded');
});

test('TC-132: only the kit and the brand tokens', () => {
  expectFail(withScreen(HOME, { head: '\n  <style>.x{color:red}</style>' }), /<style> block/, 'style block');
  expectFail(withScreen(HOME, { head: '\n  <link rel="stylesheet" href="https://example.com/x.css">' }), /may load only \.\.\/\.\.\/design-kit\/kit\.css/, 'other stylesheet');
  expectFail(withScreen(HOME, { head: '\n  <script src="https://example.com/x.js"></script>' }), /may load only \.\.\/\.\.\/design-kit\/kit\.js/, 'other script');
  expectFail(withScreen(`${HOME}<p class="dk-body" style="color: #ff0000" data-en="Hi">Chào</p>`), /inline style "color: #ff0000"/, 'inline colour');
  expectFail(withScreen(`${HOME}<p class="dk-body" style="font-family: Arial" data-en="Hi">Chào</p>`), /inline style "font-family/, 'inline font');
  expectFail(withScreen(`${HOME}<p class="dk-body big-text" data-en="Hi">Chào</p>`), /class "big-text" is not in the kit/, 'own class');
  expectFail(withScreen(`${HOME}<svg viewBox="0 0 2 2" aria-hidden="true"><path fill="#ff0000" d="M0 0"/></svg>`), /raw colour/, 'svg colour');
  expectFail(withScreen(`${HOME}<button class="dk-btn" type="button" onclick="x()" data-en="Go">Đi</button>`), /inline event handler/, 'own script');
});

test('TC-132: every text in VI and EN, every control named', () => {
  expectFail(withScreen(`${HOME}<p class="dk-body">Chưa thêm được.</p>`), /"Chưa thêm được\." has no data-en/, 'text without English');
  expectFail(withScreen(`${HOME}<p class="dk-body"><b data-en="Not added.">Chưa thêm.</b> Thử lại</p>`), /"Thử lại" has no data-en/, 'text after a closing tag');
  expectFail(withScreen(`${HOME}<p class="dk-body" data-en="Hi"><b>Chào</b></p>`), /inside an element with data-en/, 'data-en around children');
  expectFail(withScreen(HOME.replace(' data-en-aria-label="Topic"', '')), /aria-label="Chủ đề" has no data-en-aria-label/, 'aria-label without English');
  expectFail(withScreen(HOME.replace(' data-en-placeholder="e.g. visa"', '')), /placeholder="VD: visa" has no data-en-placeholder/, 'placeholder without English');
  expectFail(withScreen(`${HOME}<img src="x.png" alt="Bản đồ">`), /alt="Bản đồ" has no data-en-alt/, 'alt without English');
  expectFail(withScreen(`${HOME}<img src="x.png">`), /<img> needs alt/, 'img without alt');
  expectFail(withScreen(HOME.replace(' aria-label="Thêm vào checklist" data-en-aria-label="Add to checklist"', '')), /<button> has no name/, 'icon-only button');
  expectFail(withScreen(HOME.replace('<label for="q" data-en="Search">Tìm</label>', '')), /<input> has no name/, 'unlabelled input');
  expectFail(withScreen(`${HOME}<button class="dk-switch" type="button" role="switch" aria-label="Nhắc" data-en-aria-label="Remind"></button>`), /role="switch" needs aria-checked/, 'switch state');
  expectFail(withScreen(`${HOME}<div class="dk-sheet" role="dialog"><p class="dk-body" data-en="Hi">Chào</p></div>`), /role="dialog" needs aria-labelledby/, 'dialog name');
  expectFail(withScreen(`${HOME}<svg viewBox="0 0 2 2"><path d="M0 0"/></svg>`), /<svg> needs aria-hidden/, 'unlabelled icon');
});

test('TC-132: the phone frame and the metadata', () => {
  expectFail({ ...good(), [`${DIR}/SCR-1-guide.html`]: screen(HOME).replace('width=360', 'width=device-width') }, /viewport/, 'viewport');
  expectFail({ ...good(), [`${DIR}/SCR-1-guide.html`]: screen(HOME).replace('<meta name="dk-state" content="default">\n', '') }, /dk-state/, 'state meta');
  expectFail(withScreen(`${HOME}<main class="dk-screen"></main>`), /exactly one element with class dk-screen/, 'two phone frames');
});

test('TC-132: every design in the repo passes the check (npm test runs it on every design folder)', () => {
  const read = repoReader();
  for (const dir of designFolders()) {
    const base = new URL(`../${dir}/`, import.meta.url);
    assert.deepEqual(designFolderProblems(dir, read, () => readdirSync(base)), [], dir);
  }
});

test('TC-132: the UI tests keep a 360 px screenshot of every screen with the run', () => {
  const spec = read('e2e/designScreens.spec.mjs');
  for (const s of ['designFolders', 'width: 360', 'height: 780', 'testInfo.attach', "lang=en"]) assert.ok(spec.includes(s), `e2e/designScreens.spec.mjs: ${s}`);
});

test('TC-133: from REQ-064 on an approved HTML design replaces the Figma frame; Figma rules stay for older requirements', () => {
  const files = { ...good() };
  files[`${DIR}/design.md`] = DESIGN.replace('Status: Draft', 'Status: Approved (by Christine, 2026-12-04)').replace(/REQ-990/g, 'REQ-070').replace(/REQ-991/g, 'REQ-071');
  for (const f of Object.keys(files)) if (f.endsWith('.html')) files[f] = files[f].replace('REQ-990', 'REQ-070');
  files['compass/design/old.md'] = 'Status: Approved (by Christine)\nRequirements: REQ-060, REQ-070\n';
  const spec = (reqs) => ({ designTool: 'https://www.figma.com/design/nOxnAVTrWPGf4cBcroW0kQ', requirements: reqs });
  const problems = (reqs) => designProblems(spec(reqs), (p) => files[p] ?? null);
  assert.deepEqual(problems([{ id: 'REQ-070', status: 'In build', design: `${DIR}/design.md` }]), [], 'HTML design, no Figma frame needed');
  assert.match(problems([{ id: 'REQ-070', status: 'In build', design: 'compass/design/old.md' }])[0], /not a generated design/, 'REQ-064+ needs the HTML design');
  assert.match(problems([{ id: 'REQ-060', status: 'In build', design: 'compass/design/old.md' }])[0], /links no Figma frame/, 'before REQ-064 the Figma rule stays');
  assert.deepEqual(problems([{ id: 'REQ-070', status: 'Approved', design: `${DIR}/design.md` }]), [], 'not in build yet: no check');
  files[`${DIR}/SCR-1-guide.html`] = files[`${DIR}/SCR-1-guide.html`].replace(' data-en="Documents"', '');
  assert.match(problems([{ id: 'REQ-070', status: 'In build', design: `${DIR}/design.md` }])[0], /fails the design check .*no data-en/, 'a failing design blocks the build');
  files[`${DIR}/design.md`] = files[`${DIR}/design.md`].replace(/^Status: .*$/m, 'Status: Draft');
  assert.match(problems([{ id: 'REQ-070', status: 'In build', design: `${DIR}/design.md` }])[0], /not Approved — no code/, 'the approval gate still applies');
});
