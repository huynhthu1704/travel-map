# Design: Call-to-action button on site announcements

Made by: route B (Claude session)
Model: claude-opus-5-5
Instructions: fc52d13
Canvas: https://claude.ai/artifact/RoTsTWUANQeDuWMuVSyMb5#page-req-082-083 (page "REQ-082 / REQ-083 · Announcement button", drawn in English; ADR-029)

Status: Draft
Requirements: REQ-082, REQ-083

## Approach
The design is built on top of today's Site announcement screen, which stays exactly as it is. **The canvas page shows
the look**: screenshots of the real screens with the button added (a local prototype on the demo data). The HTML
screens below are the kit version that the design check needs.

The admin announcement editor (`src/pages/Admin.jsx`, `AnnouncementsAdmin`) keeps its form: text (Vietnamese,
English), tone, Publish now / Schedule, start and end time. Under the schedule fields and above the Preview it gets
one dashed card, "🔗 Button (optional)", built from the existing `field` and `grid-2` styles:
- button text in Vietnamese and in English, side by side on desktop and stacked on a phone;
- the link, with the help text under it.

The Preview shows the button inside the coloured banner, and the Announcements list shows it on the announcement's
banner too.

- **Links:** the admin can paste any web link (Christine, 2026-12-07). Bee There pages (`#/…` or
  `https://beetheremap.com/…`) open in the same tab; other websites open in a new tab. Links that are not web pages
  (for example `javascript:`) are refused.
- **Empty:** all three fields empty means no button. The announcement then looks exactly as today.
- **Banner:** the floating banner (`announce` in `src/App.jsx`) keeps its tone colours and ✕. The button is a small
  dark pill. On desktop it sits on the same line as the text, before ✕. On a phone it goes on its own line under the
  text, so the text keeps its two lines. Tapping it opens the link and closes the banner for that user, like ✕
  (Christine, 2026-12-07).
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
The desktop screens are on the canvas page, in the row 'Desktop 1280 px' (in English; the app shows every text in
Vietnamese and English):
- **SCR-1 desktop (REQ-082):** today's Admin page with its left tab list, Site announcement selected. The editor has
  the new Button card under the end time: the two button texts side by side, then the link. Below it come the
  preview with the button, Publish now / Cancel, and the Announcements list with the button on the live
  announcement. The error state shows the link field outlined in red, with the message under it.
- **SCR-2 desktop (REQ-083):** the banner floats centred under the header (at most 640 px wide, as today), with the
  text, the button and ✕ on one line.

## Notes
- Without the `https://` part, a pasted link such as `www.agoda.com/…` gets `https://` added when saved, so it still
  works. Christine can say if she prefers an error instead.
- The 24-character limit keeps the button on one line on a 360 px phone.
