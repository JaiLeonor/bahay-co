import { hydrated } from '../helpers.js'

const style = (el) => el.ownerDocument.defaultView.getComputedStyle(el)
const rect = ($el) => $el[0].getBoundingClientRect()

describe('Page basics', () => {
  it('S13: the logo goes to the very top, with the concept bar and menu showing', () => {
    cy.visit('/')
    hydrated()
    cy.document().then((doc) => expect(doc.getElementById('top'), 'no element named top').to.equal(null))
    cy.get('#agents').then(($a) => $a[0].scrollIntoView({ behavior: 'instant' }))
    cy.window().its('scrollY').should('be.greaterThan', 500)
    cy.get('.site-head .logo').then(($a) => $a[0].click())
    cy.window().its('scrollY').should('equal', 0)
    cy.get('.concept-bar').should('be.visible')
  })

  it('S12: "Photo credits" shows the open/closed marker and keeps a 44 px tap height', () => {
    cy.visit('/')
    cy.get('.credits summary').should(($s) => {
      expect(style($s[0]).display).to.equal('list-item')
      expect(rect($s).height).to.be.at.least(44)
    })
  })

  it('S11: an unknown address gets a real 404 with a branded page', () => {
    cy.request({ url: '/no-such-page', failOnStatusCode: false }).then((res) => {
      expect(res.status).to.equal(404)
      expect(res.body).to.include('<h1>Page not found</h1>')
    })
    cy.visit('/no-such-page', { failOnStatusCode: false })
    cy.title().should('equal', 'Page not found · Bahay & Co. (concept)')
    cy.contains('main a', 'Go to the home page').should('have.attr', 'href', '/')
    // The shared header and footer work from this page too.
    cy.get('.nav a[data-deal=rent]').should('have.attr', 'href', '/?deal=rent#homes')
    cy.get('.site-head .logo').should('have.attr', 'href', '/')
    cy.get('.site-foot').should('be.visible')
    cy.contains('main a', 'Go to the home page').click()
    cy.location('pathname').should('equal', '/')
    cy.get('#homes-h').should('have.text', '6 homes')
  })

  it('S11: a header link on the 404 page leads to that section of the home page', () => {
    cy.visit('/no-such-page', { failOnStatusCode: false })
    cy.get('.nav a').contains('Sell with us').click()
    cy.location('pathname').should('equal', '/')
    cy.location('hash').should('equal', '#sell')
    cy.get('#sell-h').should('be.visible')
  })

  it('S77: the header button never sits on a row of its own', () => {
    cy.visit('/')
    for (const w of [560, 600, 640, 652]) {
      cy.viewport(w, 800)
      cy.get('.site-head .btn-small').should('not.be.visible')
    }
    cy.viewport(720, 800)
    cy.get('.site-head .btn-small').should('be.visible').then(($b) => {
      cy.get('.site-head .logo').should(($l) => {
        const mid = (r) => (r.top + r.bottom) / 2
        expect(Math.abs(mid(rect($b)) - mid(rect($l))), 'same row as the logo').to.be.lessThan(12)
      })
    })
  })

  it('S79: town choices still work when a translator rewrites their names', () => {
    cy.visit('/')
    hydrated()
    cy.get('#search select[name=town] option').then(($opts) => {
      expect([...$opts].map((o) => o.value)).to.deep.equal(['all', 'Imus', 'Bacoor', 'Dasmariñas'])
      // What Chrome Translate does to the page: replace the option text.
      const ja = { Imus: 'イムス', Bacoor: 'バコール', 'Dasmariñas': 'ダスマリニャス' }
      for (const o of $opts) if (ja[o.textContent]) o.textContent = ja[o.textContent]
    })
    cy.get('#search select[name=town]').select(1)
    cy.get('#homes-h').should('have.text', '2 homes')
    cy.get('#search select[name=town]').select(2)
    cy.get('#homes-h').should('have.text', '2 homes')
    cy.get('#empty').should('not.exist')
  })

  it('S84: Ctrl- or Shift-click on Buy/Rent (open in a new tab) leaves this tab\'s filter alone', () => {
    cy.visit('/')
    hydrated()
    // Stop the browser actually opening a tab; this runs after the page's own listener.
    cy.window().then((win) => win.addEventListener('click', (e) => { if (e.ctrlKey || e.shiftKey || e.metaKey) e.preventDefault() }))
    cy.get('.nav a[data-deal=buy]').click({ ctrlKey: true })
    cy.get('.nav a[data-deal=rent]').click({ shiftKey: true })
    cy.get('.nav a[data-deal=rent]').click({ metaKey: true })
    cy.get('#search input[name=deal][value=all]').should('be.checked')
    cy.get('#homes-h').should('have.text', '6 homes')
    // A plain click still sets the filter.
    cy.get('.nav a[data-deal=rent]').click()
    cy.get('#search input[name=deal][value=rent]').should('be.checked')
    cy.get('#homes-h').should('have.text', '2 homes')
  })
})

describe('Photo credits', () => {
  beforeEach(() => {
    cy.visit('/')
    cy.get('.credits').then(($d) => { $d[0].open = true })
  })

  it('S98: each Creative Commons licence name links to its licence', () => {
    cy.contains('.credits a', 'CC BY-SA 2.0').should('have.attr', 'href', 'https://creativecommons.org/licenses/by-sa/2.0/')
    cy.contains('.credits a', 'CC BY-SA 4.0').should('have.attr', 'href', 'https://creativecommons.org/licenses/by-sa/4.0/')
  })

  it('S99: the yellow bungalow photo credits its photographer and its real status', () => {
    cy.contains('.credits li', 'Hyde Park House').should(($li) => {
      expect($li.text()).to.equal('Hyde Park House by Jonathan Tasler, Public Domain Mark 1.0 (via rawpixel)')
    })
    cy.contains('.credits a', 'Hyde Park House').should('have.attr', 'href', 'https://www.flickr.com/photos/48008491@N05/25801479791/')
    cy.get('.credits').should('not.contain', 'rawpixel, CC0')
    cy.request('/img/credits.json').its('body').then((list) => {
      const c = list.find((x) => x.file === 'img/suburban-housing-real-estate-2.webp')
      expect(c.creator).to.equal('Jonathan Tasler')
      expect(c.license).to.equal('Public Domain Mark 1.0')
      expect(c.licenseUrl).to.equal('https://creativecommons.org/publicdomain/mark/1.0/')
      expect(c.page).to.equal('https://www.flickr.com/photos/48008491@N05/25801479791/')
    })
  })
})

describe('Fonts', () => {
  // Widths where the old 11ch box let the form sit beside the heading in one font and not the
  // other. (Cypress draws a classic scrollbar, so the page is about 15 px narrower than the viewport.)
  for (const w of [1280, 1350, 1440]) {
    it(`S59: the heading and search form don't move when the web font replaces the fallback, at ${w} px`, () => {
      cy.viewport(w, 800)
      cy.visit('/')
      cy.document().its('fonts.status').should('equal', 'loaded')
      cy.get('.top h1').then(($h) => {
        const h = $h[0]
        const search = h.ownerDocument.querySelector('.search')
        const measure = () => ({ width: h.getBoundingClientRect().width, formTop: search.getBoundingClientRect().top })
        const web = measure()
        h.style.fontFamily = 'system-ui, sans-serif'
        const fallback = measure()
        h.style.fontFamily = ''
        expect(Math.abs(web.width - fallback.width), `heading ${web.width} px vs ${fallback.width} px`).to.be.lessThan(1)
        expect(Math.abs(web.formTop - fallback.formTop), `form top ${web.formTop} vs ${fallback.formTop}`).to.be.lessThan(1)
      })
      if (w === 1440) {
        cy.get('.top h1').then(($h) => cy.get('.search').should(($s) => expect(rect($s).top, 'form beside the heading').to.be.lessThan(rect($h).bottom)))
      }
    })
  }

  it('S10: no third-party font stylesheet holds up the page; the fonts come from the site', () => {
    cy.visit('/')
    cy.get('link[href*="fonts.googleapis.com"]').should('not.exist')
    cy.get('link[rel=preload][as=font]').should('have.length.at.least', 1).each(($l) => {
      expect($l.attr('href')).to.match(/^\/_astro\//)
    })
    cy.document().its('fonts.status').should('equal', 'loaded')
    cy.document().then((doc) => {
      const family = getComputedStyle(doc.querySelector('.top h1')).fontFamily.split(',')[0].trim()
      expect(doc.fonts.check(`800 16px ${family}`), `${family} loaded`).to.equal(true)
      expect([...doc.fonts].some((f) => f.status === 'loaded' && /manrope/i.test(f.family)), 'Manrope loaded').to.equal(true)
    })
  })
})
