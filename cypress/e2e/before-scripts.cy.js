import { delayScripts, hydrated } from '../helpers.js'

// What a visitor does in the few seconds before React starts must still count afterwards.
describe('Before the scripts load', () => {
  beforeEach(() => {
    delayScripts(3000)
    cy.visit('/')
    cy.get('astro-island[ssr]').should('exist')
  })

  it('S01: name, phone and note typed before React loads survive and are sent', () => {
    cy.get('#sell-form input[name=name]').type('Ana Cruz')
    cy.get('#sell-form textarea[name=about]').type('Two-storey, corner lot.')
    cy.get('astro-island[ssr]').should('exist') // all typed before React started
    hydrated(15000)
    // Typing in another field re-renders the form; the earlier entries must stay.
    cy.get('#sell-form input[name=phone]').type('0917 123 4567')
    cy.get('#sell-form input[name=name]').should('have.value', 'Ana Cruz')
    cy.get('#sell-form textarea[name=about]').should('have.value', 'Two-storey, corner lot.')
    cy.get('#sell-form button[type=submit]').click()
    cy.get('#sell-done').should('be.visible')
    cy.get('#sell-name').should('have.text', 'Ana Cruz')
  })

  it('S01: an empty form is still checked after React loads', () => {
    hydrated(15000)
    cy.get('#sell-form button[type=submit]').click()
    cy.get('#sell-error').should('have.text', 'Please fill in your name.')
  })

  it('S55: filters picked before React loads are applied once it does', () => {
    cy.get('#search input[name=deal][value=rent]').check({ force: true })
    cy.get('#search select[name=town]').select('Imus')
    cy.get('astro-island[ssr]').should('exist')
    hydrated(15000)
    cy.get('#homes-h').should('have.text', '1 home')
    cy.get('#grid .card').should('have.length', 1)
    // A later change keeps the earlier choices instead of quietly resetting them.
    cy.get('#search select[name=beds]').select('2 or more')
    cy.get('#search input[name=deal][value=rent]').should('be.checked')
    cy.get('#homes-h').should('have.text', '1 home')
  })

  it('S02: the send button stays inactive until React is ready', () => {
    cy.get('#sell-form button[type=submit]').should('be.disabled')
    cy.get('astro-island[ssr]').should('exist')
    hydrated(15000)
    cy.get('#sell-form button[type=submit]').should('be.enabled')
  })

  it('S02: Enter in a field before React loads does not put the details in the address', () => {
    cy.get('#sell-form input[name=phone]').type('0917 123 4567')
    cy.get('#sell-form input[name=name]').type('Ana{enter}')
    hydrated(15000)
    cy.location('search').should('eq', '')
  })
})
