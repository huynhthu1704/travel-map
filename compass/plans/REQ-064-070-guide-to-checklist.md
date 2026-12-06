# Plan: add a Guide suggestion to a trip checklist (REQ-064, REQ-065, REQ-066, REQ-067, REQ-070)

Requirements: REQ-064, REQ-065, REQ-066, REQ-067, REQ-070 (feature F-001, REQ-024) · Test cases: TC-124, TC-125, TC-126, TC-127, TC-130
Intent: `compass/intent/F-001.md` · Designs (approved by Christine, 2026-12-06): `compass/design/2026-12-06-guide-add-to-checklist/`,
`compass/design/2026-12-06-guide-checklist-feedback/` · Review points to handle: issue #171
The admin count (REQ-068, REQ-069) comes in a separate PR: it needs a new Firestore collection and rule (Product Owner decision).

## Files
- `src/lib/checklist.js` — pure logic: the Guide's points (moved from Guide.jsx), which sections give suggestions, plain text
  cut to 120 characters, a stable source key per suggestion, duplicate check (also after a rename), where the item goes
- `src/pages/Guide.jsx` — "+ Checklist" button on every suggestion (accessible name = full text), trip sheet, one-trip
  direct add, no-trip state, success / duplicate / error toasts, "✓ Added" state; behind `can('guideChecklist')`
- `src/styles/pages/guide.css` — suggestion row with its button
- `src/data/guides.js` — 7 English texts lightly reworded (same meaning), so each tip splits into the same points in Vietnamese and
  English (the duplicate key counts points; review finding on #172)
- `src/data/flags.js` — flag `guideChecklist` (defaultOn: false, VI/EN value)
- `src/i18n.jsx`, `src/i18n-en.js` — the new strings
- `tests/guideChecklist.test.mjs` — TC-124…127, TC-130 logic; `e2e/guideChecklist.spec.mjs` — the flow in the demo app
- `compass/spec.json` (TC-124…127, TC-130 files and status) and `compass/tests.md`. The requirements stay Approved
  in this PR (12-file limit: their status change regenerates two more views); they move on with the admin-count PR

## Steps
1. Logic + unit tests. 2. UI behind the flag. 3. UI tests (desktop + phone). 4. Spec, views, all checks.

## Risks
- Which Guide text is a "suggestion": the points of the practical sections (visa, money, power plugs, getting around).
  Season, places, food, phrases, etiquette and emergency numbers are reading, not things to do — no button there.
- Duplicate key: `guide:<country>:<section>:<point index>`, stored on the item as `src`; a renamed item keeps it. If
  the Guide text is edited later, an older item may no longer be recognised — acceptable, nothing breaks.
- Where the item goes: the trip's first shared "before the trip" checklist; if there is none, a new shared one is
  created ("Từ cẩm nang" / "From Guides"). The item is a normal shared item (one tick for the group).
- Open questions on #171 use the design's defaults until Christine decides: one editable trip → added directly;
  view-only and other people's trips hidden; text cut at 120 characters; no "add to another trip" offer.
- Error retry: the toast says what to do; the button stays "+ Checklist", so tapping it again retries (the app's
  toast has no action button).

## Proof
- `npm test` (new unit tests), `npx playwright test e2e/guideChecklist.spec.mjs` (desktop + phone), check-spec,
  check-guardrails; screenshots of the new rows and sheet for Christine.
