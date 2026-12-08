import { hydrated } from '../helpers.js'

const name = () => cy.get('#sell-form input[name=name]')
const phone = () => cy.get('#sell-form input[name=phone]')
const send = () => cy.get('#sell-form button[type=submit]').click()
const PHONE_MSG = 'Please enter a mobile number, like 0917 123 4567.'

describe('Sell form', () => {
  beforeEach(() => {
    cy.visit('/')
    hydrated()
  })

  it('S05: a long name with no spaces wraps inside the thank-you box on a 320 px phone', () => {
    cy.viewport(320, 640)
    name().type('averyveryverylongnamewithnospaces@example.com')
    phone().type('0917 123 4567')
    send()
    cy.get('#sell-done').should('be.visible')
    cy.window().then((win) => {
      cy.get('#sell-done').should(($d) => expect($d[0].getBoundingClientRect().right).to.be.at.most(win.innerWidth))
      cy.get('#sell-name').should(($n) => {
        const box = $n[0].closest('#sell-done').getBoundingClientRect()
        expect($n[0].getBoundingClientRect().right).to.be.at.most(box.right)
      })
      cy.get('#sell-h').should(($h) => expect($h[0].getBoundingClientRect().right).to.be.at.most(win.innerWidth))
    })
  })

  it('S07: the same error twice in a row is put into the alert again, so it is announced again', () => {
    cy.get('#sell-error').should('not.be.visible')
    send()
    cy.get('#sell-error').should('have.text', 'Please fill in your name.')
    cy.get('#sell-error').then(($e) => {
      const first = $e[0].firstChild
      send()
      cy.get('#sell-error').should('have.text', 'Please fill in your name.').and(($again) => {
        expect($again[0].firstChild === first, 'the second error is a fresh node').to.equal(false)
      })
    })
    cy.get('#sell-error').should('have.attr', 'role', 'alert')
  })

  it('S08: the field in error is marked invalid and linked to the message; the others are not', () => {
    name().should('have.attr', 'aria-invalid', 'false').and('not.have.attr', 'aria-describedby')
    send()
    name().should('have.attr', 'aria-invalid', 'true').and('have.attr', 'aria-describedby', 'sell-error')
    phone().should('have.attr', 'aria-invalid', 'false').and('not.have.attr', 'aria-describedby')
    name().should(($n) => {
      expect(getComputedStyle($n[0]).borderTopColor, 'red outline').to.equal('rgb(154, 44, 18)')
    })
    // Editing the field clears the mark.
    name().type('Ana Cruz')
    name().should('have.attr', 'aria-invalid', 'false').and('not.have.attr', 'aria-describedby')
    send()
    phone().should('have.attr', 'aria-invalid', 'true').and('have.attr', 'aria-describedby', 'sell-error')
    name().should('have.attr', 'aria-invalid', 'false')
  })

  it('S09: a mobile number that is not a number is refused, with focus on the field', () => {
    name().type('Ana Cruz')
    for (const bad of ['abc', '1', 'call me maybe']) {
      phone().clear().type(bad)
      send()
      cy.get('#sell-error').should('have.text', PHONE_MSG)
      phone().should('have.focus')
      cy.get('#sell-done').should('not.exist')
    }
  })

  it('S09: a blank mobile number still asks for it', () => {
    name().type('Ana Cruz')
    send()
    cy.get('#sell-error').should('have.text', 'Please fill in your mobile number.')
    phone().should('have.focus')
  })

  for (const good of ['0917 123 4567', '+63 917 123 4567', '(0917) 123-4567']) {
    it(`S09: a real mobile number is accepted: ${good}`, () => {
      name().type('Ana Cruz')
      phone().type(good)
      send()
      cy.get('#sell-done').should('be.visible')
    })
  }

  it('S74: the error line clears as soon as the visitor fixes the field', () => {
    send()
    cy.get('#sell-error').should('have.text', 'Please fill in your name.')
    name().type('Ana Cruz')
    cy.get('#sell-error').should('have.text', '').and('not.be.visible')
    phone().type('0917 123 4567')
    cy.get('#sell-error').should('have.text', '')
    send()
    cy.get('#sell-done').should('be.visible')
  })

  it('S74: a problem that is still there comes back on the next Send', () => {
    send()
    name().type('A')
    cy.get('#sell-error').should('have.text', '')
    send()
    cy.get('#sell-error').should('have.text', 'Please fill in your mobile number.')
  })
})
