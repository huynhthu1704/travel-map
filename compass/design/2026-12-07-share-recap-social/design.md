# Design: Share the year recap to Facebook, Instagram and other social apps

Made by: route B (Claude session)
Model: claude-opus-5-5
Instructions: fc52d13

Status: Draft
Requirements: REQ-077, REQ-078, REQ-079
Claude Design canvas: https://claude.ai/artifact/RoTsTWUANQeDuWMuVSyMb5#page-req-077-079 (page "REQ-077 / REQ-078 / REQ-079 · Share the recap", VI and EN rows; ADR-029)

## Approach
This changes only the end of the existing Recap studio (`src/components/RecapStudio.jsx`): the moment the recap
image or video is ready. The layouts, photo picker, theme and format choices stay as they are. Everything new is
behind the flag `recapShare` (off by default); with the flag off users keep today's single "Save / share" button.

- **Share and Save are two buttons (REQ-077):** "Chia sẻ" (primary) and "Lưu về máy" (secondary), plus "← Chỉnh tiếp".
  Today one button does both, so users do not know whether the file was shared or only downloaded.
- **Phones (REQ-077):** on a phone or tablet whose browser can share files, Share hands the file to the phone's own
  share sheet (Web Share API) with the caption "<recap title> #beethere". Facebook, Instagram (Feed / Story / Reels),
  TikTok, Zalo, Messenger… appear there if installed. The share sheet belongs to the phone, so it is not drawn.
  Closing it does nothing and shows no error.
- **Computers (REQ-078):** the choice is made by *phone vs computer*, not by "can the browser share files": Chrome,
  Edge and Safari on Windows / macOS can share files, but their system share dialog usually lists neither Facebook nor
  Instagram. So on a computer (and on a phone that cannot share files) Share always opens a "Chia sẻ lên…" sheet with
  Facebook, Instagram, Other apps… (only where the browser can share files; it opens the system share dialog) and
  Save to device. Choosing Facebook or Instagram saves the file, confirms it, and shows three short steps plus a
  button that opens the site in a new tab.
- **Video format (REQ-079):** the studio already prefers MP4 where the browser can record it. When it can only record
  WebM (e.g. Firefox), a notice under the result says Instagram may not accept it and suggests the image or Chrome /
  Safari. Share and Save still work.

Kit parts reused: `dk-back`, `dk-eyebrow`, `dk-h1`, `dk-h3`, `dk-card`, `dk-num`, `dk-body`, `dk-caption`, `dk-btn`
(`--primary`, `--secondary`, `--ghost`, `--block`), `dk-row`, `dk-alert`, `dk-scrim`, `dk-sheet`, `dk-option`,
`dk-badge`, `dk-alert--success`, `dk-inline`, `dk-stack`.

## Screens
### SCR-1 · Recap ready — Share and Save — REQ-077, REQ-079
- Purpose: after "Tạo ảnh" / "Tạo video", the traveller chooses to share or save the recap.
- Elements:
  - the Recap studio modal header "🎬 Tổng kết năm" with its close button (the studio is a modal in the app);
  - the recap preview (drawn as a summary card: 2026 · 4 countries · 11 places · 3 trips);
  - "✅ Đây là ảnh sẽ được chia sẻ hoặc lưu.";
  - "Chia sẻ" (primary, full width), then "Lưu về máy" and "← Chỉnh tiếp";
  - a caption that on a phone, Share opens the list of the user's apps;
  - saved: after "Lưu về máy" a toast confirms the file is on the device (REQ-077);
  - webm: a video made in WebM shows a notice above the buttons (REQ-079).
- States: default · saved · webm
- Screen: SCR-1-result.html, SCR-1-result-saved.html, SCR-1-result-webm.html

### SCR-2 · Share to… on a computer — REQ-078
- Purpose: the browser cannot hand the file to other apps, so the traveller picks where to post.
- Elements:
  - sheet "Chia sẻ lên…" with a one-line reason;
  - options Facebook (new post), Instagram (Feed, Story or Reels), Other apps… (only where the browser can share
    files) and Save to device;
  - Cancel.
- States: default
- Screen: SCR-2-share-to.html

### SCR-3 · Next steps for the chosen app — REQ-078
- Purpose: the file is saved; the traveller is told exactly how to post it, on a computer or on a phone that cannot
  share files (REQ-078, first criterion).
- Elements:
  - a green message "Đã lưu về máy (thường ở thư mục Tải về).";
  - title "Đăng lên Facebook" / "Đăng lên Instagram" and three numbered steps, worded to be right on a computer and
    on a phone that cannot share files (the same text for both: "open the app, or the button below"; no "tap" or
    "click");
  - "Mở Facebook ↗" opens facebook.com, "Mở Instagram ↗" opens instagram.com, each in a new tab;
  - Done closes the sheet.
- States: facebook · instagram
- Screen: SCR-3-next-steps-facebook.html, SCR-3-next-steps-instagram.html

## Notes
- **Change from the approved intent (needs the Product Owner's OK):** the intent said "Facebook also opens its share
  page with a link to Bee There". Facebook's share page only accepts a link, not a photo or video, so the post would
  show a Bee There link card without the recap. The design therefore opens facebook.com, where the user adds the saved
  file. REQ-078 and issue #178 were updated to match.
- **Instagram on a computer:** instagram.com lets people post photos and videos (videos become Reels) from a
  computer; Stories only from the phone app. Step 3 says so, and the SCR-2 option reads "Feed or Reels".
- **Caption:** the share sheet passes "<recap title> #beethere" as text, but Facebook and Instagram ignore text sent
  with a file, so the hashtag reaches only apps such as Zalo, Messenger or Mail. Today's code uses `#travelmap`; the
  new text uses `#beethere`, the product name, only when the flag `recapShare` is on; with the flag off the old
  button and `#travelmap` stay as they are.
- **Phone vs computer:** decided from the device (touch screen and mobile browser), not from whether the browser can
  share files — see Approach. Revised after the independent design review; needs the Product Owner's OK.
- **Posting for the user is not possible** without Facebook / Instagram business APIs, app review and a server (out
  of scope in the intent).
- **Trip recaps:** the studio also makes a trip recap ("🧳 Tổng hợp chuyến đi"); its result panel is the same, so Share,
  Save and the sheets work the same way. Only the year recap is drawn.
- **Recap preview:** the real result shows the generated image or video; the kit has no image block, so the design
  shows a summary card in its place.
- **Signal to watch:** count "shared" (share sheet completed or an app chosen) versus "saved" with the existing
  analytics events, without any personal data.
