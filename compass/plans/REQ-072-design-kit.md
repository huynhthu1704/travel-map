# Plan: shared design instructions and kit, one source for the portal and Claude sessions (REQ-072)

Requirements: REQ-072 (issue #156); adds REQ-072…REQ-076 (#156–#160) to the spec · Test cases: TC-131 (TC-132…TC-135 planned)
Intent: `compass/intent/2026-12-03-designs-without-figma.md` (approved by Christine, 2026-12-03) · ADR-025
Design: none: process change, no app screens

## Files
- `compass/design-kit/INSTRUCTIONS.md` — the one set of instructions both routes follow: inputs, output format
  (folder per design, `design.md` + one 360 px HTML file per screen and state, `dk-screen`/`dk-reqs`/`dk-state` meta
  tags, route/model/commit recorded) and the rules the design check (REQ-073) will test
- `compass/design-kit/kit.css` — building blocks (`dk-…`: text styles, buttons, chips, card, list row, option,
  tags, checklist item, field, switch, bottom sheet, toast, alerts) built only on `src/styles/tokens.css`; kit-only
  values (from `app.css`, plus a darker brand text for contrast), documented in `:root`
- `compass/design-kit/kit.js` — `?lang=en` shows the English (`data-en`, `data-en-aria-label`, `data-en-placeholder`)
- `compass/design-kit/kit.html` — gallery of every block, written as a screen must be written
- `tests/designKit.test.mjs` — TC-131
- `compass/spec.json` (REQ-072 In build, REQ-073…076 Approved, TC-131…135, ADR-025), the four generated views,
  the intent file

## Steps
1. Kit + instructions + gallery; screenshot the gallery at VI and EN.
2. Spec entries from issues #156–#160; `node compass/build-views.mjs`.
3. TC-131 test; mutation-check it (missing `data-en`, unnamed control, raw colour each fail).

## Risks
- No app code changes; the kit is never loaded by the app (`compass/` is not built).
- `compass/design/README.md` and `compass/agent-knowledge.md` still describe the Figma flow until step 2 (REQ-073/074)
  changes `check-spec`; kept out to stay within 12 files and so the docs change with the rule.

## Proof
- `npm test` (TC-131), `node compass/check-spec.mjs`, `node compass/check-guardrails.mjs origin/main`;
  gallery screenshots VI/EN in the PR.
