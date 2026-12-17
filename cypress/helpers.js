// Shared helpers for the end-to-end specs.

// The page is live once Astro has started the island (it removes the `ssr` attribute) and React
// has finished hydrating it. Astro drops `ssr` before React 19's hydration completes, so also wait
// for the send button, which an effect turns on, and effects run only after hydration.
export function hydrated(timeout = 4000) {
  cy.get('astro-island').should('exist')
  cy.get('astro-island[ssr]', { timeout }).should('not.exist')
  cy.get('#sell-form button[type=submit]', { timeout }).should('be.enabled')
}

// Hold back the island scripts so the server-rendered page can be used before React starts,
// as on a slow phone connection.
export function delayScripts(ms = 3000) {
  cy.intercept({ method: 'GET', url: '/_astro/*.js' }, (req) => {
    req.on('response', (res) => {
      res.setDelay(ms)
    })
  })
}

// Trusted input through the Chrome DevTools Protocol, for what synthetic events can't do:
// Esc closing a native dialog, clicking outside it, other mouse buttons and touch taps.
// Coordinates are in the page under test; they're mapped to the runner window, which may
// show the page scaled down.
const cdp = (command, params = {}) => Cypress.automation('remote:debugger:protocol', { command, params })

function toRunner(win, x, y) {
  const frame = win.frameElement || [...window.top.document.querySelectorAll('iframe')].find((f) => f.contentWindow === win)
  const r = frame.getBoundingClientRect()
  const scale = r.width / win.innerWidth
  return { x: r.left + x * scale, y: r.top + y * scale }
}

export function realKey(key, code, keyCode) {
  cy.window().then((win) => {
    win.focus()
    const base = { key, code, windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode }
    return cdp('Input.dispatchKeyEvent', { type: 'keyDown', ...base }).then(() =>
      cdp('Input.dispatchKeyEvent', { type: 'keyUp', ...base }),
    )
  })
}

export function realClick(x, y, button = 'left') {
  cy.window().then((win) => {
    const p = toRunner(win, x, y)
    const buttons = { left: 1, right: 2, middle: 4 }[button]
    return cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: p.x, y: p.y })
      .then(() => cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: p.x, y: p.y, button, buttons, clickCount: 1 }))
      .then(() => cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: p.x, y: p.y, button, buttons: 0, clickCount: 1 }))
  })
}

// Moves the real pointer to a point, so :hover applies the way it does for a visitor.
export function realHover(x, y) {
  cy.window().then((win) => {
    const p = toRunner(win, x, y)
    return cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: p.x, y: p.y })
  })
}

export function realTap(x, y) {
  cy.window().then((win) => {
    const p = toRunner(win, x, y)
    return cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
      .then(() => cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: p.x, y: p.y }] }))
      .then(() => cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }))
      .then(() => cdp('Emulation.setTouchEmulationEnabled', { enabled: false }))
  })
}

// Emulated media (forced colours, print). Reset with emulateMedia({ media: '', features: [] }).
export function emulateMedia(params) {
  cy.then(() => cdp('Emulation.setEmulatedMedia', params))
}

// WCAG contrast between two computed colours ("rgb(r, g, b)").
const rgb = (s) => s.match(/[\d.]+/g).slice(0, 3).map(Number)
const lum = (c) => {
  const [r, g, b] = c.map((v) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export function contrast(a, b) {
  const [hi, lo] = [lum(rgb(a)), lum(rgb(b))].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

// Opens a listing without giving its card focus, the way a click or tap does in Safari.
export function openCardWithoutFocus(index) {
  cy.document().then((doc) => doc.activeElement?.blur())
  cy.get('#grid .card button').eq(index).then(($b) => $b[0].click())
  cy.get('#home-dialog').should('have.attr', 'open')
}

// Makes the page take the click-outside fallback that browsers without `closedby` run
// (mainly Safari): call from onBeforeLoad, then dropClosedbyAttr() once the page is live.
export function removeClosedbySupport(win) {
  delete win.HTMLDialogElement.prototype.closedBy
}
export function dropClosedbyAttr() {
  cy.get('#home-dialog').then(($d) => $d[0].removeAttribute('closedby'))
}
