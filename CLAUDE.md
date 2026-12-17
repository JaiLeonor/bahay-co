# Bahay & Co.: notes for Claude

A concept site for a made-up real estate agency (sample content, always labelled "concept"). Astro 7 +
React 19, JavaScript, static output. The README covers what the site does and how to run it.

## Run and test

- `npm run build`, then `npx astro preview --port 4323 --host 127.0.0.1` (the port is fixed in
  `cypress.config.js`), then `npx cypress run`.
- From a Claude shell in VS Code, unset `ELECTRON_RUN_AS_NODE` and `CHROME_CRASHPAD_PIPE_NAME` before
  running Cypress.
- `astro preview` keeps the file list it saw at start: restart it after every build.
- In Cypress, never go Back over an entry the page added with `pushState`: it crashes the next visit.
  Check where Back would go with `navigation.entries()` instead (see the Gap 3 test in `gaps.cy.js`).

- Writing Cypress tests (lessons from the 2026-12-07 sweep):
  - On an Astro page, fake only what the test needs: `cy.clock(t0, ['Date', 'setInterval',
    'clearInterval'])`, or `['Date']` for a frozen date. A bare `cy.clock(t0)` fakes `setTimeout`
    too, and the islands never hydrate.
  - `cy.clock` goes back to its start time on every page load. Alias it, and after `cy.reload()`
    call `cy.get('@clock').invoke('setSystemTime', t0 + elapsed)`. One big `cy.tick` also runs
    every timer the page starts along the way.
  - `astro-island[ssr]` going away doesn't mean the island's effects have run. `hydrated()` must
    wait for a marker an effect sets, and before moving the clock or firing an event, assert the
    clock-driven render of every island the test checks afterwards.
  - Cypress scrolls the target to the top edge: in on-screen checks act with
    `{ scrollBehavior: 'center' }`. `html { scroll-behavior: smooth }` animates `scrollIntoView`,
    so use `{ behavior: 'instant' }` before measuring.
  - Cypress's Electron on Windows draws a ~15 px scrollbar: use
    `document.documentElement.clientWidth` for the layout width, not `innerWidth`.
  - For `clamp()` and `min()` sizes, work out every term at the real root size and width (rem
    terms grow with text size), then measure in the browser before claiming a size.
  - Make sure a red-first run fails for the bug's reason, not at a position or timing check.

## Decisions (don't re-ask)

- The search, listings, details window and sell form share state, so they live in one component,
  `HomeFinder.jsx`.
- The Buy and Rent links in the top bar go to `/?deal=buy#homes` and `/?deal=rent#homes`, so one
  opened in a new tab, shared or clicked on the 404 page shows the right homes. On the home page a
  plain click sets the filter and the address without reloading, as one history entry, so Back
  returns to where the visitor was. A Buy or Rent the visitor picked before the scripts loaded beats
  the address.
- The search form's All / Buy / Rent (and Clear filters) keeps `?deal=` in step, with `replaceState`:
  a filter change adds no Back step, and `#homes` and other parameters stay. All removes it. Only a
  visitor's change writes to the address, never loading the page; town and bedrooms don't.
- "Ask about this home" turns the sell form into an enquiry about that listing: "Buy this home" or
  "Rent this home", its town, and the question added to the note. Before a send it is added to the
  note being written; after a send it starts a new note. "Send another" brings back the owner form.
- Forms have one shared error line, not a message under each field (decided 2026-12-07). The field in
  error is marked invalid and linked to that line.
- React's ~72 KB (gzipped) in the browser is accepted; the rest of the page sends no JavaScript.
- Fonts come from Astro's Fonts API, served by the site. The size-matched fallback face is written by
  hand in `global.css` (`optimizedFallbacks: false`), because Astro measured the latin-ext file
  (no a-z) and made it too wide.
- Listing photos live in `src/assets/img`; their credits are in `public/img/credits.json` and the
  footer. The build makes 640, 960 and 1280 px WebP copies plus one at the photo's own width (at most
  1920 px), and the `img`'s own `src` is that largest copy. 960 is for phones with sharp screens,
  which would otherwise jump from 640 to 1280. Each `img` says how wide it shows
  (`sizes`); only the first listing photo is fetched early.
- Text sizes are in rem, so they follow the browser's default font size. Spacing and media queries
  stay in px. Never set a root font-size.
- Listing cards: the title comes first and is the strongest line (up to two lines, then "…"); under it
  the price in the accent colour with "For sale" or "For rent" beside it; the facts are quieter
  (picked from the options, 2026-12-08).
- The header's "List a property" button is hidden up to 700 px, where it would wrap onto a row of
  its own.
- Send details is disabled until the form's script runs. Meanwhile it is dimmed with a turning ring,
  so it reads as "loading", not broken.
  - Under reduced motion the ring turns slowly (one turn in 6 s) rather than stopping: a still ring
    no longer says "loading". This follows the spinner advice to slow an animation down
    significantly rather than stop it.
  - In high contrast (forced colours) the ring keeps its own colours (`forced-color-adjust: none`,
    GrayText with a transparent side). Otherwise every border gets one colour and the ring closes
    into an "O".
  - With JavaScript off the button never turns on. A `<noscript>` style in the head hides the ring
    and sets a not-allowed cursor (its selectors start with `html` to outweigh the site's own
    `.btn:disabled` rules, which load after it), and a note before the button says the form needs
    JavaScript.

## Gaps marked "fine as it is" (2026-12-08)

- **A listing can't be bookmarked or shared on its own.** Each listing opens in the details window,
  which has no address of its own, so a copied link opens the home page. Fine for a concept site. A
  `#home-<id>` address would let a link open the window, but a shared link's preview would still be
  the home page's; a preview per home needs a page per home.
- **At 150% text size, "List a property" wraps onto its own row at 700–980 px, and the Town menu
  pokes into the side margin at 390 px.** Nothing is cut off or unusable.
- **150% text on a 320 px screen pushes the forms 68–80 px past the edge.** An extreme combination.
- **Before the scripts load, `/?deal=rent` shows All for a moment.** The listings switch to rentals
  as soon as the page's script runs.
- **The icon files can't be re-made from the repo.** The script that drew them is gone; to change
  the icon, edit the SVG and render both PNGs again.
- **The site doesn't follow the phone's own text-size setting.** It needs a new viewport tag plus
  breakpoints in text units, and only Chrome and Edge 146 support it so far. The site does follow
  the browser's font size setting.
- **Listing descriptions are only in the details window, not in the page Google reads.** Titles,
  prices and facts are.
- **The sell text has a 42ch width that has no visible effect.** It's harmless.
