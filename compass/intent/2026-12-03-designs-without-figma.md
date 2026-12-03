# Intent: Designs generated from approved requirements, without Figma, the same from the portal or a Claude session

Status: Approved (by Christine, 2026-12-03)
Requested: 2026-11-30 / 2026-12-03 by Christine, in chat (after the REQ-024 design pilot: "replace figma with claude
design … figma requires mcp to connect in the portal while claude design does not need"; generation runs in "both A
and B, ensure the same results despite generating in the portal or claude session")

## What we want
Once the Product Owner approves a requirement with screens, its design is drawn for her to approve without needing a
Figma connection. A design can be generated in the Compass portal or in a Claude session, and whichever way it was made
it looks the same, follows the same Bee There brand and rules, and passes the same checks, so she reviews and approves
it the same way.

## Done when
- A design is a set of phone-first (360 px) screen files in the repo, one per screen, listed with their REQ ids in the
  design file, built only from the Bee There brand tokens and a shared kit of building blocks (button, chip, card,
  bottom sheet, message, list row).
- The portal and a Claude session use the same instructions, the same brand files and the same output format from the
  repo. The design file records which of the two made it.
- One automatic check runs on every design, whichever way it was made: every requirement has a screen, the screens use
  the shared kit and tokens only, every text has VI and EN, buttons and fields have accessible names, and the required
  states are drawn. It also takes a screenshot of every screen for the review.
- The approved version is fixed: it is the version in the merged commit, so it cannot change after approval.
- The Figma rules (REQ-057 frame link, REQ-061 components page and sections) no longer apply to new requirements.
  Earlier Figma designs stay as they are.

## Business need
"The reason why I want to replace figma with claude design is that figma requirement mcp to connect in the portal
while claude design does not need." / "Both A and B, ensure the same results despite generating in the portal or
claude session."

## Why
Drawing in Figma only works through the Figma connector (MCP): Figma's normal web API can read designs but not create
them. The portal would need that connector, a Figma login and Figma's usage limits, and Claude sessions without the
connector have had to stop and wait (REQ-057). In the REQ-024 pilot (2026-11-30, both routes drew the same 8 screens)
the HTML route needed no connector and gave screens that are closer to the code. It also showed what HTML lacks: no
shared building blocks and no visual check. The shared kit and the automatic check below add those.

## Constraints
- "The same result" means the same format, brand, building blocks, rules and checks, not identical pixels. An AI
  never writes exactly the same file twice, so the shared kit and the check make the results look and behave alike.
- Portal route (A): calls Claude with an Anthropic API key, paid per use (about $0.40–0.70 per feature at Opus 5.5
  prices, estimated from the pilot). The key is stored only in the portal or as a GitHub secret, never in the repo.
  Needs Christine's approval as a new paid service.
- Claude session route (B): runs on Christine's Claude plan, no new cost.
- The Bee There brand stays as it is: `src/styles/tokens.css` stays the single source of colours, fonts and spacing.
- Free Firebase Spark plan unchanged; no Figma connector needed anywhere.

## Out of scope
- Redrawing earlier Figma designs; deleting the Figma file.
- Generating the app's code from the design (code still follows the approved design by hand).
- The portal's own code (its owner builds route A in the portal; this repo provides the shared instructions, kit,
  check and a reference script the portal can call).

## Requirements
- REQ-072 — Shared design instructions and kit, one source for the portal and Claude sessions (#156)
- REQ-073 — Automatic design check with screenshots (#157)
- REQ-074 — Designs no longer need Figma for new requirements (#158)
- REQ-075 — Generate a design in a Claude session, route B (#159)
- REQ-076 — Generate a design from the portal, route A (#160)

Numbers assume the portal's 8 Guides requirements become REQ-064…REQ-071 (spec repair, still to be agreed).
New library `@anthropic-ai/sdk` for the route A generator approved by Christine in chat (2026-12-03).
