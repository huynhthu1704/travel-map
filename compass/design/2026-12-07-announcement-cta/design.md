# Design: Call-to-action button on site announcements

Made by: route B (Claude session)
Model: claude-opus-5-5
Instructions: fc52d13
Canvas: https://claude.ai/artifact/RoTsTWUANQeDuWMuVSyMb5#page-req-082-083 (page "REQ-082 / REQ-083 · Announcement button", drawn in English; ADR-029)

Status: Draft
Requirements: REQ-082, REQ-083

## Approach
The admin announcement editor (`src/pages/Admin.jsx`, `AnnouncementsAdmin`) keeps its form. Below the text, tone and
schedule fields it gets one card, "Button (optional)", with three fields: the button text in Vietnamese and in
English, and the link. The preview under the form shows the button as users will see it.

- **Links:** the admin can paste any web link (Christine, 2026-12-07). Bee There pages (`#/…` or
  `https://beetheremap.com/…`) open in the same tab; other websites open in a new tab. Links that are not web pages
  (for example `javascript:`) are refused.
- **Empty:** all three fields empty means no button. The announcement then looks exactly as today.
- **Banner:** the button sits in the floating banner (`announce` in `src/App.jsx`) under the text, next to ✕.
  Tapping it opens the link and closes the banner for that user, like ✕ (Christine, 2026-12-07).
- **Flag:** everything new is behind the feature flag `announceCta` (off by default). With the flag off, the editor
  has no button fields and the banner shows no button.

Kit parts reused: `dk-eyebrow`, `dk-h2`, `dk-field`, `dk-input`, `dk-field__error`, `dk-card`, `dk-caption`,
`dk-alert`, `dk-inline`, `dk-btn--dark dk-btn--sm`, `dk-btn--ghost`, `dk-btn--primary`. The kit has no banner block, so
the banner is drawn with `dk-alert`. In the app it keeps today's `announce` banner styles (tone colours).

## Screens
### SCR-1 · Announcement editor with a button — REQ-082
- Purpose: the admin adds a button label and a link to an announcement and checks it in the preview before saving.
- Elements:
  - eyebrow "Admin · Site announcement" and the title "New announcement";
  - the existing text fields (Vietnamese, English). Tone and schedule are unchanged and left out of the drawing;
  - card "Button (optional)":
    - button text in Vietnamese and in English, each at most 24 characters;
    - the link field;
    - a caption explaining which links open where, and that all three empty means no button;
  - preview of the banner with the button;
  - Cancel and Publish now (or Save schedule).
- States: default · error
  - error: a button text is filled in but the link is empty. The link field shows "Add a link for the button, or clear
    the button text." and nothing is saved. The same message pattern is used for the opposite case (a link but no
    text) and for a link that is not a web page.
- Screen: SCR-1-editor.html, SCR-1-editor-error.html

### SCR-2 · Announcement banner with a button — REQ-083
- Purpose: the user sees the announcement with its button and goes to the page in one tap.
- Elements:
  - the floating banner: announcement text, ✕ (Close), and the button "Open Guides" (link `#/guides`), in the
    user's language (the other language if theirs is empty);
  - the page underneath (My map) as today.
  - Tapping the button opens the Guides page in the same tab and closes the banner for good on this device.
    An outside link opens in a new tab and also closes the banner.
- States: default
- Screen: SCR-2-banner.html

## Desktop (1280 px)
The HTML screens above are phone only, because the design check accepts 360 px screens only (INSTRUCTIONS.md rule 6).
The desktop layout is drawn on the canvas page, in the row 'Desktop 1280 px' (drawn in English; the app shows every text in Vietnamese and English):
- **SCR-1 desktop (REQ-082):** the Admin page keeps its left tab list with Site announcement selected. The editor card
  shows the two text fields side by side. The button card has the Vietnamese text, English text and link on one row,
  then the caption, the preview and Cancel / Publish now on the right. The error state shows the message under the
  link field.
- **SCR-2 desktop (REQ-083):** the banner floats centred over the map (at most 640 px wide, as today), with the text,
  then the button and ✕ on the same line.

## Notes
- Without the `https://` part, a pasted link such as `www.agoda.com/…` gets `https://` added when saved, so it still
  works. Christine can say if she prefers an error instead.
- The 24-character limit keeps the button on one line on a 360 px phone.
