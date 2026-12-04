# Intent: See which of Vietnam's 34 provinces I have been to

Status: Approved (by Christine, 2026-12-04)
Requested: 2026-12-04 by Christine, in chat (market research for features that attract more users → deeper analysis
of idea 3 "Vietnam provinces map"; answer to Q-01: "34 only")

## What we want
Vietnamese travellers can see at a glance which of Vietnam's 34 provinces and cities they have been to, how many that
is ("18/34"), and share it with friends. It fills in by itself from the places and check-ins they already saved, so
existing users see their progress on day one, and every shared card brings friends back to Bee There.

## Done when
- A user can open a Vietnam view of the map that shows the 34 provinces and cities (since 1 July 2025); a province is
  highlighted when the user has at least one visited place or check-in inside it.
- The view shows the count "N/34" with a progress bar, in Vietnamese and English.
- The user can share the result as an image card in the Bee There style, with a link back to beetheremap.com.
- The map of Vietnam includes the Hoàng Sa and Trường Sa archipelagos as Vietnamese territory, and the boundary data
  is used under a licence that allows it, with the required credit shown.
- It is behind a default-off feature flag; Super admin tries it first.

## Business need
"Research market and suggest what feature that I can add to Bee There to attract more users." After the research and
the deeper analysis, for the provinces map: "34 only".

## Why
Young Vietnamese travellers set and share goals such as "all 63 provinces before 30"; Gody's colour-in map image is
posted on social media (mia.vn; Nhân Dân "Yêu lắm Việt Nam" campaign, 11,000+ check-ins). Those tools are filled in by
hand and are not linked to real trips; global apps (Skratch, Mapsprink) colour countries or US states, not Vietnamese
provinces. Bee There already stores the coordinates of every visited place, so it can fill the map in automatically.
Vietnam has had 34 provincial-level units since 1 July 2025 (National Assembly resolution of 12 June 2025).
Evidence level: articles and anecdotes, no Bee There usage data yet.

## Constraints
- No monthly cost, no server: the province of a place is worked out in the browser; Firebase stays on Spark.
- 34 provinces only (Christine, 2026-12-04) — no switch to the former 63.
- Boundary data: licence checked and credit shown; must include Hoàng Sa and Trường Sa; simplified and loaded only when
  the Vietnam view opens, so the first page stays fast (REQ-011/015).
- No new dependency if it can be avoided (the app already draws country shapes with Leaflet and topojson-client).
- Bilingual (VI + EN); behind a feature flag (`defaultOn: false`).

## Signal to watch
How many users open the Vietnam view and how many share the card. No target.

## Out of scope
- The former 63 provinces; districts, communes or wards.
- Provinces or regions of other countries.
- Comparing with friends, badges, and the province count in the year recap (possible later intents).
- Asking users to tick provinces by hand.

## Requirements
- REQ-077 — Vietnam view of the map with its 34 provinces and cities
- REQ-078 — Provinces I have been to are highlighted automatically
- REQ-079 — Count of provinces visited, "N/34", with a progress bar
- REQ-080 — Share my provinces map as an image card
- REQ-081 — Admin sees how often the Vietnam view is opened and the card shared
