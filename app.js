// Bahay & Co.: listing search, listing details and the "sell with us" form. No libraries.

const HOMES = [
  { id: 1, deal: 'buy', price: 6850000, town: 'Imus', beds: 3, baths: 2, area: 120, title: 'Corner townhouse near Imus Plaza', img: 'low-angle-perspective-view-of-modern-townhouse.jpg', w: 2048, h: 1655, desc: 'Three-storey corner unit with a gated front, two parking slots and a roof deck. Ten minutes to the plaza and the Cavitex entrance.' },
  { id: 2, deal: 'buy', price: 4200000, town: 'Bacoor', beds: 2, baths: 1, area: 78, title: 'Row house in a quiet Bacoor street', img: 'dfc-1616-a-row-of-connected-townhouses.jpg', w: 1920, h: 1280, desc: 'Two-storey row house with a balcony, freshly repainted, walking distance to the market and a jeepney route to Baclaran.' },
  { id: 3, deal: 'rent', price: 28000, town: 'Dasmariñas', beds: 2, baths: 2, area: 90, title: 'Garden house for rent in Dasmariñas', img: 'craftsman-house-wallingford-flickr-brewbooks.jpg', w: 1920, h: 1440, desc: 'Furnished two-bedroom house with a front garden and covered porch. One year minimum, two months deposit.' },
  { id: 4, deal: 'buy', price: 5350000, town: 'Dasmariñas', beds: 3, baths: 1, area: 96, title: 'Yellow bungalow with a front porch', img: 'suburban-housing-real-estate-2.webp', w: 1024, h: 684, desc: 'Single-level home on a 150 m² lot, with room to extend at the back. Near schools and the Aguinaldo Highway.' },
  { id: 5, deal: 'rent', price: 18500, town: 'Imus', beds: 2, baths: 1, area: 60, title: 'Two-bedroom unit near Anabu', img: null, desc: 'Second-floor unit in a small walk-up, with its own meter for water and power. Photos are being taken this week.' },
  { id: 6, deal: 'buy', price: 3100000, town: 'Bacoor', beds: 1, baths: 1, area: 42, title: 'Starter home in a gated village', img: null, desc: 'One-bedroom house with a small yard in a gated village with a guard and a clubhouse. Photos are being taken this week.' },
]

const peso = (n) => '₱' + n.toLocaleString('en-PH')
const priceText = (h) => (h.deal === 'rent' ? `${peso(h.price)} / mo` : peso(h.price))
const factsText = (h) => `${h.beds} bed · ${h.baths} bath · ${h.area} m² · ${h.town}`

const grid = document.getElementById('grid')
const empty = document.getElementById('empty')
const count = document.getElementById('homes-h')
const search = document.getElementById('search')

function picture(h, eager) {
  if (!h.img) return '<div class="ph ph-none">Photos coming soon</div>'
  return `<div class="ph"><img src="img/${h.img}" width="${h.w}" height="${h.h}" alt="${h.title}" ${eager ? '' : 'loading="lazy"'} decoding="async"></div>`
}

function render() {
  const f = new FormData(search)
  const deal = f.get('deal')
  const town = f.get('town')
  const beds = Number(f.get('beds'))
  const shown = HOMES.filter((h) => (deal === 'all' || h.deal === deal) && (town === 'all' || h.town === town) && h.beds >= beds)
  grid.innerHTML = ''
  shown.forEach((h, i) => {
    const li = document.createElement('li')
    li.className = 'card'
    li.innerHTML = `<button type="button" aria-haspopup="dialog">${picture(h, i < 3)}<div class="info"><span class="deal-tag">${h.deal === 'rent' ? 'For rent' : 'For sale'}</span><span class="price">${priceText(h)}</span><span class="facts">${factsText(h)}</span></div></button>`
    li.querySelector('button').addEventListener('click', (e) => openHome(h, e.currentTarget))
    grid.append(li)
  })
  count.textContent = shown.length === 1 ? '1 home' : `${shown.length} homes`
  empty.hidden = shown.length > 0
}

search.addEventListener('change', render)
document.getElementById('clear').addEventListener('click', () => {
  search.reset()
  render()
  search.querySelector('input[name="deal"]').focus()
})

// Buy / Rent in the menu set the filter, then scroll to the listings.
document.querySelectorAll('[data-deal]').forEach((a) =>
  a.addEventListener('click', () => {
    search.querySelector(`input[name="deal"][value="${a.dataset.deal}"]`).checked = true
    render()
  }),
)

// Listing details
const dlg = document.getElementById('home-dialog')
let opener = null
function openHome(h, from) {
  opener = from
  document.getElementById('dlg-pic').innerHTML = h.img
    ? `<img src="img/${h.img}" width="${h.w}" height="${h.h}" alt="${h.title}">`
    : 'Photos coming soon'
  document.getElementById('dlg-price').textContent = `${priceText(h)} · ${h.deal === 'rent' ? 'for rent' : 'for sale'}`
  document.getElementById('dlg-title').textContent = h.title
  document.getElementById('dlg-facts').textContent = factsText(h)
  document.getElementById('dlg-desc').textContent = h.desc
  dlg.showModal()
}
document.getElementById('dlg-close').addEventListener('click', () => dlg.close())
dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close() })
dlg.addEventListener('close', () => opener?.focus())
document.getElementById('dlg-ask').addEventListener('click', () => {
  const title = document.getElementById('dlg-title').textContent
  dlg.close()
  const about = document.querySelector('#sell-form textarea')
  about.value = `I'd like to ask about: ${title}`
  setTimeout(() => document.querySelector('#sell-form input[name="name"]').focus(), 0)
})

// Sell with us
const sellForm = document.getElementById('sell-form')
const sellError = document.getElementById('sell-error')
sellForm.addEventListener('submit', (e) => {
  e.preventDefault()
  const bad = [...sellForm.querySelectorAll('input[required]')].find((i) => !i.value.trim())
  if (bad) {
    sellError.textContent = `Please fill in ${bad.closest('label').querySelector('span').textContent.toLowerCase()}.`
    bad.focus()
    return
  }
  sellError.textContent = ''
  document.getElementById('sell-name').textContent = sellForm.elements.name.value.trim()
  sellForm.hidden = true
  const done = document.getElementById('sell-done')
  done.hidden = false
  done.focus()
})

render()
