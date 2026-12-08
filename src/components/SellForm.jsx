import { useEffect, useRef, useState } from 'react'

// "Sell with us": an owner leaves their details for an agent to call back.
// `about` and `sentBy` live in HomeFinder so "Ask about this home" can fill in the note and
// bring the form back after a send.
export default function SellForm({ about, onAboutChange, nameRef, sentBy, onSent }) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [error, setError] = useState('')
  const [ready, setReady] = useState(false)
  const phoneRef = useRef(null)
  const aboutRef = useRef(null)
  const doneRef = useRef(null)
  const startingAgainRef = useRef(false)

  // Anything typed before the scripts loaded is already in the fields; keep it. Until then the
  // send button stays inactive, so Enter can't send the form as a plain page request.
  useEffect(() => {
    setName(nameRef.current.value)
    setPhone(phoneRef.current.value)
    if (aboutRef.current.value) onAboutChange(aboutRef.current.value)
    setReady(true)
  }, [])

  useEffect(() => {
    if (sentBy) doneRef.current.focus()
    else if (startingAgainRef.current) {
      startingAgainRef.current = false
      nameRef.current.focus()
    }
  }, [sentBy])

  function send(e) {
    e.preventDefault()
    const missing = [
      [name, 'your name', nameRef],
      [phone, 'mobile number', phoneRef],
    ].find(([value]) => !value.trim())
    if (missing) {
      setError(`Please fill in ${missing[1]}.`)
      missing[2].current.focus()
      return
    }
    setError('')
    onSent(name.trim())
  }

  function startAgain() {
    setName('')
    setPhone('')
    onAboutChange('')
    startingAgainRef.current = true
    onSent(null)
  }

  return (
    <section className="sell" id="sell" aria-labelledby="sell-h">
      <div className="sell-text">
        <h2 id="sell-h">Sell or rent out your home</h2>
        <p>Tell us about it and an agent will call within two working days to arrange a visit and photos. No fee unless it sells or rents.</p>
      </div>

      {sentBy ? (
        <div className="sell-done" id="sell-done" tabIndex={-1} ref={doneRef}>
          <h3>Thank you, <span id="sell-name">{sentBy}</span>.</h3>
          <p>An agent would call you within two working days.</p>
          <p className="note">This is a concept site, so nothing was sent.</p>
          <button className="btn btn-ghost" type="button" id="sell-again" onClick={startAgain}>Send another</button>
        </div>
      ) : (
        <form className="sell-form" id="sell-form" noValidate onSubmit={send}>
          <label className="field">
            <span>Your name</span>
            <input name="name" required autoComplete="name" ref={nameRef} value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="field">
            <span>Mobile number</span>
            <input
              name="phone"
              type="tel"
              required
              autoComplete="tel"
              inputMode="tel"
              ref={phoneRef}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </label>
          <label className="field">
            <span>Town</span>
            <select name="town">
              <option>Imus</option>
              <option>Bacoor</option>
              <option>Dasmariñas</option>
              <option>Elsewhere in Cavite</option>
            </select>
          </label>
          <label className="field">
            <span>I want to</span>
            <select name="want">
              <option>Sell</option>
              <option>Rent it out</option>
            </select>
          </label>
          <label className="field field-wide">
            <span>About the home (optional)</span>
            <textarea name="about" rows="4" ref={aboutRef} value={about} onChange={(e) => onAboutChange(e.target.value)} />
          </label>
          <p className="form-error field-wide" id="sell-error" role="alert">{error}</p>
          <div className="field-wide sell-foot">
            <button className="btn" type="submit" disabled={!ready}>Send details</button>
          </div>
        </form>
      )}
    </section>
  )
}
