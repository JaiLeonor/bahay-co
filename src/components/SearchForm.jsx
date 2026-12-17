export const NO_FILTERS = { deal: 'all', town: 'all', beds: '0' }

const DEALS = [
  ['all', 'All'],
  ['buy', 'Buy'],
  ['rent', 'Rent'],
]

// The listing filters. Results update as soon as a choice changes; there's no search button.
export default function SearchForm({ formRef, filters, onChange, firstDealRef }) {
  const update = (field) => (e) => onChange({ ...filters, [field]: e.target.value })

  return (
    <form className="search" id="search" role="search" aria-label="Search homes" ref={formRef}>
      <fieldset className="deal">
        <legend className="sr-only">Buy or rent</legend>
        {DEALS.map(([value, text], i) => (
          <label key={value}>
            <input
              type="radio"
              name="deal"
              value={value}
              checked={filters.deal === value}
              onChange={update('deal')}
              ref={i === 0 ? firstDealRef : undefined}
            />
            <span>{text}</span>
          </label>
        ))}
      </fieldset>
      <label className="field">
        <span>Town</span>
        <select name="town" value={filters.town} onChange={update('town')}>
          <option value="all">Imus, Bacoor, Dasmariñas</option>
          {/* Explicit values: a page translator rewrites the option text, not the value. */}
          <option value="Imus">Imus</option>
          <option value="Bacoor">Bacoor</option>
          <option value="Dasmariñas">Dasmariñas</option>
        </select>
      </label>
      <label className="field">
        <span>Bedrooms</span>
        <select name="beds" value={filters.beds} onChange={update('beds')}>
          <option value="0">Any</option>
          <option value="2">2 or more</option>
          <option value="3">3 or more</option>
        </select>
      </label>
    </form>
  )
}
