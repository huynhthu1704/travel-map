# Plan: generate a design from the portal, route A (REQ-076)

Requirements: REQ-076 (issue #160) · Test cases: TC-135
Intent: `compass/intent/2026-12-03-designs-without-figma.md` (approved by Christine, 2026-12-03) · ADR-025
Design: none: process change, no app screens

## Files
- `compass/generate-design.mjs` — reference generator: sends INSTRUCTIONS.md, the kit and the tokens (cached) plus the
  approved requirements to Claude, writes `compass/design/<date>-<topic>/`, stamps route A / model / instructions
  commit, runs `check-design` with at most 3 fix rounds, links the design in spec.json only when it passes
- `tests/generateDesign.test.mjs` — TC-135 with a fake client (no API calls, no key)
- `package.json`, `package-lock.json` — `@anthropic-ai/sdk` as a dev dependency (approved by Christine)
- `.github/workflows/compass-design.yml` — the Compass Design Action (protected path; Christine approved the draft in chat, 2026-12-06)
- `compass/spec.json` + views — REQ-076 In build, TC-135, ADR-027; `compass/agent-knowledge.md`

## Steps
1. Generator + TC-135 → `npm test`. 2. Workflow after approval. 3. Spec, views, checks, PR with `human-approved`.

## Risks
- The key: read by the SDK from the secret, only in the generate step; never in prompt, logs or files (tested).
- A model can return unexpected files: only `design.md` and `SCR-n-name.html`, at most 9, are accepted.
- PRs opened with GITHUB_TOKEN do not start CI: the Action runs the checks itself and CI runs on the approval commit (Christine chose this, ADR-027).

## Proof
- `npm test` (TC-135), check-spec, check-guardrails; one real run of the Action after the secret is added.
