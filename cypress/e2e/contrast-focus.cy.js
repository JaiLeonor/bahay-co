import { contrast, emulateMedia, hydrated } from '../helpers.js'

const style = (el, pseudo) => el.ownerDocument.defaultView.getComputedStyle(el, pseudo)

// The colour actually painted behind an element: the nearest ancestor with a solid background.
function backdrop(el) {
  for (let n = el; n; n = n.parentElement) {
    const bg = style(n).backgroundColor
    if (!/rgba\(.*,\s*0\)$/.test(bg) && bg !== 'transparent') return bg
  }
  return 'rgb(255, 255, 255)'
}

describe('Contrast and visible focus', () => {
  beforeEach(() => {
    cy.visit('/')
    hydrated()
  })

  it('S04: text field and dropdown outlines reach 3:1 against the field and the panel around it', () => {
    const fields = ['#sell-form input[name=name]', '#sell-form input[name=phone]', '#sell-form textarea', '#search select[name=town]']
    for (const sel of fields) {
      cy.get(sel).should(($f) => {
        const f = $f[0]
        const border = style(f).borderTopColor
        expect(contrast(border, style(f).backgroundColor), `${sel} outline vs its fill`).to.be.at.least(3)
        expect(contrast(border, backdrop(f.parentElement.parentElement)), `${sel} outline vs the panel`).to.be.at.least(3)
      })
    }
  })

  it('S57: the focus ring shows in the footer and the concept bar (3:1)', () => {
    cy.get('.credits').then(($d) => { $d[0].open = true })
    const targets = ['.concept-bar a', '.site-foot p a', '.credits summary', '.credits li a']
    for (const sel of targets) {
      // DOM focus(): Cypress's .focus() refuses <summary>, though browsers focus it.
      cy.get(sel).first().then(($el) => $el[0].focus())
      cy.get(sel).first().should(($el) => {
        const el = $el[0]
        expect(el.matches(':focus-visible'), `${sel} shows keyboard focus`).to.equal(true)
        const ring = style(el).outlineColor
        expect(contrast(ring, backdrop(el)), `${sel} ring vs its background`).to.be.at.least(3)
      })
    }
  })

  it('S57: the focus ring on the light page is unchanged', () => {
    cy.get('.nav a').first().focus().should(($a) => {
      expect(style($a[0]).outlineColor).to.equal('rgb(31, 78, 61)')
    })
  })

  describe('S58: the chosen Buy / Rent option is marked by more than colour', () => {
    afterEach(() => emulateMedia({ media: '', features: [] }))

    // Retries: the options fade between colours over 0.2 s, so a single read can land mid-fade.
    const chosenAndOther = (fn) =>
      cy.get('#search .deal').should(($deal) => {
        fn($deal[0].querySelector('input:checked + span'), $deal[0].querySelector('input:not(:checked) + span'))
      })

    it('S58: in normal colours the chosen option is underlined and the others are not', () => {
      cy.get('#search input[name=deal][value=rent]').check({ force: true })
      chosenAndOther((on, off) => {
        expect(style(on).textDecorationLine).to.equal('underline')
        expect(style(off).textDecorationLine).to.equal('none')
      })
    })

    it('S58: in forced colours (Windows High Contrast) the chosen option stands out and the window has an edge', () => {
      emulateMedia({ features: [{ name: 'forced-colors', value: 'active' }] })
      cy.window().should((win) => expect(win.matchMedia('(forced-colors: active)').matches).to.equal(true))
      chosenAndOther((on, off) => {
        expect(style(on).backgroundColor, 'chosen vs other background').to.not.equal(style(off).backgroundColor)
        expect(style(on).textDecorationLine).to.equal('underline')
      })
      cy.get('#grid .card button').eq(0).click()
      cy.get('#home-dialog').should(($d) => expect(parseFloat(style($d[0]).borderTopWidth)).to.be.at.least(1))
    })

    it('S58: printed, the chosen option is dark and underlined, not faded', () => {
      emulateMedia({ media: 'print' })
      cy.window().should((win) => expect(win.matchMedia('print').matches).to.equal(true))
      chosenAndOther((on) => {
        expect(contrast(style(on).color, 'rgb(255, 255, 255)'), 'chosen text on paper').to.be.at.least(4.5)
        expect(style(on).textDecorationLine).to.equal('underline')
      })
    })
  })
})
