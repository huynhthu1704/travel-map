# Plan: generate a design in a Claude session, route B (REQ-075)

Requirements: REQ-075 (issue #159) · Test cases: TC-134
Intent: `compass/intent/2026-12-03-designs-without-figma.md` (approved by Christine, 2026-12-03) · ADR-025
Design: none: process change, no app screens

## Files
- `.claude/skills/generate-design/SKILL.md` — new repo skill: preconditions (Approved, from REQ-064 on), steps
  (read INSTRUCTIONS.md and the kit gallery → write the folder → `check-design` with at most 3 fix rounds, else stop
  without a PR and report → screenshots → link in spec.json → PR within 12 files → approval → merge). It links
  INSTRUCTIONS.md instead of copying its rules, so route A and route B cannot drift apart.
- `.claude/skills/deliver-change/SKILL.md` — step 4b points to the skill from REQ-064 on; Figma only before it
- `e2e/designScreens.spec.mjs` — `DESIGN_SHOTS=<dir>` also saves the screenshots as PNGs for the session to look at
- `tests/skills.test.mjs` — the skill joins TC-065's list; TC-134 checks what it must say and point to
- `compass/spec.json` (REQ-075 In build, TC-134 file; TC-131…133 proof paths moved to `file`, a nit from the #166
  review) and the generated views; `compass/agent-knowledge.md`

## Steps
1. Skill + checklist + screenshot option → TC-134 → spec and views → `npm test`, check-spec, check-guardrails,
   the screenshot spec with `DESIGN_SHOTS`.

## Risks
- A skill is guidance, not a guard: the real guards stay `check-design` (npm test/CI) and `check-spec` (no code
  before an approved, passing design), so a session that skips a step still cannot merge a broken design or start code.
- The 12-file limit: a design with many screens and states may not fit one PR; the skill says to split by group of
  screens. If that proves awkward for the Guides design (step 5), Christine decides on the limit.

## Proof
- `npm test` (TC-065, TC-134), check-spec, check-guardrails; `DESIGN_SHOTS=… npx playwright test e2e/designScreens.spec.mjs`
  writes the VI and EN PNGs.
