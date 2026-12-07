# Intent: Share the year recap to Facebook, Instagram and other social apps

Status: Approved (by Christine, 2026-12-07)
Requested: 2026-12-07 by Christine, in a Claude Code chat

## What we want
A traveller who has made a year (or trip) recap image or video in Bee There can post it to Facebook, Instagram or
another social app in a couple of taps, without having to work out where the file went. On a phone they pick the app
straight from Bee There; on a computer they get the file plus a clear next step for the app they chose.

## Done when
- After making a recap image or video, the user sees a **Share** choice next to **Save to device**.
- On a phone that supports it, Share opens the phone's share sheet with the file attached, so Facebook, Instagram
  (Feed / Story / Reels), TikTok, Zalo, Messenger etc. appear if installed.
- On a computer (where the system share dialog usually lists neither Facebook nor Instagram), or a phone that cannot
  share files, Share offers Facebook, Instagram, Other apps… (where the browser can share files) and Save: choosing
  Facebook or Instagram saves the file and gives a short VI/EN instruction plus a button that opens that site.
  (Revised 2026-12-07 after the design review: Facebook's share page only takes a link, so facebook.com is opened;
  computers are recognised as computers, not by "can share files" — pending Christine's OK.)
- Videos are made in a format Instagram and Facebook accept where the browser can (MP4); if the browser can only
  make WebM, the user is told before sharing.
- All new text is in Vietnamese and English; the change sits behind a feature flag (off by default).

## Business need
"allow user to share year recap image or video to other social media platform like facebook or instagram"

## Why
The recap already promises "ready to post in seconds", but today there is one combined "Save / share" button: on a
phone it may open the share sheet, on a computer it only downloads the file and tells the user to post it themselves.
Sharing is how other people discover Bee There.

## Constraints
- Free Firebase Spark plan, no server code, no paid service, no new dependency.
- Facebook and Instagram do not let a website post a photo or video directly to a user's account (that needs their
  business APIs, app review and a server). So we rely on the device's share sheet, and on computers on
  "save + open the app" — we cannot post on the user's behalf.
- The recap stays on the user's device; nothing is uploaded to our servers.

## Signal to watch
How many recaps are shared (share sheet completed) versus only saved — no target.

## Out of scope
- Posting automatically to a Facebook/Instagram account (login with Facebook, Graph API).
- Hosting the recap online with a public link / preview page.
- Changing the recap layouts themselves.

## Requirements
- REQ-077 — Share a recap image or video to social apps from the phone's share sheet (#177)
- REQ-078 — Share a recap to Facebook or Instagram from a computer (#178)
- REQ-079 — Recap videos in a format social apps accept (#179)
