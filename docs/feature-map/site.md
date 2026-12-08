# Bahay & Co. site (one page)

## How to reach it

- Run: `npm install`, then `npm run dev` (http://localhost:4321), or
  `npm run build && npm run preview` (http://localhost:4321, the built site).
- No login. One page; sections `#top` (heading and search), `#homes`, `#sell`, `#agents`.

## How to drive it

- Filters (`#search`): deal radios `input[name=deal]` (all/buy/rent), `select[name=town]`,
  `select[name=beds]`. Results update on change; the count is `#homes-h`. With no
  matches (e.g. Rent + Bacoor) `#empty` shows with "Clear filters".
- Buy and Rent in the top bar (`.nav a[data-deal]`) set the deal filter and scroll
  to the listings.
- Each card is a button that opens `#home-dialog` (native modal). It closes with
  Close, Esc, or a click outside; focus goes back to the card. "Ask about this home"
  closes it, fills the sell form's textarea and focuses the name field.
- Sell form (`#sell-form`): name and mobile number are required (`#sell-error`);
  success shows `#sell-done`.

## Known traps

- The sell form also has `select[name=town]`: scope filter selectors to `#search`.
- The details window sits at the top-left corner, not the centre (the CSS reset
  `* { margin: 0 }` removes the browser's centring). For a "click outside", click a
  far corner, not (5, 5).
- Click-outside uses `closedby="any"`; Safari doesn't support it, so `HomeDialog.jsx`
  adds a pointer fallback there.
