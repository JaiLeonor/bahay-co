# Bahay & Co. (concept real estate site)

A concept website for a made-up family real estate agency selling and renting homes in Imus, Bacoor and Dasmariñas, Cavite. Bahay & Co. is not a real agency; every listing, agent and address is sample content. Designed and built by Jairus Leonor (whimsicalcoda) as a portfolio piece.

## What it does

- Listing search that filters as you choose: buy or rent, town, number of bedrooms, with a count and an empty state.
- A details window for each listing (native `<dialog>`, keyboard friendly) with an "ask about this home" shortcut.
- A "sell with us" form for owners, and the agents.

Forms show a confirmation only; nothing is sent, because there is no agency.

## Run it

Plain HTML, CSS and JavaScript, no build step. Open `index.html`, or serve the folder:

```bash
python -m http.server 8000
```

Photo credits are in the page footer and in `img/credits.json`.
