# Analytics and SEO pass — December 11, 2026

An audit of GA4, Google Search Console and on-page SEO for https://gojoetown.com/, the fixes, and the settings now in place.

## What was checked

- Live HTML, response headers, `robots.txt`, `sitemap.xml`, redirects (`http`, `www`), favicon and social image URLs, JSON-LD.
- GA4 hits from a real Chrome session (`/g/collect` requests), then the GA4 admin: data stream, enhanced measurement, events, key events, custom definitions, data retention and the Search Console link.
- Search Console: property type and verification, sitemaps, page indexing and URL Inspection for each page.

## Findings

| Area | Finding | Action |
| --- | --- | --- |
| GA4 tag | One tag on `index.html`, correct ID, events fire (`page_view`, `sound_toggle` and the rest return 204). | Kept. |
| GA4 scroll | `scroll` (90%) was sent on every page load with no scrolling. `gtag.js` came from cache at about 40 ms, before `style.css` (86 ms) and before parsing finished (128 ms), and measured a one-screen document. Every visit looked like a full read. | GA4's enhanced-measurement Scrolls switched off; `js/main.js` sends the same `scroll` event (`percent_scrolled: 90`) only after a real scroll. `gtag.js` stays `async`. A first attempt loaded `gtag.js` with `defer` (ddde62c); it also stopped the false scroll, but it depends on load timing, so it was replaced by the event above (e8b646d). The validator requires `async` and the scroll call. |
| GA4 key events | Only GA's default placeholders; `app_store_click` (the site's one conversion) was not a key event. | Marked `app_store_click` as a key event. |
| GA4 parameters | No custom dimensions, so `placement`, `unit`, `era` and the rest could not be reported. | Registered 10 event-scoped dimensions (README lists them). |
| GA4 retention | Event data retention was 2 months. | Set to 14 months. |
| GA4 stream URL | `https://www.gojoetown.com`, not the canonical host. | Set to `https://gojoetown.com`. |
| GA4 ↔ GSC | Already linked (September 5, 2026). | Kept. |
| GSC | Domain property, DNS-verified (two TXT tokens on Vercel DNS; GSC reports one unused). Sitemap submitted September 5, last read December 4, 2 pages discovered. Home indexed; `press.html` unknown to Google; trailer video not indexed. | Sitemap `lastmod` bumped, sitemap resubmitted and indexing requested after deploy (see receipts). |
| Redirects | `www` → apex is a temporary 307 (www is not attached to the Vercel project); `http://www` takes two hops. | Attached `www.gojoetown.com` to the project with a 308 to `gojoetown.com` (see receipts). |
| Meta description | Home description was 233 characters and truncated in results. | 158 characters. Privacy description expanded from 44 to 151. |
| Social tags | Privacy had no Open Graph or Twitter tags; the press kit had `twitter:card` only. | Full Open Graph and Twitter tags on every page. |
| Favicon | `favicon.ico` is 48×48 (what Google Search needs) but was linked only as `shortcut icon` on the home page, not at all on sub-pages. | `<link rel="icon" href="/favicon.ico" sizes="48x48">`, a 192 px PNG and `site.webmanifest` on every page. |
| Structured data | VideoGame + FAQPage valid; no WebSite entity for the site name in results; trailer `uploadDate` had no time zone and no duration. | Added WebSite (`Joe Town`, alternate `GoJoeTown`); trailer `uploadDate` with time zone and `duration` `PT36S`. |
| `llms.txt` | Missing (404). | Added: summary, key facts, page and App Store links, no version numbers. |
| `robots.txt` | Allows all, points to the sitemap. | Kept. |

## Left as is, on purpose

- `press.html` and `privacy.html` do not load GA4, as the privacy page promises. Press-kit visits and art downloads are therefore not measured; changing that means changing the privacy copy first.
- The trailer lives in a dialog, so Google will not index it as a video (it needs a page where the video is the main content). A dedicated trailer page would fix that if video search matters.
- No Google Signals and no advertising features.

## Receipts

- Commits on `main` and `prod`: `ddde62c` (SEO pass and the first scroll fix), `e8b646d` (async tag, scroll event from `main.js`), then this record. Vercel production deployments READY for each (`joe-town-site-l1s9h3et0…`, `joe-town-site-1nes18jk1…`).
- Live checks after `e8b646d`: home loads `gtag.js` async and `main.js?v=20261211-a1`; a fresh load sends `page_view` only (no `scroll`); scrolling to the bottom sends `scroll` with `percent_scrolled=90` (204). `llms.txt` 200 `text/plain`, `site.webmanifest` 200 `application/manifest+json`, `images/favicon-192.png` 200. Every page serves its title, description, canonical, Open Graph and Twitter tags, the 48 px favicon link and the manifest link.
- GA4 admin (property *Joe Town, Marketing Site*): `app_store_click` marked as a key event; event data retention 2 → 14 months; stream URL `https://www.gojoetown.com` → `https://gojoetown.com`; enhanced-measurement Scrolls off (the rest on); 10 custom dimensions created. Search Console link already present.
- Search Console: `https://gojoetown.com/sitemap.xml` resubmitted (Submitted Dec 11, 2026). URL Inspection: `press.html` moved from unknown to *Discovered – currently not indexed*; indexing requested for `press.html` and `/`.
- `www.gojoetown.com` attached to the Vercel project `joe-town-site` with a 308 redirect to `gojoetown.com` (approved by Enzo, December 11, 2026). Checked: `https://www.gojoetown.com/` and `/press.html` → 308 to the same path on `https://gojoetown.com`; `http://www` → 308 to `https://www` → 308 to the apex, 200.

### Note on page_view timing

From about 07:20 Pacific on December 11 the first `page_view` reached Google about 5 s after load (`tfd` ≈ 5,000 ms) with either `defer` or `async`; the two samples taken before then were sent at once (65 and 185 ms). This is GA4 batching, not data loss: with `fetch` and `sendBeacon` wrapped in the page, a visitor who left after 0.4 s still sent `page_view` on `pagehide`. Nothing to change.
