---
name: generate-design
description: Use when asked to design approved Bee There requirements from REQ-064 on ("design REQ-xxx", "draw the screens for …"). Generates the design as 360 px HTML screens from the shared kit in compass/design-kit/, runs the design check and the screenshots, and opens the design PR for the Product Owner's approval — no Figma needed (route B, REQ-075).
---

# Generate a design in a Claude session (route B)

**The rules are in `compass/design-kit/INSTRUCTIONS.md` — read it first and follow it as it is.** It is the one source
for both routes (the portal's GitHub Action is route A, REQ-076), so a design made here and one made by the portal look
and behave alike. Do not copy its rules into this skill or into the design; link to it.

## Before you start
- Every requirement to design is **Approved** (or In build) in `compass/spec.json` and from **REQ-064 on**. Earlier
  requirements keep the Figma flow (REQ-057, `compass/design/README.md`).
- Its intent file is Approved. If a requirement has no screens, it gets `"design": "none: <reason>"` instead.
- Branch from fresh `main`: `compass/REQ-xxx-design-<topic>`.

## Steps
1. **Read** `compass/design-kit/INSTRUCTIONS.md`, the requirements (story + `ac`) and their intent, the gallery
   `compass/design-kit/kit.html` (copy blocks from it), and the code of any page the design changes.
2. **Write** `compass/design/YYYY-MM-DD-<topic>/design.md` (Status: Draft) and one `SCR-n-<name>.html` per screen and
   state, in the format of INSTRUCTIONS.md. Record under the title:
   - `Made by: route B (Claude session)`
   - `Model:` the model this session runs on (the `get_session` tool's `last_served_model`, or the configured model id)
   - `Instructions:` `git log -1 --format=%h -- compass/design-kit/INSTRUCTIONS.md`
3. **Check** `node compass/check-design.mjs compass/design/<folder>` and fix every problem. At most **3 fix rounds**:
   if it still fails, stop — no PR — and tell Christine in plain words what still fails and why.
   The kit has no block you need? Do not invent one in the screen: say so, and add it to `kit.css` + `kit.html` in its
   own reviewed change first.
4. **Look** at every screen: `DESIGN_SHOTS=<scratchpad dir> npx playwright test e2e/designScreens.spec.mjs --project desktop --trace off`
   saves a 360 px PNG per screen in VI and EN. Open each one; fix what looks wrong (cut-off text, overlap, empty
   areas), then re-run step 3.
5. **Link** the design: set `"design": "compass/design/<folder>/design.md"` on each requirement in
   `compass/spec.json`, run `node compass/build-views.mjs` and `node compass/check-spec.mjs`.
6. **PR** (≤ 12 files; a design with more screen files than fit is split into one PR per group of screens, each
   listing its own screens). A design is not code, so it needs no plan file (REQ-053). List the screens in the PR body
   and send Christine the screenshots (the PNGs — she is not expected to open HTML files). Run the independent review (compass/REVIEW.md).
7. **Approval:** Christine approves in chat → set `Status: Approved (by Christine, <date>)` in `design.md`, push,
   fresh review, merge. The approved design is the version in the merged commit. Only then may code start
   (`check-spec` blocks In build otherwise, REQ-074).

## Enforced by
- `compass/check-design.mjs` (REQ-073, run by `npm test` through `tests/designCheck.test.mjs`): the format and rules of every design.
- `compass/build-views.mjs` (REQ-074, `check-spec`): no code before the design is Approved and passes the check.
- `tests/skills.test.mjs` (TC-134): this skill exists, points to INSTRUCTIONS.md, records route B and runs the check and the screenshots.
