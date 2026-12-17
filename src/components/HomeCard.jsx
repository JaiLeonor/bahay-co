import { factsText, priceText } from '../lib/format.js'

// The photo's shown width, for picking a copy: one column up to about 733 px (the screen less its
// margins), then two columns (under half the screen), then 320-433 px cards. Never less than shown.
const SIZES = '(max-width: 733px) 100vw, (max-width: 1103px) 50vw, 440px'

// One listing in the results. The first few load their photo straight away; the rest wait
// until they're scrolled near. The first one's photo is likely the biggest thing on a phone's
// first screen, so it's fetched ahead of everything else (`priority`).
export default function HomeCard({ home, photo, eager, priority, onOpen }) {
  return (
    <li className="card">
      <button type="button" aria-haspopup="dialog" onClick={(e) => onOpen(home, e.currentTarget)}>
        {photo ? (
          <div className="ph">
            <img
              src={photo.src}
              srcSet={photo.srcSet}
              sizes={SIZES}
              width={photo.width}
              height={photo.height}
              alt=""
              loading={eager ? undefined : 'lazy'}
              fetchPriority={priority ? 'high' : undefined}
              decoding="async"
            />
          </div>
        ) : (
          <div className="ph ph-none">Photos coming soon</div>
        )}
        {/* The title names the card (and is in the built HTML for search engines), so the photo's
            alt is empty: a screen reader would otherwise say the title twice. */}
        <div className="info">
          <span className="card-title">{home.title}</span>
          <span className="price-line">
            <span className="price">{priceText(home)}</span>
            <span className="deal-tag">{home.deal === 'rent' ? 'For rent' : 'For sale'}</span>
          </span>
          <span className="facts">{factsText(home)}</span>
        </div>
      </button>
    </li>
  )
}
