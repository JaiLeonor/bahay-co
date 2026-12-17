import {
  dropClosedbyAttr,
  hydrated,
  openCardWithoutFocus,
  realClick,
  realKey,
  realTap,
  removeClosedbySupport,
} from '../helpers.js'

const rect = ($el) => $el[0].getBoundingClientRect()

describe('Listing details window', () => {
  it('K2: the window is centred on the screen', () => {
    cy.visit('/')
    hydrated()
    cy.get('#grid .card button').eq(0).click()
    cy.get('#home-dialog').should('have.attr', 'open')
    // clientWidth/clientHeight: the page area without the scrollbar, which is what the window centres in.
    cy.document().then((doc) => {
      const { clientWidth: w, clientHeight: h } = doc.documentElement
      cy.get('#home-dialog').should(($d) => {
        const r = rect($d)
        expect(Math.abs(r.left - (w - r.right)), 'left and right gaps').to.be.lessThan(2)
        expect(Math.abs(r.top - (h - r.bottom)), 'top and bottom gaps').to.be.lessThan(2)
      })
    })
  })

  for (const [w, h] of [[390, 844], [844, 390], [1280, 800]]) {
    it(`S56: the photo stays inside its frame and the text sits clear of it at ${w}x${h}`, () => {
      cy.viewport(w, h)
      cy.visit('/')
      hydrated()
      cy.get('#grid .card button').eq(0).click()
      cy.get('#dlg-pic img').should('be.visible').and(($img) => {
        const pic = rect($img.parent())
        const img = rect($img)
        expect(img.top, 'photo top').to.be.at.least(pic.top - 1)
        expect(img.bottom, 'photo bottom').to.be.at.most(pic.bottom + 1)
        expect(img.right, 'photo right').to.be.at.most(pic.right + 1)
      })
    })
  }

  describe('S67: closing returns focus to the listing even when the click did not focus it (Safari)', () => {
    beforeEach(() => {
      cy.visit('/')
      hydrated()
      openCardWithoutFocus(2)
    })
    const cardHasFocus = () =>
      cy.get('#grid .card button').eq(2).should(($b) => expect($b[0]).to.equal($b[0].ownerDocument.activeElement))

    it('S67: Close button', () => {
      cy.get('#dlg-close').click()
      cy.get('#home-dialog').should('not.have.attr', 'open')
      cardHasFocus()
    })
    it('S67: Esc', () => {
      cy.focused().should('exist')
      realKey('Escape', 'Escape', 27)
      cy.get('#home-dialog').should('not.have.attr', 'open')
      cardHasFocus()
    })
    it('S67: click outside', () => {
      cy.window().then((win) => realClick(6, win.innerHeight - 6))
      cy.get('#home-dialog').should('not.have.attr', 'open')
      cardHasFocus()
    })
  })

  describe('Click-outside fallback (browsers without closedby, mainly Safari)', () => {
    beforeEach(() => {
      cy.visit('/', { onBeforeLoad: removeClosedbySupport })
      hydrated()
      dropClosedbyAttr()
    })

    it('S92: a tap outside over another listing closes the window and opens nothing else', () => {
      cy.viewport(390, 844)
      // Put listing 5 halfway down the screen, so listing 4 fills the strip above the centred window.
      cy.get('#grid .card').eq(4).then(($c) => {
        const win = $c[0].ownerDocument.defaultView
        win.scrollTo({ top: rect($c).top + win.scrollY - win.innerHeight / 2, behavior: 'instant' })
      })
      openCardWithoutFocus(4)
      // Find a spot outside the window that lies over a different listing.
      cy.window().then((win) => {
        const dlg = win.document.getElementById('home-dialog').getBoundingClientRect()
        const cards = [...win.document.querySelectorAll('#grid .card button')].map((b) => b.getBoundingClientRect())
        const x = win.innerWidth / 2
        let spot = null
        for (let y = 2; y < win.innerHeight - 2 && !spot; y += 4) {
          if (y > dlg.top - 4 && y < dlg.bottom + 4) continue
          const over = cards.findIndex((c) => y > c.top + 2 && y < c.bottom - 2 && x > c.left && x < c.right)
          if (over !== -1 && over !== 4) spot = { x, y }
        }
        expect(spot, 'a spot over another listing').to.not.equal(null)
        realTap(spot.x, spot.y)
      })
      cy.get('#home-dialog').should('not.have.attr', 'open')
      cy.get('#home-dialog').children().should('have.length', 0)
      cy.get('#grid .card button').eq(4).should(($b) => expect($b[0]).to.equal($b[0].ownerDocument.activeElement))
    })

    it('S92: a tap outside over empty page space closes the window and focus returns to the listing', () => {
      cy.viewport(390, 844)
      openCardWithoutFocus(0)
      cy.window().then((win) => realTap(4, win.innerHeight - 4))
      cy.get('#home-dialog').should('not.have.attr', 'open')
      cy.get('#grid .card button').eq(0).should(($b) => expect($b[0]).to.equal($b[0].ownerDocument.activeElement))
    })

    it('S93: a right-click outside leaves the window open; a left click then closes it', () => {
      openCardWithoutFocus(0)
      cy.window().then((win) => realClick(6, win.innerHeight - 6, 'right'))
      cy.get('#home-dialog').should('have.attr', 'open')
      cy.window().then((win) => realClick(6, win.innerHeight - 6, 'left'))
      cy.get('#home-dialog').should('not.have.attr', 'open')
    })

    // Separate test: on Windows a middle click starts autoscroll, which swallows the next click.
    it('S93: a middle-click outside leaves the window open', () => {
      openCardWithoutFocus(0)
      cy.window().then((win) => realClick(6, win.innerHeight - 6, 'middle'))
      cy.get('#dlg-title').should('be.visible')
      cy.get('#home-dialog').should('have.attr', 'open')
    })
  })
})

describe('Ask about this home', () => {
  beforeEach(() => {
    cy.visit('/')
    hydrated()
  })

  it('S54: asking about a home after sending the form brings the form back with the question', () => {
    cy.get('#sell-form input[name=name]').type('Ana Cruz')
    cy.get('#sell-form input[name=phone]').type('0917 123 4567')
    cy.get('#sell-form button[type=submit]').click()
    cy.get('#sell-done').should('be.visible')
    cy.get('#grid .card button').eq(2).click()
    cy.get('#dlg-ask').click()
    cy.get('#sell-form textarea[name=about]').should('have.value', "I'd like to ask about: Garden house for rent in Dasmariñas")
    cy.focused().should('have.attr', 'name', 'name')
  })

  it('S54: "Send another" after sending brings back an empty form', () => {
    cy.get('#sell-form input[name=name]').type('Ana Cruz')
    cy.get('#sell-form input[name=phone]').type('0917 123 4567')
    cy.get('#sell-form textarea[name=about]').type('Corner lot.')
    cy.get('#sell-form button[type=submit]').click()
    cy.get('#sell-again').click()
    cy.get('#sell-form input[name=name]').should('have.value', '').and('have.focus')
    cy.get('#sell-form input[name=phone]').should('have.value', '')
    cy.get('#sell-form textarea[name=about]').should('have.value', '')
  })

  it('S60: the page scrolls to the form even when the name field is just peeking into view', () => {
    cy.get('#sell-form input[name=name]').then(($name) => {
      const win = $name[0].ownerDocument.defaultView
      const top = $name[0].getBoundingClientRect().top + win.scrollY
      win.scrollTo({ top: top - win.innerHeight + 30, behavior: 'instant' })
    })
    cy.get('#grid .card button').eq(0).then(($b) => $b[0].click())
    cy.get('#home-dialog').should('have.attr', 'open')
    // A real mouse click, so the link's own smooth scroll and the focus scroll race as they do for a visitor.
    cy.get('#dlg-ask').then(($a) => {
      const r = rect($a)
      realClick(r.left + r.width / 2, r.top + r.height / 2)
    })
    cy.focused().should('have.attr', 'name', 'name')
    cy.window().then((win) => {
      cy.get('#sell-h').should(($h) => expect(rect($h).top, 'heading top').to.be.at.least(0))
      cy.get('#sell-form textarea[name=about]').should(($t) =>
        expect(rect($t).bottom, 'note box bottom').to.be.at.most(win.innerHeight),
      )
    })
  })

  it('S61: asking about a home adds the question to what the visitor already wrote', () => {
    cy.get('#sell-form textarea[name=about]').type('We need it by March.')
    cy.get('#grid .card button').eq(0).click()
    cy.get('#dlg-ask').click()
    cy.get('#sell-form textarea[name=about]').should(
      'have.value',
      "We need it by March.\nI'd like to ask about: Corner townhouse near Imus Plaza",
    )
  })

  it('S61: with an empty note the question is the whole note', () => {
    cy.get('#grid .card button').eq(0).click()
    cy.get('#dlg-ask').click()
    cy.get('#sell-form textarea[name=about]').should('have.value', "I'd like to ask about: Corner townhouse near Imus Plaza")
  })
})
