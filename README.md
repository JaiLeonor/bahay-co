# Bahay & Co. (concept real estate site)

A concept website for a made-up family real estate agency selling and renting homes in Imus, Bacoor and Dasmariñas, Cavite. Bahay & Co. is not a real agency; every listing, agent and address is sample content. Designed and built by Jairus Leonor (whimsicalcoda) as a portfolio piece.

## What it does

- Listing search that filters as you choose: buy or rent, town, number of bedrooms, with a count and an empty state.
- A details window for each listing (native `<dialog>`, keyboard friendly) with an "ask about this home" shortcut.
- A "sell with us" form for owners, and the agents.

Forms show a confirmation only; nothing is sent, because there is no agency.

## How it's built

React components, built into a static site with [Astro](https://astro.build). The page arrives as finished HTML, so every listing shows up for search engines and link previews. The search, listings, details window and sell form run React in the browser so they respond to taps; the rest of the page sends no JavaScript.

- `src/pages/index.astro`: the page, assembled from the components
- `src/components/`: one React component per part of the page (`HomeFinder.jsx` holds the shared search state)
- `src/data/homes.js`: the sample listings

## Run it

Needs Node.js 22.23 or newer.

```bash
npm install
npm run dev       # http://localhost:4321, reloads as you edit
npm run build     # writes the finished site to dist/
npm run preview   # serves dist/ the way visitors get it
```

Photo credits are in the page footer and in `public/img/credits.json`. The photos are in `src/assets/img`; the build makes 640, 960 and 1280 px WebP copies of each, plus one at its own width (at most 1920 px).
