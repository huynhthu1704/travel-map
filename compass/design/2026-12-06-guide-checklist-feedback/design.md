# Design: Guide suggestions — feedback, duplicates and admin count

Made by: route B (Claude session)
Model: claude-opus-5-5
Instructions: fc52d13

Status: Approved (by Christine, 2026-12-06)
Requirements: REQ-066, REQ-067, REQ-068, REQ-069, REQ-070

## Approach
This builds on the approved design for REQ-064/REQ-065 (`compass/design/2026-12-06-guide-add-to-checklist/`). The
Guide page, its "+ Checklist" button and the "Add to which trip?" sheet stay as they are; this design adds what
happens after a tap, and the admin count.

- **Visible on every suggestion (REQ-070):** each suggestion row always shows its own "+ Checklist" button next to the
  text — no menu, no long-press. It is a real `<button>`, so it is reached with Tab and activated with Enter or Space.
  Its accessible name contains the full suggestion text ("Thêm vào checklist: Hộ chiếu còn hạn ít nhất 6 tháng.").
- **Confirmation (REQ-067):** after a successful add, a toast names the trip ("Đã thêm vào checklist Singapore &
  Malaysia", with "Xem" to open it) and the row's button changes to "✓ Đã thêm".
- **Error (REQ-067):** if the add cannot be saved, a red toast says it was **not** added and what to do ("Kiểm tra kết
  nối rồi thử lại") with "Thử lại". The button stays "+ Checklist"; nothing appears on the checklist. A retry adds the
  item once.
- **Duplicate (REQ-066):** adding a suggestion that is already on that trip's checklist adds nothing and says so in
  the toast. In the trip sheet, a trip that already has it is shown disabled with "Đã có trong checklist này"; other
  trips can still receive it. An item counts as a duplicate even after it was renamed (the item remembers which
  suggestion it came from).
- **Admin count (REQ-068, REQ-069):** a "Guide suggestions added" block in Admin → Insights with period chips (7 days,
  30 days, all time), the total, and one row per Guide including Guides with 0. Only successful adds are counted.

Kit parts reused: `dk-back`, `dk-eyebrow`, `dk-h1`, `dk-h2`, `dk-card`, `dk-row`, `dk-btn--soft`, `dk-btn--done`,
`dk-toast`, `dk-toast--error`, `dk-scrim`, `dk-sheet`, `dk-option`, `dk-badge`, `dk-chips`, `dk-chip`, `dk-num`,
`dk-strong`, `dk-caption`.

## Screens
### SCR-1 · Guide after tapping "+ Checklist" — REQ-066, REQ-067, REQ-070
- Purpose: show the action on every suggestion and what the traveller sees after tapping it.
- Elements:
  - the Singapore Guide with three suggestions, each with its own "+ Checklist" button (REQ-070);
  - after a successful add: the button of that suggestion reads "✓ Đã thêm" and a toast names the trip, with "Xem";
  - duplicate: the same suggestion is tapped again for the same trip — the toast says it is already on that
    checklist and nothing was added;
  - error: a red toast "Chưa thêm được." with what to do next and "Thử lại"; the button stays "+ Checklist".
- States: default · success · duplicate · error
- Screen: SCR-1-guide.html, SCR-1-guide-success.html, SCR-1-guide-duplicate.html, SCR-1-guide-error.html

### SCR-2 · Choose the trip, one already has it — REQ-066
- Purpose: a traveller with two trips adds a suggestion that is already on one of them.
- Elements:
  - the "Thêm vào chuyến nào?" sheet from the approved REQ-065 design, with the suggestion quoted;
  - Singapore & Malaysia disabled with "Đã có trong checklist này";
  - Kyoto 2027 still selectable, so the suggestion can go to another trip;
  - Cancel.
- States: duplicate
- Screen: SCR-2-trip-sheet-duplicate.html

### SCR-3 · Admin Insights: Guide suggestions added — REQ-068, REQ-069
- Purpose: an Admin sees how many Guide suggestions were added to checklists, overall and per Guide.
- Elements:
  - back link to Admin, eyebrow "Admin · Thống kê", title;
  - period chips 7 ngày · 30 ngày · Tất cả (30 days selected);
  - the total as a number card, with a caption that duplicates and failed adds are not counted;
  - "Theo cẩm nang": one row per Guide with its count; a Guide without adds shows 0 (Indonesia);
  - a caption that only counts are kept: no names, emails, user ids or trips.
- States: default · empty
  - empty: no adds in the selected period; the total is 0 and every Guide is still listed with 0.
- Screen: SCR-3-insights.html, SCR-3-insights-empty.html

## Notes
- **No permission (REQ-068, third criterion):** the block lives inside Admin → Insights, which users without the
  Insights permission already cannot open; nothing new is drawn for them.
- **Keyboard and screen reader (REQ-070):** not visible in a screenshot. Each button is a native button in reading
  order right after its suggestion text, with the full text in its accessible name; the toasts use `role="status"`
  (success, duplicate) and `role="alert"` (error) so they are read out.
- **Toast vs. message on duplicate:** the duplicate message is a normal (not red) toast, because nothing went wrong.
  Open question for the Product Owner: should it also offer "Thêm vào chuyến khác" (add to another trip)?
- **"Đã thêm" button:** it stays tappable, so the suggestion can still be added to another trip through the sheet
  (REQ-066, second criterion). With a single trip, tapping it again shows the duplicate toast.
- **Insights layout:** the existing Insights page uses its own cards; this block is drawn with the kit and will follow
  the page's existing style in code. Where in the page it sits (e.g. under "Engagement") is decided when coding.
- **Demo data:** names and dates follow the approved REQ-064/065 design; `[N]` marks counts that do not exist yet.
