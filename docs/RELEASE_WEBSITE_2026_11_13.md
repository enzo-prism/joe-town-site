# Joe Town website release refresh — 2026-11-13

## Sources
- ASC: app 6790244910, version 1.9 iOS build 43 and macOS build 44, READY_FOR_DISTRIBUTION after release. Exact release notes read for both platforms.
- Public Apple lookup: https://itunes.apple.com/lookup?id=6790244910&country=us confirms iPhone/iPad/Mac support, US price $9.99, mobile minimum OS 17.0. Cached version still 1.8 at verification time, so propagation is not claimed complete.
- Existing release metadata verifies macOS 14 minimum.

## Scope
Replaced obsolete coming-soon/review-pending text in title, description, social metadata, structured data, hero, mobile section, purchase CTAs and FAQs. Added a release-note-based 1.9 section and manual file-transfer FAQ. Removed unsupported fixed building-count claims from purchase answer. Replaced the coming-soon social card with existing platform-neutral artwork. Historical screenshots remain explicitly dated and their asset provenance is unchanged. Existing privacy, analytics, purchase terms and interaction code are unchanged.

## Verification
Source validator, JavaScript syntax, JSON-LD parse and diff whitespace checks run before publication. Browser runtime returned no available browsers on the selected Mac, so responsive visual and interactive QA was not performed in this run. No screenshot was recaptured or relabeled as version 1.9. Existing layout classes were reused with two scoped CSS rules for readable release-card headings and full mobile heading width. JavaScript is unchanged.

Production receipts are reported separately after deployment.
