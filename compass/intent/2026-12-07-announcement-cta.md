# Intent: Call-to-action button on site announcements

Status: Approved (by Christine, 2026-12-07)
Requested: 2026-12-07 by Christine, in chat with Claude

## What we want
Admins can give a site announcement an optional button with a short label (VI + EN) and a link, so users who read
the banner can go straight to the page it talks about (a new feature, a guide, a trip-planning page, or an outside
page) in one tap instead of searching for it.

## Done when
- When writing or editing an announcement, the admin can add a button label (VI + EN) and a link, see it in the
  preview, and remove it again.
- The banner shows the button next to the text. Tapping it opens the page: a page inside Bee There opens in the same
  tab, an outside link opens in a new tab. Tapping the button also closes the banner for that user, like ✕.
- Announcements without a button look and behave exactly as they do today.
- The new option is behind a feature flag that is off by default, so it can be tried before release.

## Business need
"I want to add a CTA button for announcement in case I want to add a hyperlink to navigate user to a designated page."

## Why
Announcements tell users about new features or events, but today they are text only, so the user has to find the page
on their own.

## Constraints
- Free Firebase Spark plan, no server code: the button is stored on the announcement in `settings/site`.
- Any web link the admin pastes is allowed (Christine: "should not restrict them to only paste Bee There link"):
  `http://` or `https://` links and Bee There pages (`#/…`). Only links that could run code or are not web pages
  (for example `javascript:` or `data:`) are refused, for safety.
- VI + EN text; phone and desktop; the close (✕) button keeps working.

## Signal to watch
None (small convenience).

## Decisions in chat (2026-12-07)
- Tapping the button closes the banner for that user (same as ✕).
- The admin pastes the link by hand; no list of Bee There pages, and links are not limited to Bee There.

## Out of scope
- Counting how many users tap the button.
- More than one button per announcement; images or rich text in the banner.

## Requirements
- REQ-082 — Admin adds a call-to-action button to an announcement
- REQ-083 — Users tap the announcement button to open its page
