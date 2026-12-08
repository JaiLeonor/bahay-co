// Sample listings. deal is 'buy' or 'rent'; price is in pesos (per month for rentals); area in m².
// img is a file in src/assets/img (index.astro makes its sized copies), or null when photos aren't ready.
export const HOMES = [
  { id: 1, deal: 'buy', price: 6850000, town: 'Imus', beds: 3, baths: 2, area: 120, title: 'Corner townhouse near Imus Plaza', img: 'low-angle-perspective-view-of-modern-townhouse.jpg', desc: 'Three-storey corner unit with a gated front, two parking slots and a roof deck. Ten minutes to the plaza and the Cavitex entrance.' },
  { id: 2, deal: 'buy', price: 4200000, town: 'Bacoor', beds: 2, baths: 1, area: 78, title: 'Row house in a quiet Bacoor street', img: 'dfc-1616-a-row-of-connected-townhouses.jpg', desc: 'Two-storey row house with a balcony, freshly repainted, walking distance to the market and a jeepney route to Baclaran.' },
  { id: 3, deal: 'rent', price: 28000, town: 'Dasmariñas', beds: 2, baths: 2, area: 90, title: 'Garden house for rent in Dasmariñas', img: 'craftsman-house-wallingford-flickr-brewbooks.jpg', desc: 'Furnished two-bedroom house with a front garden and covered porch. One year minimum, two months deposit.' },
  { id: 4, deal: 'buy', price: 5350000, town: 'Dasmariñas', beds: 3, baths: 1, area: 96, title: 'Yellow bungalow with a front porch', img: 'suburban-housing-real-estate-2.webp', desc: 'Single-level home on a 150 m² lot, with room to extend at the back. Near schools and the Aguinaldo Highway.' },
  { id: 5, deal: 'rent', price: 18500, town: 'Imus', beds: 2, baths: 1, area: 60, title: 'Two-bedroom unit near Anabu', img: null, desc: 'Second-floor unit in a small walk-up, with its own meter for water and power. Photos are being taken this week.' },
  { id: 6, deal: 'buy', price: 3100000, town: 'Bacoor', beds: 1, baths: 1, area: 42, title: 'Starter home in a gated village', img: null, desc: 'One-bedroom house with a small yard in a gated village with a guard and a clubhouse. Photos are being taken this week.' },
]
