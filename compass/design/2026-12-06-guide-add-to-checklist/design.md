# Design: Add a Guide suggestion to a trip checklist

Made by: route A (portal)
Model: claude-opus-5-5
Instructions: fc52d13

Status: Approved (by Christine, 2026-12-06)
Requirements: REQ-064, REQ-065

## Approach
The Guide country page (`src/pages/Guide.jsx`, `CountryGuide`) keeps its layout: back link, title and one card per section. Each suggestion becomes a list row (`dk-row`) with a small soft button "+ Checklist". Its accessible name says what is added ("Thêm vào checklist: …").

- **One trip:** a traveller who owns exactly one trip adds the suggestion with one tap. It goes straight to that trip's checklist.
- **Two or more trips:** the traveller first picks the trip in a bottom sheet (`dk-sheet`, `role="dialog"`). Nothing is saved until they tap a trip. This works like the existing "add a place to a trip" modal (`AddSpotModal`): tapping a trip adds the item.
- **No trip:** the sheet shows an empty state with "Create a trip".

The new item appears unticked on the trip's shared checklist without a page reload (SCR-3). It is a normal checklist item, so every trip member ticks it the same way as any other item.

Kit parts reused: `dk-back`, `dk-eyebrow`, `dk-h1`, `dk-card`, `dk-row`, `dk-btn--soft dk-btn--sm`, `dk-scrim`, `dk-sheet`, `dk-option`, `dk-badge`, `dk-check`, `dk-caption`.

## Screens
### SCR-1 · Guide suggestions with 'Add to checklist' — REQ-064
- Purpose: the traveller reads the Singapore Guide and adds a suggestion to their trip's checklist with one tap.
- Elements:
  - back link and the "Cẩm nang" eyebrow, then the title 🇸🇬 Singapore;
  - a section card "Visa & giấy tờ" with two suggestion rows; one of them is longer than 120 characters;
  - a section card "Tiền" with one row;
  - each row has a "+ Checklist" soft button whose aria-label names the suggestion.
- States: default
- Screen: SCR-1-guide.html

### SCR-2 · Choose the trip — REQ-065
- Purpose: a traveller who owns two or more trips picks which trip's checklist gets the suggestion, before anything is saved.
- Elements:
  - bottom sheet over the Guide, titled "Thêm vào chuyến nào?", with the suggestion text quoted under the title;
  - one option per trip whose checklist the traveller can edit: Singapore & Malaysia and Kyoto 2027, with dates. Bali 2027, where the traveller is only a member, is not listed;
  - a caption explaining that only editable trips are shown;
  - a Cancel button.
  - Tapping a trip adds the item to that trip only.
- States: default · empty
  - empty: the traveller has no trip yet. The sheet says a trip is needed first, offers "Tạo chuyến đi" (primary) and Cancel. No item is saved.
- Screen: SCR-2-trip-sheet.html, SCR-2-trip-sheet-empty.html

### SCR-3 · Trip checklist after adding — REQ-064
- Purpose: the traveller (and every trip member) sees the added suggestion on the shared checklist straight away.
- Elements:
  - back link, then the trip title Singapore & Malaysia with dates and member count;
  - the checklist card, which holds:
    - existing items (one ticked);
    - the newly added "Hộ chiếu còn hạn ít nhất 6 tháng.", unticked;
    - the long SG Arrival Card suggestion, saved cut to its first 120 characters, unticked;
  - a caption that the whole group sees and ticks this checklist.
- States: success
- Screen: SCR-3-checklist-success.html

## Notes
- **"Have a trip selected" (REQ-064):** this design reads it as follows.
  - If the traveller owns exactly one trip, that trip is the target and the add takes one tap with no sheet.
  - With two or more trips, SCR-2 asks first (REQ-065).
  - The Product Owner should confirm this reading.
- **Truncation:** text over 120 characters (`CHECK_ITEM_MAX`) is cut silently at 120 characters, which can split a word ("… 6 tháng k"). The add still succeeds. Open question: should the cut end at a word boundary or add an ellipsis?
- **Member-only trips:** trips where the traveller cannot edit the checklist are hidden, not shown greyed out. Open question: show them disabled instead?
- **Create a trip (SCR-2 empty):** opens the existing new-trip screen (`#/trips?new=1`), as the current "add a place" modal does.
- **Not drawn here, covered by other requirements:**
  - the confirmation toast and error message (REQ-067);
  - the duplicate block (REQ-066);
  - making the action easy to find (REQ-070);
  - admin counts (REQ-068, REQ-069).
- **Accessibility:**
  - every add button has an aria-label naming the suggestion;
  - the sheet is `role="dialog"` with `aria-modal` and `aria-labelledby`;
  - all touch targets are at least 44 px;
  - all text has VI with EN in `data-en`.
- **Intent open question, still unconfirmed:** what "increase the number of user" means. It does not change these screens.