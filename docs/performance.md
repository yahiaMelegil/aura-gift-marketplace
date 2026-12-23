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
