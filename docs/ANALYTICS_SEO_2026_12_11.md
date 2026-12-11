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
| GA4 scroll | `scroll` (90%) was sent on every page load with no scrolling. `gtag.js` came from cache at about 40 ms, before `style.css` (86 ms) and before parsing finished (128 ms), and measured a one-screen document. Every visit looked like a full read. | GA4's enhanced-measurement Scrolls switched off; `js/main.js` sends the same `scroll` event (`percent_scrolled: 90`) only after a real scroll. `gtag.js` stays `async`. A first attempt with `defer` (ddde62c) stopped the false scroll but made GA4 hold the first `page_view` about 5 s (`tfd` 5128 and 5333 ms, against 65–185 ms with `async`), and a bounce at 0.6 s sent nothing, so it was reverted. The validator requires `async` and the scroll call. |
| GA4 key events | Only GA's default placeholders; `app_store_click` (the site's one conversion) was not a key event. | Marked `app_store_click` as a key event. |
| GA4 parameters | No custom dimensions, so `placement`, `unit`, `era` and the rest could not be reported. | Registered 10 event-scoped dimensions (README lists them). |
| GA4 retention | Event data retention was 2 months. | Set to 14 months. |
| GA4 stream URL | `https://www.gojoetown.com`, not the canonical host. | Set to `https://gojoetown.com`. |
| GA4 ↔ GSC | Already linked (September 5, 2026). | Kept. |
| GSC | Domain property, DNS-verified (two TXT tokens on Vercel DNS; GSC reports one unused). Sitemap submitted September 5, last read December 4, 2 pages discovered. Home indexed; `press.html` unknown to Google; trailer video not indexed. | Sitemap `lastmod` bumped, sitemap resubmitted and indexing requested after deploy (see receipts). |
| Redirects | `www` → apex is a temporary 307 (www is not attached to the Vercel project); `http://www` takes two hops. | Attach `www.gojoetown.com` to the project with a 308 to `gojoetown.com` (see receipts). |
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

Filled in after the deploy below.
