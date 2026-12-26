# Performance baseline

The real measurement (the deployed site, over the network) waits until the end of the project, when the site is
deployed. Until then this local measurement is the reference: compare new numbers with it, not with the real world.

**Method:** the production build (`npm run build`, `VITE_API_URL` pointing at the local API) served by
`vite preview`; Lighthouse 12 in the Playwright container, performance category, simulated throttling, three runs per
page and form factor, median. The public pages did not call the API yet when this was taken (stage 4c starts that).

## Baseline, 2026-12-23 (before stage 4)

| Page | Device | Score | FCP (ms) | LCP (ms) | CLS | TBT (ms) | Transfer |
|---|---|---|---|---|---|---|---|
| `/ar` | mobile | 49 | 1914 | 7691 | 0.000 | 885 | 1228 kB |
| `/ar` | desktop | 92 | 397 | 1480 | 0.000 | 66 | 2003 kB |
| `/ar/gift-boxes` | mobile | 82 | 1878 | 4442 | 0.000 | 41 | 759 kB |
| `/ar/gift-boxes` | desktop | 96 | 394 | 1275 | 0.001 | 0 | 1116 kB |
| `/ar/build-your-box` | mobile | 77 | 1876 | 5146 | 0.000 | 142 | 731 kB |
| `/ar/build-your-box` | desktop | 97 | 467 | 1030 | 0.000 | 29 | 731 kB |

## Stage 4c, 2026-12-26 (public pages read `GET /site`)

**Method:** `develop` (before) and the 4c build (after) measured in turns on the same machine, five runs per page and
form factor, median, same Lighthouse setup as above. The machine is noisy: the same build varies by more than 1 s in
LCP on the home page, so compare only runs taken in turns.

| Page | Device | Score before → after | LCP before → after (ms) | TBT before → after (ms) |
|---|---|---|---|---|
| `/ar` | mobile | 45 → 43 | 8061 → 7861 | 1179 → 1562 |
| `/ar` | desktop | 81 → 82 | 1910 → 1731 | 208 → 170 |
| `/ar/gift-boxes` | mobile | 75 → 78 | 5245 → 4800 | 190 → 96 |
| `/ar/gift-boxes` | desktop | 95 → 95 | 1417 → 1281 | 0 → 40 |
| `/ar/build-your-box` | mobile | 75 → 66 | 5193 → 5253 | 217 → 475 |
| `/ar/build-your-box` | desktop | 98 → 97 | 957 → 1009 | 7 → 22 |

Blocking time is mostly noise here. A second test (seven runs each: before, after, after with `/site` blocked) gave
123 ms after against 294 ms before on the builder on a phone, and 1074 against 1031 ms on the home page.

**The request waits.** Sent right after `load`, it started before the largest picture was drawn on the lazy builder
page: LCP on desktop was 1229 ms against 994 ms before (968 ms with the request blocked). It now waits 2 s after
`load`: 981 ms against 994 ms. A first-time visitor therefore sees admin changes about 2 s after the page; a returning
one sees the remembered content at once.

**This wait is a temporary trade-off.** Stage 7 replaces it with a snapshot of the content taken at build time, so the
first paint already has the current content (Issue #125).

**Known, older than 4c:** the gift boxes page on desktop sometimes shifts the footer while a web font loads
(CLS 0.073, seen on `develop` too).
