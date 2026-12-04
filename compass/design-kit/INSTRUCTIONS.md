# Generate a Bee There design (REQ-072)

These are **the** instructions for drawing a design from approved requirements. Both routes use this file as it is:
- **Route A — portal:** the Compass portal starts the design GitHub Action, which sends this file, the kit and the
  requirements to Claude (REQ-076).
- **Route B — Claude session:** the repo skill `generate-design` follows this file (REQ-075).

Do not copy these rules elsewhere; link to this file. A change here changes both routes at once.

## Inputs
1. The approved requirements: their entries in `compass/spec.json` (id, title, story, `ac`) and their intent file.
2. The kit: `compass/design-kit/kit.css` (classes `dk-…`) and the example screens in `compass/design-kit/kit.html`.
3. The brand tokens: `src/styles/tokens.css` (loaded by `kit.css`; never edit it for a design).
4. For a screen that changes an existing page: the page's code under `src/pages/` or `src/components/`, so the
   design matches what users already see.

## Output (one format for both routes)
A folder `compass/design/YYYY-MM-DD-topic/` with:
- `design.md` — the design file (template in `compass/design/README.md`), Status Draft, one `### SCR-n · <name> — REQ-xxx`
  section per screen with Purpose, Elements, States and `Screen: SCR-n-name.html`. Under the title it records
  `Made by: route A (portal) | route B (Claude session)`, `Model: <model id>`, `Instructions: <commit of this file>`.
- `SCR-n-name.html` — one file per screen and state (e.g. `SCR-2-add-sheet.html`, `SCR-2-add-sheet-error.html`).

Each screen file:
```html
<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=360">
  <meta name="dk-screen" content="SCR-2">
  <meta name="dk-reqs" content="REQ-064, REQ-065">
  <meta name="dk-state" content="error">  <!-- default | empty | loading | error | success | … -->
  <title>SCR-2 · Add to checklist — error</title>
  <link rel="stylesheet" href="../../design-kit/kit.css">
  <script src="../../design-kit/kit.js" defer></script>
</head>
<body>
  <main class="dk-screen"> … </main>
</body>
</html>
```

## Rules (the design check, REQ-073, tests each one)
1. **Every requirement has a screen.** Each REQ id on the `Requirements:` line of `design.md` appears in `dk-reqs` of
   at least one screen, or `design.md` has a line `No screen: REQ-xxx — <reason>` (e.g. a rule with nothing to draw).
2. **Kit and tokens only.** Only `kit.css` and `kit.js` are loaded; no `<style>` block, no other stylesheet or
   script, no colour, font or shadow in a `style=""` attribute. Inline `style` is allowed only for layout
   (`margin`, `padding`, `gap`, `width`, `height`, `flex`, `grid`, `align-…`, `justify-…`, `position`, `top/left/right/bottom`,
   `text-align`); spacing (`margin`, `padding`, `gap`, offsets) uses `var(--spacing-…)`, `0` or `auto`. Need a new building block? Add it to `kit.css` and `kit.html` in its own reviewed change.
3. **VI and EN.** Every visible text is Vietnamese (the default) with the English in `data-en` on the same element:
   `<button class="dk-btn dk-btn--primary" data-en="Add">Thêm</button>`. Same for `aria-label` → `data-en-aria-label`
   `placeholder` → `data-en-placeholder`, `title` → `data-en-title` and `alt` → `data-en-alt` (every `<img>` has
   `alt`; `alt=""` when decorative). Put `data-en` on the innermost element that holds only text (English
   replaces the element's whole content, so bold text or an icon inside it would be lost): wrap mixed text in `<span>`s.
   Open a screen with `?lang=en` to see the English. Numbers, dates, `[N]` and emoji need no translation; mark a
   name that is the same in both languages (a place, a person, a trip) with `data-same`:
   `<h1 class="dk-h1" data-same>Singapore</h1>`.
4. **Accessible names.** Every `button`, `a`, `input`, `select` and `textarea` has a name: its text, a `<label for>`,
   or `aria-label`. Icon-only buttons always get `aria-label`. Toggles use `aria-pressed` (chips) or
   `role="switch"` + `aria-checked`. Dialogs and sheets use `role="dialog"` + `aria-labelledby`; error messages
   `role="alert"`. Touch targets are at least 44 px (the kit's buttons already are).
5. **Required states are drawn.** For every screen draw each state its requirements name in Given/When/Then
   (typically empty, error and success). In `design.md` each screen lists them (`- States: default · empty · error`)
   and its files (`- Screen: SCR-1-guide.html, SCR-1-guide-empty.html`); the check wants one file per listed state
   (its `dk-state`) and no file or state that is not listed.
6. **Phone first, 360 × 780.** One `.dk-screen` per file. Use `.dk-screen--scroll` only for a long page.
7. **Readable.** Small and secondary text uses `.dk-caption` / `.dk-secondary` (`--color-text-secondary`), never
   `--color-text-muted` (below WCAG AA on white). Brand-coloured text uses the kit classes (`.dk-brand`, `.dk-eyebrow`; `--dk-text-brand`, ≥ 4.5:1), not
   `--color-text-brand` directly. Don't put text on the brand yellow except in the primary button.
8. **Realistic content.** Use the demo trips (Singapore & Malaysia, Kyoto, Bali) and real-sounding text, never
   "Lorem ipsum". Mark numbers that do not exist yet as `[N]`.
9. **No invented features.** Draw only what the requirements and their intent say. Open questions go under
   `## Notes` in `design.md`, not into the screens.

## After generating
- Run the design check and fix every failure: `node compass/check-design.mjs compass/design/<folder>` (`npm test`
  runs it on every design folder, so CI fails on a broken design). Also check the kit classes, inline styles,
  scripts, icons (`aria-hidden="true"` or `aria-label`, colours only `currentColor`) and the phone frame.
- Look at the screens before asking for approval: `npx playwright test e2e/designScreens.spec.mjs` takes a 360 px
  screenshot of every screen in VI and EN; CI keeps them in the run's `playwright-report` artifact.
- Code for a requirement from REQ-064 on starts only when its design is Approved and passes the check (REQ-074,
  `check-spec`).
- Open a PR with the folder; the Product Owner approves the design there (`Status: Approved (by …, date)`). The
  approved design is the one in the merged commit.
