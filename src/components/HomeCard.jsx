import { factsText, priceText } from '../lib/format.js'

// One listing in the results. The first few load their photo straight away; the rest wait
// until they're scrolled near.
export default function HomeCard({ home, eager, onOpen }) {
  return (
    <li className="card">
      <button type="button" aria-haspopup="dialog" onClick={(e) => onOpen(home, e.currentTarget)}>
        {home.img ? (
          <div className="ph">
            <img
              src={`/img/${home.img}`}
              width={home.w}
              height={home.h}
              alt={home.title}
              loading={eager ? undefined : 'lazy'}
              decoding="async"
            />
          </div>
        ) : (
          <div className="ph ph-none">Photos coming soon</div>
        )}
        <div className="info">
          <span className="deal-tag">{home.deal === 'rent' ? 'For rent' : 'For sale'}</span>
          <span className="price">{priceText(home)}</span>
          <span className="facts">{factsText(home)}</span>
        </div>
      </button>
    </li>
  )
}
