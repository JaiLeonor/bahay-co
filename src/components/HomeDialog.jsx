import { useEffect } from 'react'
import { factsText, priceText } from '../lib/format.js'

// The photo's shown width, for picking a copy: the window less its 16 px margins when it's one
// column, else its 1.2fr share of 920 px.
const SIZES = '(max-width: 860px) calc(100vw - 32px), 502px'

// The details window for one listing: a native modal <dialog>. Esc closes it and closedby="any"
// lets a click outside close it. HomeFinder puts focus back on the listing that opened it.
// `photo`: the listing photo's sized copies (see HomeFinder), or null when it has none.
export default function HomeDialog({ home, photo, dialogRef, onClosed, onAsk }) {
  // Safari doesn't support closedby yet: there, a left click or tap that starts and ends outside
  // the box closes it. It closes on the click, not on pointerup, so the click is used up on the
  // window and a tap over another listing doesn't open that one too. (Checking the pointer
  // position, not the click target, so clicks on the window's own padding don't close it.)
  useEffect(() => {
    const dialog = dialogRef.current
    if ('closedBy' in HTMLDialogElement.prototype) return
    const outside = (e) => {
      const r = dialog.getBoundingClientRect()
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
    }
    let pressedOutside = false
    const onDown = (e) => {
      pressedOutside = e.button === 0 && outside(e)
    }
    const onClick = (e) => {
      if (pressedOutside && outside(e)) dialog.close()
      pressedOutside = false
    }
    dialog.addEventListener('pointerdown', onDown)
    dialog.addEventListener('click', onClick)
    return () => {
      dialog.removeEventListener('pointerdown', onDown)
      dialog.removeEventListener('click', onClick)
    }
  }, [dialogRef])

  function ask() {
    onAsk(home)
    dialogRef.current.close()
  }

  return (
    <dialog className="home-dialog" id="home-dialog" aria-labelledby="dlg-title" closedby="any" ref={dialogRef} onClose={onClosed}>
      {home && (
        <>
          <div className="dlg-pic" id="dlg-pic">
            {photo ? (
              <img src={photo.src} srcSet={photo.srcSet} sizes={SIZES} width={photo.width} height={photo.height} alt={home.title} />
            ) : (
              'Photos coming soon'
            )}
          </div>
          <div className="dlg-body">
            <p className="dlg-price" id="dlg-price">{`${priceText(home)} · ${home.deal === 'rent' ? 'for rent' : 'for sale'}`}</p>
            <h1 id="dlg-title">{home.title}</h1>
            <p id="dlg-facts">{factsText(home)}</p>
            <p id="dlg-desc">{home.desc}</p>
            <p className="note">Sample listing for this concept site.</p>
            <div className="dlg-actions">
              <button className="btn btn-ghost" type="button" id="dlg-close" onClick={() => dialogRef.current.close()}>Close</button>
              <a className="btn" href="#sell" id="dlg-ask" onClick={ask}>Ask about this home</a>
            </div>
          </div>
        </>
      )}
    </dialog>
  )
}
