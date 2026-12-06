# compass/design/ — an approved design before any code (REQ-055)

The design shows **how** the approved requirements will look and behave, before anyone writes code.
**From REQ-064 on (REQ-074) it is generated as HTML phone screens** in the repo — by the Compass portal or by a
Claude session, with the same instructions, kit and check (`compass/design-kit/INSTRUCTIONS.md`, ADR-025). No Figma
connection is needed. Requirements before REQ-064 keep their Figma designs and rules (below).

## Three kinds of design file
- `compass/design/YYYY-MM-DD-topic/design.md` + `SCR-n-name.html` — **a generated design** (from REQ-064 on):
  one 360 px HTML file per screen and state, built only from the kit (`compass/design-kit/`). Format and rules:
  `compass/design-kit/INSTRUCTIONS.md`. `node compass/check-design.mjs` checks it (part of `npm test`);
  `e2e/designScreens.spec.mjs` keeps a screenshot of every screen with each CI run. The requirement points to it
  with `"design": "compass/design/<folder>/design.md"`.
- `compass/design/F-xxx.md` — **written by the Compass portal** from `compass/spec.json → features[].design`.
  Edit the design in the portal (or in spec.json), not the file.
- `compass/design/YYYY-MM-DD-short-topic.md` — **written by an agent or a designer** for requirements that are not
  designed in the portal, from the template below. The requirement points to it with
  `"design": "compass/design/<file>.md"` in `compass/spec.json`. A change without any UI says so explicitly:
  `"design": "none: <reason>"`.

## Flow
1. Every requirement of the change is **Approved** → draft the design (`Status: Draft`): one section per screen,
   each listing the REQ ids it delivers, its elements and its states (empty, loading, error, success).
2. **From REQ-064 on:** generate the screens (`compass/design-kit/INSTRUCTIONS.md`), run the design check and show
   the screenshots to the Product Owner. `check-spec` fails when such a requirement is In build or Done while its
   design is not a generated design that passes the check (REQ-074).
   **REQ-056 … REQ-063 (REQ-057): a design with UI must link at least one Figma frame** of the Bee There Figma file
   (`compass/spec.json → designTool`, page "📐 Feature designs": `<designTool>?node-id=…`); `check-spec` fails
   when such a requirement is In build or Done without one, and frames of other Figma files do not count. A session
   without the Figma connector asks the Product Owner to connect it (claude.ai → Connectors); the requirement stays
   Approved, not In build, until the design is drawn and approved.
   **Figma file layout (REQ-061):** every component (component or component set) lives on the page
   "🧩 Components", never on a feature or brand page — move one there when you create or find it. On
   "📐 Feature designs", put all screens of one feature in **one Figma section** named `<REQ ids> · <topic>` and link
   that section (and its frames) in the design file.
3. The Product Owner approves → `Status: Approved (by <name>, <date>)`. The approved version is the one in the merged
   commit. **Only then may code start**:
   `node compass/check-spec.mjs` fails when a requirement is In build or Done while its design is not Approved,
   and when a requirement from **REQ-052** on (below the REQ-101 baseline) has no `design` at all.
   Bee There specifics: design phone (360 px) first, reuse `src/styles/tokens.css`, give every text a VI and EN string,
   and put a new user-facing screen behind a default-off feature flag.
4. If the design must change during the build, set it back to Draft, update it and get it approved again.

## Template
For a generated design (from REQ-064 on) replace the `Design tool:` line with `Made by: route A (portal)` or
`Made by: route B (Claude session)`, `Model: <model id>` and `Instructions: <commit>`, replace `Frame:` with
`- Screen: SCR-1-name.html, SCR-1-name-empty.html` (one file per listed state; States separated by `·` or `,`), and
add `No screen: REQ-xxx — <reason>` for a requirement with nothing to draw.

```markdown
# Design: <short title>

Status: Draft
Requirements: REQ-xxx, REQ-yyy
Design tool: <link to the feature's Figma section on "📐 Feature designs">

## Approach
<layout, navigation, components and styles reused>

## Screens
### SCR-1 · <name> — REQ-xxx
- Purpose: <what the user does here>
- Elements: <key components and content>
- States: <empty · loading · error · success>
- Frame: <link>

## Notes
<accessibility, phone layout, open questions>
```
