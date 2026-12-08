import { useEffect } from 'react'
import { factsText, priceText } from '../lib/format.js'

// The details window for one listing: a native modal <dialog>. Esc closes it, closedby="any"
// lets a click outside close it, and the browser returns focus to the listing that opened it.
export default function HomeDialog({ home, dialogRef, onClosed, onAsk }) {
  // Safari doesn't support closedby yet: there, close on a press and release outside the box.
  // (Checking the pointer position, not the click target, so clicks on the window's own
  // padding don't close it.)
  useEffect(() => {
    const dialog = dialogRef.current
    if ('closedBy' in HTMLDialogElement.prototype) return
    const outside = (e) => {
      const r = dialog.getBoundingClientRect()
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
    }
    let pressedOutside = false
    const onDown = (e) => {
      pressedOutside = outside(e)
    }
    const onUp = (e) => {
      if (pressedOutside && outside(e)) dialog.close()
    }
    dialog.addEventListener('pointerdown', onDown)
    dialog.addEventListener('pointerup', onUp)
    return () => {
      dialog.removeEventListener('pointerdown', onDown)
      dialog.removeEventListener('pointerup', onUp)
    }
  }, [dialogRef])

  function ask() {
    dialogRef.current.close()
    onAsk(home)
  }

  return (
    <dialog className="home-dialog" id="home-dialog" aria-labelledby="dlg-title" closedby="any" ref={dialogRef} onClose={onClosed}>
      {home && (
        <>
          <div className="dlg-pic" id="dlg-pic">
            {home.img ? <img src={`/img/${home.img}`} width={home.w} height={home.h} alt={home.title} /> : 'Photos coming soon'}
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
