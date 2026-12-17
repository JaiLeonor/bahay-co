import { useEffect, useRef, useState } from 'react'
import { HOMES } from '../data/homes.js'
import SearchForm, { NO_FILTERS } from './SearchForm.jsx'
import HomeCard from './HomeCard.jsx'
import HomeDialog from './HomeDialog.jsx'
import SellForm, { BUYER_WANTS, SELL_DEFAULTS } from './SellForm.jsx'

// Search, listings, the details window and the "sell with us" form. They share state (asking
// about a listing fills in the sell form), so they live in one component.
// `photos`: the listing photos' sized copies, by file name, made at build time in index.astro.
export default function HomeFinder({ photos }) {
  const [filters, setFilters] = useState(NO_FILTERS)
  const [openHome, setOpenHome] = useState(null)
  const [about, setAbout] = useState('')
  const [sellTown, setSellTown] = useState(SELL_DEFAULTS.town)
  const [want, setWant] = useState(SELL_DEFAULTS.want)
  const [sentBy, setSentBy] = useState(null)

  const searchRef = useRef(null)
  const firstDealRef = useRef(null)
  const dialogRef = useRef(null)
  const sellNameRef = useRef(null)
  const openerRef = useRef(null)
  const askingRef = useRef(false)

  const shown = HOMES.filter(
    (h) =>
      (filters.deal === 'all' || h.deal === filters.deal) &&
      (filters.town === 'all' || h.town === filters.town) &&
      h.beds >= Number(filters.beds),
  )

  // Filters picked before the scripts loaded are already in the form; start from them. The top
  // bar's Buy and Rent links from another page or a new tab ask for a deal in the address
  // (?deal=rent); that applies unless the visitor already picked Buy or Rent here.
  useEffect(() => {
    const picked = new FormData(searchRef.current)
    const pickedDeal = picked.get('deal') ?? NO_FILTERS.deal
    const asked = new URLSearchParams(location.search).get('deal')
    setFilters({
      deal: pickedDeal === NO_FILTERS.deal && (asked === 'buy' || asked === 'rent') ? asked : pickedDeal,
      town: picked.get('town') ?? NO_FILTERS.town,
      beds: picked.get('beds') ?? NO_FILTERS.beds,
    })
  }, [])

  // The Buy and Rent links in the top bar are plain HTML outside this component, so listen for
  // their clicks here. A plain click sets the filter, puts the choice in the address and jumps to
  // the listings, without reloading the page (the link's ?deal= would reload it). Other clicks
  // (Ctrl, Shift, Cmd, Alt, middle) open a new tab or window, which reads ?deal= itself.
  useEffect(() => {
    function onClick(e) {
      if (e.button !== 0 || e.ctrlKey || e.shiftKey || e.metaKey || e.altKey) return
      const link = e.target.closest('a[data-deal]')
      if (!link) return
      e.preventDefault()
      setFilters((f) => ({ ...f, deal: link.dataset.deal }))
      // One new history entry, as the #homes link made, so Back returns to where the visitor was.
      history.pushState(null, '', `?deal=${link.dataset.deal}`)
      // The same jump to #homes the link made before (scroll, :target, where Tab goes next), in
      // the entry just added rather than a second one.
      location.replace('#homes')
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])

  // Open the details window once the chosen listing has rendered into it.
  useEffect(() => {
    if (openHome && !dialogRef.current.open) dialogRef.current.showModal()
  }, [openHome])

  function openListing(home, card) {
    openerRef.current = card
    setOpenHome(home)
  }

  // The window closed (Close, Esc, a click outside, or "Ask about this home"). Put focus back on
  // the listing that opened it: Safari doesn't, because a click there never focuses the card.
  function onDialogClosed() {
    if (dialogRef.current.open) return // already reopened for another listing
    setOpenHome(null)
    if (askingRef.current) askingRef.current = false
    else openerRef.current?.focus()
  }

  // Filters the visitor changes here. A new Buy / Rent / All choice goes in the address too, so a
  // copied link opens what's on screen. It replaces the address rather than adding a Back step, and
  // keeps the rest of it (#homes, other parameters). Only a visitor's change does this, not loading.
  function changeFilters(next) {
    if (next.deal !== filters.deal) {
      const url = new URL(location.href)
      if (next.deal === NO_FILTERS.deal) url.searchParams.delete('deal')
      else url.searchParams.set('deal', next.deal)
      history.replaceState(history.state, '', url)
    }
    setFilters(next)
  }

  function clearFilters() {
    changeFilters(NO_FILTERS)
    firstDealRef.current.focus()
  }

  function askAbout(home) {
    askingRef.current = true
    const line = `I'd like to ask about: ${home.title}`
    // Add the question to a note the visitor is still writing; after a send, start a new note.
    setAbout((note) => (note.trim() && !sentBy ? `${note.trimEnd()}\n${line}` : line))
    // The form becomes an enquiry about this listing: its town, and buying or renting it.
    setSellTown(home.town)
    setWant(BUYER_WANTS[home.deal])
    setSentBy(null)
    // preventScroll: the #sell link does the scrolling, and a second scroll would cut it short.
    setTimeout(() => sellNameRef.current?.focus({ preventScroll: true }), 0)
  }

  return (
    <>
      <section className="top">
        <h1>Find a home in Cavite.</h1>
        <SearchForm formRef={searchRef} filters={filters} onChange={changeFilters} firstDealRef={firstDealRef} />
      </section>

      <section className="homes" id="homes" aria-labelledby="homes-h">
        <h2 id="homes-h" className="count" aria-live="polite">
          {shown.length === 1 ? '1 home' : `${shown.length} homes`}
        </h2>
        <ul className="grid" id="grid">
          {shown.map((home, i) => (
            <HomeCard key={home.id} home={home} photo={photos[home.img]} eager={i < 3} priority={i === 0} onOpen={openListing} />
          ))}
        </ul>
        {shown.length === 0 && (
          <div className="empty" id="empty">
            <p className="empty-title">No homes match</p>
            <p>Try another town or fewer bedrooms.</p>
            <button className="btn btn-ghost" type="button" id="clear" onClick={clearFilters}>Clear filters</button>
          </div>
        )}
      </section>

      <SellForm
        about={about}
        onAboutChange={setAbout}
        town={sellTown}
        onTownChange={setSellTown}
        want={want}
        onWantChange={setWant}
        nameRef={sellNameRef}
        sentBy={sentBy}
        onSent={setSentBy}
      />

      <HomeDialog home={openHome} photo={openHome && photos[openHome.img]} dialogRef={dialogRef} onClosed={onDialogClosed} onAsk={askAbout} />
    </>
  )
}
