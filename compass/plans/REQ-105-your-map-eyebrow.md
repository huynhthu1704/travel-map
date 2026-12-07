# Plan: bug #181 — English map panel eyebrow reads "Your’s map" when signed out (REQ-105)

Requirements: REQ-105 · Test cases: TC-137 (new), TC-101 · Bug #181 (reported by the Product Owner in chat, 2026-12-07)
Design: none: text-only fix, the eyebrow keeps its place and style

## Files
- `tests/mapEyebrow.test.mjs`, `e2e/map.spec.mjs` — commit 1: failing tests (unit + UI, desktop and phone)
- `src/i18n.jsx`, `src/i18n-en.js` — new key `world.eyebrowYou` (VI "Bản đồ của bạn", EN "Your map"); the
  now-unused `world.you` is removed
- `src/components/SidePanel.jsx` — signed in: `world.eyebrow` with the first name ("Lan’s map"); signed out:
  `world.eyebrowYou`
- `compass/spec.json` (TC-137, one more REQ-105 AC) and the generated views

## Steps
1. Failing tests → new key in both dictionaries → use it in the side panel → spec + `build-views`.

## Risks
- Text-only; the signed-in eyebrow is unchanged. Vietnamese output stays "Bản đồ của bạn".

## Proof
- `node --test tests/mapEyebrow.test.mjs` and the REQ-105 e2e test fail before the fix (received "Your’s map") and
  pass after; `npm test`; `e2e/map.spec.mjs`; test-first, check-spec, check-guardrails, plan-file.
