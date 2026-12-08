# Bahay & Co. site (one page)

## How to reach it

- Run: `npm install`, then `npm run dev` (http://localhost:4321), or
  `npm run build && npm run preview` (http://localhost:4321, the built site).
- No login. One page; sections: heading and search at the top (no id: the logo's
  `#top` scrolls to the very top), `#homes`, `#sell`, `#agents`.
- Any unknown address (e.g. `/no-such-page`) gets `dist/404.html` with a real 404
  status: "Page not found", a link home, and the shared header and footer, whose
  links lead to `/?deal=buy#homes`, `/#sell` and so on.
- `/?deal=buy` or `/?deal=rent` opens the home page with that filter chosen (any
  other value is ignored).

## How to drive it

- Filters (`#search`): deal radios `input[name=deal]` (all/buy/rent), `select[name=town]`,
  `select[name=beds]`. Results update on change; the count is `#homes-h`. With no
  matches (e.g. Rent + Bacoor) `#empty` shows with "Clear filters". Choices made
  before the scripts load are picked up once they do.
- Buy and Rent in the top bar (`.nav a[data-deal]`) link to `?deal=buy#homes` and
  `?deal=rent#homes`. On the home page a plain click sets the deal filter, changes the
  address to `?deal=…#homes` (one new history entry, no reload, so Back returns to where
  the visitor was) and jumps to the listings. Ctrl-, Shift-, Cmd-, Alt- or middle-click leaves this tab alone; the new tab
  opens with the filter chosen. The search form's All / Buy / Rent toggle (and Clear
  filters) also updates `?deal=` in the address, keeping `#homes` and any other part,
  with `replaceState` (no new history entry); All removes it. Town and bedrooms, and
  loading the page, leave the address alone.
- Listing photos are in `src/assets/img`; `src/lib/photos.js` makes 640 / 960 / 1280 / own-width
  (max 1920) WebP copies at build time and `index.astro` passes them to HomeFinder.
  Only the first card's photo has `fetchpriority="high"`. `public/img/credits.json` is
  the photo credits record (nothing reads it; the footer lists the credits).
- Each card shows the title first (`.card-title`, up to two lines), then `.price-line`
  (`.price` in the accent colour and `.deal-tag` "For sale"/"For rent"), then `.facts`.
  Its photo has `alt=""`, so the title is read once.
- Each card is a button that opens `#home-dialog` (native modal, centred). It closes
  with Close, Esc, or a click outside; focus goes back to the card, also in Safari.
  "Ask about this home" closes it, adds "I'd like to ask about: <title>" to the sell
  form's note (after a send, the form comes back with just the question), sets the
  form's Town to the listing's town and "I want to" to "Buy this home" or "Rent this
  home", and focuses the name field.
- Sell form (`#sell-form`): name and mobile number are required, and the number must
  look like one (10 to 13 digits, an optional +; spaces, brackets, dots and dashes
  allowed). One shared error line, `#sell-error` (role="alert"); the field in error
  gets `aria-invalid="true"`, a red outline and `aria-describedby="sell-error"`.
  Editing name or number clears the error. "Send details" is inactive until the page's
  scripts have loaded; meanwhile it is dimmed with a turning ring (one slow turn in 6 s
  under reduced motion; in high contrast it keeps its gap, in GrayText). With JavaScript
  off, a `<noscript>` style in the head hides the ring and a note before the button says
  "Sending your property details needs JavaScript turned on." Success shows `#sell-done`; its "Send another" (`#sell-again`)
  brings back an empty form (Town Imus, "I want to" Sell).
- "I want to" has Sell, Rent it out, Buy this home, Rent this home. With a buyer option
  chosen the heading `#sell-h` reads "Ask about a home" and the line under it "Leave your
  details and an agent will call within two working days to arrange a viewing.";
  otherwise "Sell or rent out your home" with the owner line.
- Text sizes are in rem, so they follow the browser's font size setting. Icons:
  `public/favicon.ico` (48 px), `favicon.svg`, `apple-touch-icon.png` (180 px, opaque),
  rendered from the old inline SVG mark; edit the SVG and re-render both PNGs together.

## Tests

- Cypress end-to-end specs in `cypress/e2e/`, against the built site on port 4323:
  `npm run build`, then `npm run preview -- --port 4323 --host 127.0.0.1`, then
  `npm test` (one spec: `npx cypress run --spec cypress/e2e/dialog.cy.js`). From a
  Claude shell in VS Code, unset `ELECTRON_RUN_AS_NODE` and `CHROME_CRASHPAD_PIPE_NAME`
  first.
- `cypress/helpers.js` has trusted input through the DevTools protocol (`realKey`,
  `realClick`, `realTap`), emulated media (forced colours, print) and a contrast
  calculator.
- Phone check: Cypress `cy.viewport(390, 844)` works. Headless Chrome screenshots
  narrower than about 500 px need a Playwright viewport (or the portfolio's
  `frame.html` trick).

## Known traps

- The sell form also has `select[name=town]`: scope filter selectors to `#search`.
- Click-outside uses `closedby="any"`; Safari doesn't support it, so `HomeDialog.jsx`
  adds a fallback that closes on the click. To test the fallback in Chrome, delete
  `HTMLDialogElement.prototype.closedBy` before the page loads and remove the
  `closedby` attribute (`removeClosedbySupport` and `dropClosedbyAttr` in the helpers).
  It's still worth one check in real Safari.
- Cypress's Electron draws a classic scrollbar, so the page is about 15 px narrower than
  the viewport: centre and layout maths must use `document.documentElement.clientWidth`.
- The Buy / Rent options fade between colours over 0.2 s: read their computed colours
  with a retrying assertion, not a single read.
- On Windows, a middle click starts autoscroll and swallows the next click.
- The fonts are self-hosted by Astro's Fonts API. Astro's automatic fallback sizing is
  off (it measured the latin-ext file and came out 147%); the hand-sized
  `'Manrope fallback'` is at the top of `global.css`. If the font or its weights change,
  recompute those numbers from the latin file.
- The browser text size can be tested with CDP `Page.setFontSizes` (`gaps.cy.js`, S14).
  It outlives the test, so set it back to 16 afterwards.
- The card photo `sizes` values in `HomeCard.jsx` follow the grid's column breakpoints
  (about 733 px and 1103 px with a 15 px scrollbar). Change them with the grid.
- Cypress yields a DOM element resolved from `cy.then` wrapped in jQuery: use `$el[0]`.
- Don't go Back in Cypress after a header Buy/Rent click (`cy.go('back')` hangs;
  `history.back()` crashes the renderer on the next visit). Check where Back would go
  with `navigation.entries()`; `history.length` stops at 50 in Chromium.
- Cypress can't turn JavaScript off. `gaps.cy.js` (N1) reads the served page with
  `DOMParser` (which runs no scripts) and, with the scripts blocked, swaps the head's
  `<noscript>` for its contents to check the styles work. For the real thing use
  Playwright `newContext({ javaScriptEnabled: false })`.
