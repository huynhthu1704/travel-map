// TC-137 — the map panel eyebrow for a signed-out user (REQ-105, bug #181: English showed "Your’s map").
// The real screen is tested in e2e/map.spec.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import EN from '../src/i18n-en.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('TC-137: a signed-out user sees "Your map" / "Bản đồ của bạn", never "Your’s map"', () => {
  assert.equal(EN['world.eyebrowYou'], 'Your map');
  assert.match(read('src/i18n.jsx'), /'world\.eyebrowYou': 'Bản đồ của bạn'/);
  const panel = read('src/components/SidePanel.jsx');
  assert.match(panel, /t\('world\.eyebrowYou'\)/, 'the side panel uses the own-map key when no one is signed in');
  assert.doesNotMatch(panel, /name:[^}]*t\('world\.you'\)/, 'a generic "you" must not fill the {name}’s map template');
  // No English text may produce the possessive of "Your"
  for (const [key, value] of Object.entries(EN)) assert.doesNotMatch(String(value), /Your’s|Your's/i, key);
});
