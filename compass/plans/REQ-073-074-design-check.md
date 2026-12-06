# Plan: automatic design check with screenshots, and no Figma for new requirements (REQ-073, REQ-074)

Requirements: REQ-073 (issue #157), REQ-074 (issue #158) · Test cases: TC-132, TC-133
Intent: `compass/intent/2026-12-03-designs-without-figma.md` (approved by Christine, 2026-12-03) · ADR-025
Design: none: process change, no app screens

## Files
- `compass/check-design.mjs` — new: the design check for every `compass/design/<folder>/design.md` (rules of
  `compass/design-kit/INSTRUCTIONS.md`): every requirement has a screen or a `No screen:` reason, every listed state
  has a file, only `kit.css`/`kit.js`, only kit classes, inline style only for layout, no raw colours in icons,
  every text with `data-en` (or `data-same`), English for `aria-label`/`placeholder`/`title`/`alt`, every control
  named, switches/dialogs complete, one 360 px frame, route/model/instructions recorded
- `compass/build-views.mjs` — `designProblems`: from REQ-064 on an In build/Done requirement needs a generated
  design that is Approved and passes the check; the Figma frame rule only for REQ-056…063
- `tests/designCheck.test.mjs` — TC-132 (each rule fails on a bad fixture, every real design passes, the
  screenshot spec exists) and TC-133 (check-spec with and without Figma, before and from REQ-064)
- `e2e/designScreens.spec.mjs` — 360 × 780 screenshot of every screen (VI + EN) and the kit gallery, attached to
  the Playwright report CI keeps with each run (no workflow change)
- `compass/evals/cases.json` — EV-036 retired with Christine's approval (2026-12-04) and replaced by EV-043 (same Figma
  rule at REQ-060); EV-041/042 new for the HTML rule
- `compass/design-kit/INSTRUCTIONS.md`, `kit.js` (`data-en-alt`), `kit.css` (no page padding around a single screen)
- `compass/design/README.md`, `compass/agent-knowledge.md` — the new flow; Figma only before REQ-064

## Steps
1. check-design + unit tests (each rule mutation-tested by a fixture) → check-spec rule → evals → screenshot spec
   (run once against a temporary sample design, then removed) → docs.
2. `npm test`, check-spec, check-guardrails, the new e2e spec.

## Risks
- REQ-064…070 (Guides) are Approved with the portal's Figma-era design `compass/design/F-001.md`; they cannot go
  In build until their HTML design is generated (step 5), which is the intent.
- Statuses of REQ-073/074 stay Approved in this PR (no spec/view churn, 12-file limit); set to Done in the next PR.
- The check reads HTML with its own small tokenizer, not a full parser. To stay safe it is an **allow-list**
  (chosen by Christine on 2026-12-06 after three review rounds found deny-list gaps): only the kit's elements and
  attributes pass, the page shell (`<html>`, `<body>`) takes no attributes but `lang`, and anything it cannot read
  (a stray `<`, a closing tag that closes nothing) fails rather than passes.

## Proof
- `npm test` (TC-132, TC-133, evals 41/41), `node compass/check-spec.mjs`, `node compass/check-guardrails.mjs origin/main`,
  `npx playwright test e2e/designScreens.spec.mjs` (screenshots of a temporary sample design: VI and EN).
