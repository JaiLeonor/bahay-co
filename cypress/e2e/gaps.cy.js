import { delayScripts, emulateMedia, hydrated, realHover } from '../helpers.js'
import { HOMES } from '../../src/data/homes.js'

const style = (el) => el.ownerDocument.defaultView.getComputedStyle(el)
const fontPx = (el) => parseFloat(style(el).fontSize)
const cdp = (command, params = {}) => Cypress.automation('remote:debugger:protocol', { command, params })
// Cached files skip cy.intercept, so tests that block the scripts turn the cache off first.
const cacheOff = (off) =>
  cy.then(() =>
    cdp('Network.enable')
      .then(() => cdp('Network.clearBrowserCache'))
      .then(() => cdp('Network.setCacheDisabled', { cacheDisabled: off })),
  )
const ring = (el) => el.ownerDocument.defaultView.getComputedStyle(el, '::before')
// The browser's own "font size" setting (Settings > Appearance), which rem sizes follow.
const setDefaultFontSize = (px) => cy.then(() => cdp('Page.setFontSizes', { fontSizes: { standard: px } }))

describe("S14: text follows the browser's text size setting", () => {
  // Each one's size at the normal 16 px setting, copied from global.css.
  const targets = [
    ['body text', 'body', 16],
    ['sell form label', '#sell-form .field > span', 13],
    ['sell form field', '#sell-form input[name=name]', 16],
    ['Send details button', '#sell-form button[type=submit]', 15],
    ['search Buy / Rent option', '#search .deal span', 16],
    ['search label', '#search .field > span', 13],
    ['search dropdown', '#search select[name=town]', 16],
  ]

  afterEach(() => setDefaultFontSize(16))

  it('S14: with the browser set to 24 px, body text, the sell form and the search form are 1.5 times bigger', () => {
    cy.visit('/')
    hydrated()
    cy.document().then((doc) => {
      for (const [name, sel, px] of targets) expect(fontPx(doc.querySelector(sel)), `${name} at 16 px`).to.equal(px)
    })
    setDefaultFontSize(24)
    cy.document().should((doc) => {
      for (const [name, sel, px] of targets) expect(fontPx(doc.querySelector(sel)), `${name} at 24 px`).to.be.closeTo(px * 1.5, 0.01)
    })
  })

  for (const w of [390, 768, 1440]) {
    it(`S14: with the browser set to 24 px, nothing runs off the right edge at ${w} px`, () => {
      cy.viewport(w, 900)
      cy.visit('/')
      hydrated()
      setDefaultFontSize(24)
      cy.get('body').should(($b) => expect(fontPx($b[0])).to.equal(24))
      cy.document().then((doc) => {
        // clientWidth, not the viewport: Cypress's browser draws a 15 px scrollbar.
        const limit = doc.documentElement.clientWidth
        expect(doc.documentElement.scrollWidth, 'page width').to.be.at.most(limit)
        const skip = (el) => el.closest('.skip, .sr-only, dialog:not([open])')
        const over = []
        for (const el of doc.body.querySelectorAll('*')) {
          const r = el.getBoundingClientRect()
          if (!skip(el) && r.width && r.right > limit + 0.5) over.push(`<${el.tagName.toLowerCase()} class="${el.className}"> ends at ${Math.round(r.right)}`)
        }
        // Text that spills out of its box (body clips sideways overflow, so it would just be cut off).
        const walker = doc.createTreeWalker(doc.body, 4 /* text nodes */)
        const range = doc.createRange()
        while (walker.nextNode()) {
          const t = walker.currentNode
          if (!t.textContent.trim() || skip(t.parentElement)) continue
          range.selectNodeContents(t)
          const r = range.getBoundingClientRect()
          if (r.width && r.right > limit + 0.5) over.push(`"${t.textContent.trim().slice(0, 40)}" ends at ${Math.round(r.right)}`)
        }
        expect(over, `things past the right edge (${limit} px)`).to.deep.equal([])
      })
    })
  }
})

describe('S03: listing photos come in phone-sized copies', () => {
  // Names a photo in failure messages by its file name.
  const label = (img) => img.getAttribute('src').split('/').pop().split('.')[0]
  const candidates = (img) =>
    img.getAttribute('srcset').split(',').map((c) => {
      const [url, w] = c.trim().split(/\s+/)
      return { url, w: parseInt(w, 10) }
    })

  // The width the browser picks an image for: the first `sizes` entry whose media condition
  // matches (the last entry has none), in px or vw.
  function sizesPx(sizes, win) {
    for (const entry of sizes.split(',').map((s) => s.trim())) {
      const m = entry.match(/^(\(.+\))\s+(\S+)$/)
      const [cond, length] = m ? [m[1], m[2]] : [null, entry]
      if (cond && !win.matchMedia(cond).matches) continue
      const [, n, unit] = length.match(/^([\d.]+)(px|vw)$/)
      return unit === 'vw' ? (Number(n) * win.innerWidth) / 100 : Number(n)
    }
    throw new Error(`no sizes entry applies: ${sizes}`)
  }

  it('S03 + N5: each card photo offers 640, 960 and 1280 px WebP copies (those its original is wide enough for) and one at its own width', () => {
    cy.visit('/')
    cy.get('#grid .ph img').should('have.length.at.least', 1).each(($img) => {
      const img = $img[0]
      expect(img.getAttribute('srcset'), `srcset of ${label(img)}`).to.be.a('string')
      const widths = candidates(img).map((c) => c.w)
      const own = Number(img.getAttribute('width'))
      for (const w of [640, 960, 1280]) if (own >= w) expect(widths, `${label(img)} offers ${w}w`).to.include(w)
      expect(widths, `${label(img)} at its own width (at most 1920)`).to.include(Math.min(own, 1920))
      for (const c of candidates(img)) expect(c.url, label(img)).to.match(/\.webp$/)
    })
  })

  it('S03: every photo copy is served, as WebP', () => {
    cy.visit('/')
    cy.get('#grid .ph img').then(($imgs) => {
      const urls = new Set()
      for (const img of $imgs) {
        expect(img.getAttribute('srcset'), `srcset of ${label(img)}`).to.be.a('string')
        for (const c of candidates(img)) urls.add(c.url)
      }
      for (const url of urls) {
        cy.request(url).then((res) => {
          expect(res.status, url).to.equal(200)
          expect(res.headers['content-type'], url).to.equal('image/webp')
        })
      }
    })
  })

  it('S03: on a 390 px phone each card loads a WebP copy no wider than 1280 px', () => {
    cy.viewport(390, 844)
    cy.visit('/')
    hydrated()
    cy.get('#grid .ph img').each(($img) => {
      cy.wrap($img).scrollIntoView()
      cy.wrap($img).should(($i) => {
        const img = $i[0]
        expect(img.getAttribute('srcset'), `srcset of ${label(img)}`).to.be.a('string')
        expect(img.complete && img.naturalWidth > 0, `${label(img)} loaded`).to.equal(true)
        const chosen = candidates(img).find((c) => new URL(c.url, img.baseURI).href === img.currentSrc)
        expect(chosen, `${img.currentSrc} is one of the copies`).to.not.equal(undefined)
        expect(chosen.w, label(img)).to.be.at.most(1280)
      })
    })
  })

  for (const w of [390, 768, 1440]) {
    it(`S03: the card photo's sizes value matches its shown width at ${w} px`, () => {
      cy.viewport(w, 900)
      cy.visit('/')
      hydrated()
      cy.get('#grid .ph img').first().should(($i) => {
        const img = $i[0]
        expect(img.getAttribute('sizes'), 'sizes').to.be.a('string')
        const said = sizesPx(img.getAttribute('sizes'), img.ownerDocument.defaultView)
        const shown = img.getBoundingClientRect().width
        expect(said, `sizes says ${said}, shown ${shown}`).to.be.within(shown - 1, shown * 1.25)
      })
    })
  }

  it('S03: only the first listing photo is fetched ahead of the rest, and it is not lazy', () => {
    cy.visit('/')
    hydrated()
    cy.get('img[fetchpriority=high]').should('have.length', 1)
    cy.get('#grid .card').first().find('img').should('have.attr', 'fetchpriority', 'high').and('not.have.attr', 'loading')
  })

  it('S03: the details window photo offers sized copies too', () => {
    cy.visit('/')
    hydrated()
    cy.get('#grid .card button').first().click()
    cy.get('#dlg-pic img').should('have.attr', 'srcset').and('include', ' 640w')
    cy.get('#dlg-pic img').should('have.attr', 'sizes')
  })

  it('S03: listings without photos still say "Photos coming soon"', () => {
    cy.visit('/')
    hydrated()
    cy.get('#grid .ph-none').should('have.length.at.least', 1).each(($ph) => expect($ph.text()).to.equal('Photos coming soon'))
    cy.contains('#grid .card button', 'Photos coming soon').click()
    cy.get('#dlg-pic').should('have.text', 'Photos coming soon')
  })
})

describe('S52: real icon files for browsers, crawlers and phones', () => {
  const files = [
    ['/favicon.svg', /^image\/svg\+xml/],
    ['/favicon.ico', /^image\/(x-icon|vnd\.microsoft\.icon)/],
    ['/apple-touch-icon.png', /^image\/png/],
  ]
  for (const [path, type] of files) {
    it(`S52: ${path} is served as an image`, () => {
      cy.request({ url: path, failOnStatusCode: false }).then((res) => {
        expect(res.status, path).to.equal(200)
        expect(res.headers['content-type'], path).to.match(type)
      })
    })
  }

  it('S52: the page names exactly those three icons, in that order, and no inline data: icon', () => {
    cy.visit('/')
    cy.document().then((doc) => {
      const links = [...doc.head.querySelectorAll('link[rel~=icon], link[rel=apple-touch-icon]')].map((l) => ({
        rel: l.getAttribute('rel'),
        href: l.getAttribute('href'),
        sizes: l.getAttribute('sizes'),
        type: l.getAttribute('type'),
      }))
      expect(links).to.deep.equal([
        { rel: 'icon', href: '/favicon.ico', sizes: '48x48', type: null },
        { rel: 'icon', href: '/favicon.svg', sizes: null, type: 'image/svg+xml' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon.png', sizes: null, type: null },
      ])
      expect(doc.head.querySelector('link[href^="data:"]'), 'inline data: icon').to.equal(null)
    })
  })

  it('S52: the home-screen icon is 180 x 180 and its corner is not see-through', () => {
    cy.visit('/')
    cy.window()
      .then((win) => new Cypress.Promise((resolve, reject) => {
        const img = new win.Image()
        img.onload = () => resolve(img)
        img.onerror = () => reject(new Error('apple-touch-icon.png did not load'))
        img.src = '/apple-touch-icon.png'
      }))
      // Cypress yields a DOM element wrapped in jQuery.
      .then(($img) => {
        const img = $img[0]
        expect([img.naturalWidth, img.naturalHeight], 'size').to.deep.equal([180, 180])
        const canvas = img.ownerDocument.createElement('canvas')
        canvas.width = 180
        canvas.height = 180
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0)
        expect(ctx.getImageData(0, 0, 1, 1).data[3], 'top-left alpha').to.equal(255)
      })
  })
})

describe('Gap 3 + S85: the Buy and Rent links carry the choice in the address', () => {
  const homesText = (n) => (n === 1 ? '1 home' : `${n} homes`)

  it('S85: opening /?deal=rent#homes shows Rent chosen and only rentals', () => {
    cy.visit('/?deal=rent#homes')
    hydrated()
    cy.get('#search input[name=deal][value=rent]').should('be.checked')
    cy.get('#grid .deal-tag').should('have.length.at.least', 1).each(($t) => expect($t.text()).to.equal('For rent'))
    cy.get('#grid .card').its('length').then((n) => cy.get('#homes-h').should('have.text', homesText(n)))
  })

  it('S85: an unknown deal in the address is ignored', () => {
    cy.visit('/?deal=lease')
    hydrated()
    cy.get('#search input[name=deal][value=all]').should('be.checked')
    cy.get('#grid .deal-tag').then(($tags) => {
      const tags = new Set([...$tags].map((t) => t.textContent))
      expect([...tags].sort()).to.deep.equal(['For rent', 'For sale'])
    })
  })

  it('Gap 3: Buy on the 404 page lands on the home page with Buy chosen', () => {
    cy.visit('/no-such-page', { failOnStatusCode: false })
    cy.get('.nav a[data-deal=buy]').should('have.attr', 'href', '/?deal=buy#homes').click()
    cy.location('pathname').should('equal', '/')
    cy.location('search').should('equal', '?deal=buy')
    cy.location('hash').should('equal', '#homes')
    hydrated()
    cy.get('#search input[name=deal][value=buy]').should('be.checked')
    cy.get('#grid .deal-tag').should('have.length.at.least', 1).each(($t) => expect($t.text()).to.equal('For sale'))
    cy.get('#grid .card').its('length').then((n) => cy.get('#homes-h').should('have.text', homesText(n)))
  })

  it('Gap 3: a plain Rent click on the home page sets the filter and the address without reloading', () => {
    cy.visit('/')
    hydrated()
    cy.window().then((win) => { win.gapMarker = 'still here' })
    cy.get('.nav a[data-deal=rent]').should('have.attr', 'href', '?deal=rent#homes').click()
    cy.location('search').should('equal', '?deal=rent')
    cy.location('hash').should('equal', '#homes')
    cy.window().its('gapMarker').should('equal', 'still here')
    cy.get('#search input[name=deal][value=rent]').should('be.checked')
    cy.get('#grid .deal-tag').each(($t) => expect($t.text()).to.equal('For rent'))
    // Scrolled to the listings the way a #homes link does it, with #homes as the :target.
    cy.document().should((doc) => expect(doc.querySelector(':target')?.id, ':target').to.equal('homes'))
    cy.get('#homes').should(($h) => expect(Math.abs($h[0].getBoundingClientRect().top), 'listings at the top').to.be.lessThan(2))
  })

  it('Gap 3: the Rent click adds one history entry, as the #homes link did, so Back goes to the page as it was', () => {
    // Checks where Back would go without going there: in Cypress's page frame, going back over the
    // added entry crashes the next visit (real Chrome is fine). The Navigation API lists the entries;
    // history.length can't be used, as Chromium stops counting at 50.
    cy.visit('/')
    hydrated()
    cy.window().then((win) => cy.wrap(win.navigation.currentEntry.index).as('start'))
    cy.get('.nav a[data-deal=rent]').click()
    cy.location('hash').should('equal', '#homes')
    cy.get('@start').then((start) => {
      cy.window().should((win) => {
        const now = win.navigation.currentEntry
        expect(now.index, 'one new entry').to.equal(start + 1)
        const back = win.navigation.entries().find((e) => e.index === now.index - 1)
        const url = new URL(back.url)
        expect(url.pathname + url.search + url.hash, 'Back goes to').to.equal('/')
        expect(back.sameDocument, 'Back stays on this page, as it was').to.equal(true)
      })
    })
  })
})

describe('S03: no extra full-size copies', () => {
  it("S03: each card photo's src is one of its own srcset copies", () => {
    cy.visit('/')
    cy.get('#grid .ph img').should('have.length.at.least', 1).each(($img) => {
      const img = $img[0]
      const urls = img.getAttribute('srcset').split(',').map((c) => c.trim().split(/\s+/)[0])
      expect(urls, img.getAttribute('src')).to.include(img.getAttribute('src'))
    })
  })
})

// Gap 2: while the page's script hasn't run, Send details can't be used yet. It is dimmed and shows
// a turning ring, so it reads as "loading", not as a button that does nothing.
describe('Gap 2: the send button before the form is ready', () => {
  const submit = '#sell-form button[type=submit]'
  // A failed check mustn't leave its emulation or cache setting on for the next test.
  afterEach(() => {
    emulateMedia({ media: '', features: [] })
    cacheOff(false)
  })
  // --acc as the browser computes it, read from the page rather than copied from the CSS.
  const accent = (doc) => {
    const probe = doc.body.appendChild(doc.createElement('i'))
    probe.style.color = 'var(--acc)'
    const c = style(probe).color
    probe.remove()
    return c
  }

  it('Gap 2: before the form is ready, Send details is dimmed with a turning ring', () => {
    cacheOff(true)
    let block = true
    cy.intercept({ method: 'GET', url: '/_astro/*.js' }, (req) => (block ? req.destroy() : req.continue()))
    cy.visit('/')
    cy.get('astro-island[ssr]').should('exist')
    cy.get(submit).should('be.disabled')
    cy.get(submit).then(($b) => $b[0].scrollIntoView({ behavior: 'instant', block: 'center' }))
    cy.get(submit).should(($b) => {
      const s = style($b[0])
      expect(s.opacity, 'opacity').to.eq('0.6')
      expect(s.cursor, 'cursor').to.eq('progress')
      const ring = $b[0].ownerDocument.defaultView.getComputedStyle($b[0], '::before')
      expect(ring.content, 'ring drawn').to.eq('""')
      expect(ring.animationName, 'ring turns').to.eq('btn-spin')
    })

    // Hovering doesn't darken it the way it darkens a working button.
    cy.get(submit).then(($b) => {
      const r = $b[0].getBoundingClientRect()
      realHover(r.left + r.width / 2, r.top + r.height / 2)
    })
    cy.get(submit).should(($b) => {
      expect($b[0].matches(':hover'), 'pointer is over it').to.eq(true)
      // The colour fades over 0.2 s: read it (which starts any fade), wait until no fade is running,
      // then compare, so a fade that hasn't started yet can't pass.
      const bg = style($b[0]).backgroundColor
      expect($b[0].getAnimations().length, 'colour change finished').to.eq(0)
      expect(bg, 'colour on hover').to.eq(accent($b[0].ownerDocument))
    })
    realHover(0, 0)

    // With reduced motion the ring turns slowly, one turn in 6 s, rather than stopping: a still ring
    // no longer reads as "loading".
    cy.get(submit).should(($b) => expect(ring($b[0]).animationDuration, 'ring speed').to.eq('0.8s'))
    emulateMedia({ features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
    cy.window().should((win) => expect(win.matchMedia('(prefers-reduced-motion: reduce)').matches, 'reduced motion on').to.eq(true))
    cy.get(submit).should(($b) => {
      expect(ring($b[0]).animationName, 'ring with reduced motion').to.eq('btn-spin')
      expect(ring($b[0]).animationDuration, 'ring speed with reduced motion').to.eq('6s')
    })
    emulateMedia({ media: '', features: [] })

    // Once the script runs, the button looks and works as before.
    cy.then(() => {
      block = false
    })
    cy.visit('/')
    hydrated()
    cy.get(submit).should(($b) => {
      const s = style($b[0])
      expect(s.opacity, 'opacity when ready').to.eq('1')
      expect(s.cursor, 'cursor when ready').to.eq('pointer')
      expect($b[0].ownerDocument.defaultView.getComputedStyle($b[0], '::before').content, 'no ring when ready').to.eq('none')
    })
    cacheOff(false)
  })

  it('N2: in high-contrast mode the ring keeps its gap, so it still reads as "loading", not as an "O"', () => {
    cacheOff(true)
    cy.intercept({ method: 'GET', url: '/_astro/*.js' }, (req) => req.destroy())
    cy.visit('/')
    cy.get('astro-island[ssr]').should('exist')
    cy.get(submit).should('be.disabled')
    emulateMedia({ features: [{ name: 'forced-colors', value: 'active' }] })
    cy.window().should((win) => expect(win.matchMedia('(forced-colors: active)').matches, 'high contrast on').to.eq(true))
    cy.get(submit).should(($b) => {
      const r = ring($b[0])
      expect(r.content, 'ring drawn').to.eq('""')
      expect(r.borderRightColor, 'the gap in the ring').to.eq('rgba(0, 0, 0, 0)')
      expect(r.borderTopColor, 'the rest of the ring').to.not.eq('rgba(0, 0, 0, 0)')
      expect(r.forcedColorAdjust, 'ring colours kept as set').to.eq('none')
    })
  })
})

// N1: with JavaScript off the form can never be sent, so the send button shows no turning ring (it
// would turn forever) and a note says the form needs JavaScript.
describe('N1: with JavaScript off', () => {
  const submit = '#sell-form button[type=submit]'
  afterEach(() => cacheOff(false))

  it('N1: the served page carries the no-script styles in its head and the note in the sell form', () => {
    cy.request('/').its('body').then((html) => {
      // DOMParser runs no scripts, so it reads <noscript> as a browser with JavaScript off does.
      const doc = new DOMParser().parseFromString(html, 'text/html')
      const css = [...doc.head.querySelectorAll('noscript style')].map((s) => s.textContent.replace(/\s+/g, ' ')).join(' ')
      expect(css, 'no-script styles').to.include('.btn:disabled::before { display: none; }')
      const note = doc.querySelector('#sell-form noscript .note')
      expect(note?.textContent, 'note in the sell form').to.eq('Sending your property details needs JavaScript turned on.')
    })
  })

  it('N1: with the no-script styles applied, the dimmed button has no ring and a not-allowed cursor, hovered too', () => {
    // Cypress can't turn JavaScript off. It does what such a browser does instead: the head's
    // <noscript> contents become part of the page, in the same place, with the scripts held back.
    cacheOff(true)
    cy.intercept({ method: 'GET', url: '/_astro/*.js' }, (req) => req.destroy())
    cy.visit('/')
    cy.get('astro-island[ssr]').should('exist')
    cy.get(submit).should('be.disabled')
    cy.get(submit).should(($b) => expect(ring($b[0]).content, 'ring before').to.eq('""'))
    cy.document().then((doc) => {
      const blocks = [...doc.head.querySelectorAll('noscript')]
      expect(blocks.length, '<noscript> blocks in the head').to.be.at.least(1)
      for (const block of blocks) {
        const t = doc.createElement('template')
        t.innerHTML = block.textContent
        block.replaceWith(t.content)
      }
    })
    cy.get(submit).then(($b) => $b[0].scrollIntoView({ behavior: 'instant', block: 'center' }))
    cy.get(submit).should(($b) => {
      expect(ring($b[0]).display, 'ring').to.eq('none')
      expect(style($b[0]).cursor, 'cursor').to.eq('not-allowed')
      expect(style($b[0]).opacity, 'still dimmed').to.eq('0.6')
    })
    cy.get(submit).then(($b) => {
      const r = $b[0].getBoundingClientRect()
      realHover(r.left + r.width / 2, r.top + r.height / 2)
    })
    cy.get(submit).should(($b) => {
      expect($b[0].matches(':hover'), 'pointer is over it').to.eq(true)
      expect(style($b[0]).cursor, 'cursor on hover').to.eq('not-allowed')
    })
    realHover(0, 0)
  })
})

// N3: the search form's Buy / Rent / All choice is kept in the address too, so a copied link opens
// what is on screen. Changing it replaces the address rather than adding a Back step.
describe('N3: the search form keeps the address in step with Buy and Rent', () => {
  const deal = (v) => `#search input[name=deal][value=${v}]`
  const index = () => cy.window().then((win) => win.navigation.currentEntry.index)
  const sameIndex = (alias) => cy.get(alias).then((i) => cy.window().its('navigation.currentEntry.index').should('equal', i))

  it('N3: after a header Rent click, Buy and then All in the search form update the address without adding history', () => {
    cy.visit('/')
    hydrated()
    cy.get('.nav a[data-deal=rent]').click()
    cy.location('search').should('equal', '?deal=rent')
    index().as('afterRent')
    cy.get(deal('buy')).check()
    cy.get('#grid .deal-tag').should('have.length.at.least', 1).each(($t) => expect($t.text()).to.equal('For sale'))
    cy.location().should((l) => expect(l.search + l.hash, 'address after Buy').to.equal('?deal=buy#homes'))
    sameIndex('@afterRent')
    cy.get(deal('all')).check()
    cy.get('#grid .deal-tag').then(($tags) => expect(new Set([...$tags].map((t) => t.textContent)).size, 'both deals shown').to.equal(2))
    cy.location().should((l) => expect(l.search + l.hash, 'address after All').to.equal('#homes'))
    sameIndex('@afterRent')
  })

  it('N3: Rent chosen in the search form goes in the address, and a reload keeps it', () => {
    cy.visit('/')
    hydrated()
    index().as('start')
    cy.get(deal('rent')).check()
    cy.location('search').should('equal', '?deal=rent')
    sameIndex('@start')
    cy.reload()
    hydrated()
    cy.get(deal('rent')).should('be.checked')
    cy.get('#grid .deal-tag').should('have.length.at.least', 1).each(($t) => expect($t.text()).to.equal('For rent'))
  })

  it('N3: loading the page, town and bedrooms leave the address alone; Buy keeps its other parts', () => {
    cy.visit('/?deal=rent&ref=flyer#homes')
    hydrated()
    cy.get(deal('rent')).should('be.checked')
    cy.location().should((l) => expect(l.search + l.hash, 'address once loaded').to.equal('?deal=rent&ref=flyer#homes'))
    cy.get('#search select[name=town]').select('Imus')
    cy.get('#homes-h').should('have.text', '1 home')
    cy.get('#search select[name=beds]').select('2')
    cy.get('#homes-h').should('have.text', '1 home')
    cy.location().should((l) => expect(l.search + l.hash, 'address after town and bedrooms').to.equal('?deal=rent&ref=flyer#homes'))
    cy.get(deal('buy')).check()
    cy.location().should((l) => expect(l.search + l.hash, 'address after Buy').to.equal('?deal=buy&ref=flyer#homes'))
  })

  it('N3: Clear filters, which sets All, takes the deal out of the address too', () => {
    cy.visit('/?deal=rent#homes')
    hydrated()
    cy.get('#search select[name=beds]').select('3')
    cy.get('#empty').should('be.visible')
    cy.get('#clear').click()
    cy.get(deal('all')).should('be.checked')
    cy.location().should((l) => expect(l.search + l.hash, 'address after Clear filters').to.equal('#homes'))
  })
})

// S65: each card names its listing. The title is the first and strongest line; under it the price,
// in the accent colour, with "For sale" or "For rent" on the same line; the facts stay quieter.
describe('S65: listing titles on the cards', () => {
  it('S65: every title is in the built HTML, inside its card', () => {
    cy.request('/').its('body').then((html) => {
      const doc = new DOMParser().parseFromString(html, 'text/html')
      const titles = [...doc.querySelectorAll('#grid .card .card-title')].map((t) => t.textContent)
      expect(titles).to.deep.eq(HOMES.map((h) => h.title))
    })
  })

  for (const [w, h] of [[1440, 900], [390, 844]]) {
    it(`S65: the title leads each card, then the price and deal on one line, then the facts (${w} px)`, () => {
      cy.viewport(w, h)
      cy.visit('/')
      hydrated()
      cy.get('#grid .card').should('have.length', HOMES.length)
      cy.document().then((doc) => {
        const acc = (() => {
          const probe = doc.body.appendChild(doc.createElement('i'))
          probe.style.color = 'var(--acc)'
          const c = style(probe).color
          probe.remove()
          return c
        })()
        doc.querySelectorAll('#grid .card').forEach((card, i) => {
          const home = HOMES[i]
          const info = card.querySelector('.info')
          const title = info.firstElementChild
          expect(title.className, `card ${i + 1} first line`).to.eq('card-title')
          expect(title.textContent, `card ${i + 1} title`).to.eq(home.title)
          const price = info.querySelector('.price')
          const tag = info.querySelector('.deal-tag')
          const facts = info.querySelector('.facts')
          // Strongest: larger than every other line on the card.
          for (const other of [price, tag, facts]) expect(fontPx(title), `card ${i + 1} title vs .${other.className}`).to.be.greaterThan(fontPx(other))
          expect(style(price).color, `card ${i + 1} price colour`).to.eq(acc)
          const pr = price.getBoundingClientRect()
          const tr = tag.getBoundingClientRect()
          expect(tr.top < pr.bottom && tr.bottom > pr.top, `card ${i + 1} deal on the price line`).to.eq(true)
          expect(tr.left, `card ${i + 1} deal after the price`).to.be.greaterThan(pr.right)
          expect(facts.getBoundingClientRect().top, `card ${i + 1} facts under the price`).to.be.at.least(pr.bottom)
          // At most two lines, so a long title can't push the price down.
          expect(title.getBoundingClientRect().height, `card ${i + 1} title lines`).to.be.at.most(2 * parseFloat(style(title).lineHeight) + 1)
          // The photo no longer repeats the title, so a screen reader says it once.
          const img = card.querySelector('img')
          if (img) expect(img.getAttribute('alt'), `card ${i + 1} photo alt`).to.eq('')
          const said = card.querySelector('button').textContent + [...card.querySelectorAll('img')].map((m) => m.alt).join(' ')
          expect(said.split(home.title).length - 1, `card ${i + 1} title read once`).to.eq(1)
        })
      })
    })
  }
})

describe('S62: asking about a listing fills in an enquiry, not a seller form', () => {
  const OWNER_HEADING = 'Sell or rent out your home'
  const OWNER_INTRO = 'Tell us about it and an agent will call within two working days to arrange a visit and photos. No fee unless it sells or rents.'
  const ENQUIRY_HEADING = 'Ask about a home'
  const ENQUIRY_INTRO = 'Leave your details and an agent will call within two working days to arrange a viewing.'

  // Moves both dropdowns off their defaults, so the test sees Ask setting them; then asks about
  // the first listing with this tag and keeps its town (the last part of the window's facts line).
  function askAboutFirst(tag) {
    cy.get('#sell-form select[name=town]').select('Elsewhere in Cavite')
    cy.get('#sell-form select[name=want]').select('Rent it out')
    cy.contains('#grid .card button', tag).click()
    cy.get('#dlg-facts').invoke('text').then((facts) => cy.wrap(facts.split(' · ').pop()).as('town'))
    cy.get('#dlg-ask').click()
  }

  it('S62: asking about a rental chooses "Rent this home", its town and the enquiry wording', () => {
    cy.visit('/')
    hydrated()
    askAboutFirst('For rent')
    cy.get('#sell-form select[name=want]').should('have.value', 'Rent this home')
    cy.get('@town').then((town) => cy.get('#sell-form select[name=town]').should('have.value', town))
    cy.get('#sell-h').should('have.text', ENQUIRY_HEADING)
    cy.get('#sell .sell-text p').should('have.text', ENQUIRY_INTRO)
  })

  it('S62: asking about a home for sale chooses "Buy this home" and its town', () => {
    cy.visit('/')
    hydrated()
    askAboutFirst('For sale')
    cy.get('#sell-form select[name=want]').should('have.value', 'Buy this home')
    cy.get('@town').then((town) => cy.get('#sell-form select[name=town]').should('have.value', town))
    cy.get('#sell-h').should('have.text', ENQUIRY_HEADING)
  })

  it('S62: setting "I want to" back to Sell brings back the owner wording', () => {
    cy.visit('/')
    hydrated()
    askAboutFirst('For rent')
    cy.get('#sell-h').should('have.text', ENQUIRY_HEADING)
    cy.get('#sell-form select[name=want]').select('Sell')
    cy.get('#sell-h').should('have.text', OWNER_HEADING)
    cy.get('#sell .sell-text p').should('have.text', OWNER_INTRO)
  })

  it('S62: a buyer enquiry sends, and "Send another" brings back the owner form', () => {
    cy.visit('/')
    hydrated()
    askAboutFirst('For sale')
    cy.get('#sell-form input[name=name]').type('Ana Cruz')
    cy.get('#sell-form input[name=phone]').type('0917 123 4567')
    cy.get('#sell-form button[type=submit]').click()
    cy.get('#sell-done').should('be.visible')
    cy.get('#sell-name').should('have.text', 'Ana Cruz')
    cy.get('#sell-h').should('have.text', ENQUIRY_HEADING)
    cy.get('#sell-again').click()
    cy.get('#sell-form select[name=want]').should('have.value', 'Sell')
    cy.get('#sell-form select[name=town]').should('have.value', 'Imus')
    cy.get('#sell-form textarea[name=about]').should('have.value', '')
    cy.get('#sell-h').should('have.text', OWNER_HEADING)
  })

  it('S62: a town and "I want to" picked before the scripts load are kept', () => {
    delayScripts(3000)
    cy.visit('/')
    cy.get('astro-island[ssr]').should('exist')
    cy.get('#sell-form select[name=town]').select('Bacoor')
    cy.get('#sell-form select[name=want]').select('Rent it out')
    cy.get('astro-island[ssr]').should('exist') // both picked before React started
    hydrated(15000)
    cy.get('#sell-form input[name=name]').type('Ana') // a re-render must not reset them
    cy.get('#sell-form select[name=town]').should('have.value', 'Bacoor')
    cy.get('#sell-form select[name=want]').should('have.value', 'Rent it out')
    cy.get('#sell-h').should('have.text', OWNER_HEADING)
  })
})
