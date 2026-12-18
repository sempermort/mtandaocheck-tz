# MtandaoCheck TZ — Version 1

A public static web app for checking Tanzania mobile numbers against original prefix allocations published by TCRA. Built with HTML, CSS, vanilla JavaScript ES modules and JSON. Chart.js powers the dashboard; SheetJS supports Excel import/export.

## Included
- Single number lookup.
- Bulk lookup by paste, CSV, TXT, XLSX or XLS.
- Local and international input formats: `0XXXXXXXXX`, `255XXXXXXXXX`, `+255XXXXXXXXX`.
- Dashboard with counts and Chart.js network distribution from the latest bulk run.
- TCRA allocation reference and source link visible in the app.
- CSV and Excel exports.
- No accounts, backend, database or upload of user phone lists. Processing is client-side.
- Automated unit tests for normalization and all 18 configured prefixes.

## Accuracy and scope
This app returns **original TCRA prefix allocation**, not the current serving operator. Mobile number portability means a subscriber may retain a number after changing operators. No public/live MNP endpoint has been integrated. Do not describe this app as a live ported-number checker.

Prefix reference: TCRA, *National Numbering and Signalling Point Codes Plan*, document TCRA/DICT/CRTM/PLA-NMSP/002, version 1.16, dated 1 July 2026. Table 6, pages 13–14. Source PDF: https://tcra.go.tz/tovuti/2026/mamlaka-website/communication-sector-plans/National_Numbering_and_Signaling_Point_Code_Plans_2026_486d1c745d.pdf

Operational mobile destination codes in the plan:
- Viettel Tanzania PLC / Halotel: 061, 062, 063
- Honora Tanzania PLC / Yas: 065, 067, 070, 071, 077
- Airtel Tanzania PLC: 066, 068, 069, 078
- Vodacom Tanzania PLC: 072, 074, 075, 076, 079
- Tanzania Telecommunications Corporation / TTCL: 073

The plan lists 064 for Telxer Enterprise Limited as **Not Operational**; it is intentionally not assigned to an operator in this app.

## Run locally
Use any static web server; do not open `index.html` as `file://` because browser ES modules and `fetch()` need HTTP.

Examples:
- VS Code Live Server
- `npx serve .`
- `npx http-server .`

Open the local URL shown by the server. Node.js is used only for the optional test runner; it is not required to host or run the website in a browser.

## Tests
Requires Node.js 20+ for JSON import attributes:

```bash
npm test
```

## Deploy to Netlify
1. Push this folder to a Git repository and import it into Netlify, or drag the folder into Netlify Drop.
2. Build command: leave empty.
3. Publish directory: `.` (project root).
4. Deploy.

The Chart.js and SheetJS browser libraries are loaded from jsDelivr CDN, so those features need internet access. The core prefix lookup works without a backend, but CDN-dependent chart/Excel features may be unavailable if the CDN is blocked.

## Project structure
```text
mtandaocheck-tz/
├── index.html
├── netlify.toml
├── package.json
├── README.md
├── data/prefixes.json
├── src/
│   ├── app.js
│   ├── config.js
│   ├── identifier.js
│   └── styles.css
└── tests/identifier.test.js
```
