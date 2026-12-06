// TC-124, TC-125, TC-126, TC-127, TC-130 — Guide suggestions to a trip checklist (REQ-064…REQ-067, REQ-070), logic part.
// The screens and the whole flow are tested in e2e/guideChecklist.spec.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CHECK_ITEM_MAX, GUIDE_CHECK_SECTIONS, guideItemKey, guideItemText, guidePoints, hasGuideItem, planGuideAdd } from '../src/lib/checklist.js';
import { GUIDES } from '../src/data/guides.js';
import { canEditTrip } from '../src/lib/tripAccess.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const KEY = guideItemKey('SG', 'visa', 1);

test('TC-124: a suggestion becomes one unticked shared item, cut to 120 characters, on the first "before" list', () => {
  const long = `Khai **SG Arrival Card** tại [ica.gov.sg](https://ica.gov.sg) ${'x'.repeat(200)}`;
  const text = guideItemText(long);
  assert.equal(text.length, CHECK_ITEM_MAX);
  assert.ok(text.startsWith('Khai SG Arrival Card tại ica.gov.sg '), 'links and bold marks removed');
  const lists = [
    { id: 'r', phase: 'return', scope: 'shared', items: [] },
    { id: 'p', phase: 'before', scope: 'personal', items: [] },
    { id: 'k1', phase: 'before', scope: 'shared', items: [{ id: 'i1', text: 'Vé máy bay' }] },
  ];
  const plan = planGuideAdd(lists, { key: KEY, text: long, id: 'n1' });
  assert.equal(plan.listId, 'k1');
  assert.equal(plan.items.length, 2);
  assert.deepEqual(plan.items[1], { id: 'n1', text, scope: 'shared', done: false, doneBy: null, doneMap: {}, src: KEY });
  const fresh = planGuideAdd([], { key: KEY, text: 'Hộ chiếu', id: 'n2' });
  assert.equal(fresh.listId, null, 'no shared "before" list yet → a new one is created');
  assert.equal(fresh.items[0].text, 'Hộ chiếu');
});

test('TC-125: only trips whose checklist the traveller can edit are offered', () => {
  const trips = [
    { id: 't1', ownerId: 'me', memberIds: ['me', 'b'] },
    { id: 't2', ownerId: 'b', memberIds: ['me', 'b'] },
    { id: 't3', ownerId: 'b', memberIds: ['me', 'b'], viewerIds: ['me'] },
    { id: 't4', ownerId: 'b', memberIds: ['b'] },
  ];
  assert.deepEqual(trips.filter((t) => canEditTrip(t, 'me')).map((t) => t.id), ['t1', 't2']);
  assert.match(read('src/pages/Guide.jsx'), /filter\(\(tr\) => canEditTrip\(tr, user\?\.uid\)\)/, 'the Guide page uses the same rule');
});

test('TC-126: the same suggestion is not added twice to one trip, even after a rename; another trip still gets it', () => {
  const tripA = [{ id: 'k1', phase: 'before', scope: 'shared', items: [{ id: 'i9', text: 'Renamed by me', src: KEY }] }];
  assert.equal(hasGuideItem(tripA, KEY), true);
  assert.deepEqual(planGuideAdd(tripA, { key: KEY, text: 'Hộ chiếu', id: 'x' }), { duplicate: true });
  assert.equal(planGuideAdd(tripA, { key: guideItemKey('SG', 'visa', 2), text: 'Khác', id: 'x' }).listId, 'k1', 'another suggestion is fine');
  const tripB = [{ id: 'k2', phase: 'before', scope: 'shared', items: [] }];
  assert.equal(planGuideAdd(tripB, { key: KEY, text: 'Hộ chiếu', id: 'x' }).listId, 'k2');
});

test('TC-127: a failed add saves nothing and says so; success and duplicate name the trip', () => {
  const src = read('src/pages/Guide.jsx');
  const vi = read('src/i18n.jsx');
  const en = read('src/i18n-en.js');
  assert.match(src, /navigator\.onLine === false\) throw/, 'offline is caught before anything is written');
  assert.match(src, /notify\(t\('guide\.check\.error'\), 'error'\);\s*return false;/, 'error toast, button stays "+ Checklist"');
  for (const k of ['guide.check.done', 'guide.check.already']) {
    assert.match(vi, new RegExp(`'${k}': ".*\\{trip\\}`), `${k} names the trip (VI)`);
    assert.match(en, new RegExp(`'${k}': ".*\\{trip\\}`), `${k} names the trip (EN)`);
  }
  assert.match(vi, /'guide\.check\.error': "Chưa thêm được\./);
  assert.match(en, /'guide\.check\.error': "Not added\./);
});

test('TC-130: every suggestion of the practical sections has its own button named with the full text', () => {
  assert.deepEqual(GUIDE_CHECK_SECTIONS, ['visa', 'money', 'power', 'transport']);
  for (const g of GUIDES) for (const s of GUIDE_CHECK_SECTIONS) for (const lang of ['vi', 'en']) {
    const pts = guidePoints(s, g[s]?.[lang]);
    assert.ok(pts.length >= 1, `${g.cc} ${s} ${lang} has suggestions`);
    for (const p of pts) assert.ok(guideItemText(p).length > 0);
  }
  const src = read('src/pages/Guide.jsx');
  assert.match(src, /aria-label=\{t\(added\[key\] \? 'guide\.check\.addedFor' : 'guide\.check\.addFor', \{ text \}\)\}/);
  assert.match(read('src/i18n.jsx'), /'guide\.check\.addFor': "Thêm vào checklist: \{text\}"/);
  assert.match(read('src/i18n-en.js'), /'guide\.check\.addFor': "Add to checklist: \{text\}"/);
  assert.match(src, /can\('guideChecklist'\) && GUIDE_CHECK_SECTIONS\.includes\(s\.key\)/, 'behind the feature flag');
});
