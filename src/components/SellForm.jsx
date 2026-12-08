import { useEffect, useRef, useState } from 'react'

const PHONE_MESSAGE = 'Please enter a mobile number, like 0917 123 4567.'

const TOWNS = ['Imus', 'Bacoor', 'Dasmariñas', 'Elsewhere in Cavite']
const OWNER_WANTS = ['Sell', 'Rent it out']
// What "Ask about this home" picks, by the listing's deal.
export const BUYER_WANTS = { buy: 'Buy this home', rent: 'Rent this home' }
export const SELL_DEFAULTS = { town: TOWNS[0], want: OWNER_WANTS[0] }

// "Sell with us": an owner leaves their details for an agent to call back; with "Buy this home"
// or "Rent this home" chosen it's an enquiry about a listing instead, worded to match.
// `about`, `town`, `want` and `sentBy` live in HomeFinder so "Ask about this home" can fill them
// in and bring the form back after a send.
export default function SellForm({ about, onAboutChange, town, onTownChange, want, onWantChange, nameRef, sentBy, onSent }) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [error, setError] = useState('')
  const [badField, setBadField] = useState(null)
  // Counts failed sends, so the same message twice is a new node and is announced again.
  const [tries, setTries] = useState(0)
  const [ready, setReady] = useState(false)
  const phoneRef = useRef(null)
  const townRef = useRef(null)
  const wantRef = useRef(null)
  const aboutRef = useRef(null)
  const doneRef = useRef(null)
  const startingAgainRef = useRef(false)
  const enquiry = Object.values(BUYER_WANTS).includes(want)

  // Anything typed or picked before the scripts loaded is already in the fields; keep it. Until
  // then the send button stays inactive, so Enter can't send the form as a plain page request.
  useEffect(() => {
    setName(nameRef.current.value)
    setPhone(phoneRef.current.value)
    onTownChange(townRef.current.value)
    onWantChange(wantRef.current.value)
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

  function edit(setValue) {
    return (e) => {
      setValue(e.target.value)
      setError('')
      setBadField(null)
    }
  }

  function fail(field, message, ref) {
    setError(message)
    setBadField(field)
    setTries((n) => n + 1)
    ref.current.focus()
  }

  function send(e) {
    e.preventDefault()
    const missing = [
      ['name', name, 'your name', nameRef],
      ['phone', phone, 'your mobile number', phoneRef],
    ].find(([, value]) => !value.trim())
    if (missing) return fail(missing[0], `Please fill in ${missing[2]}.`, missing[3])
    const digits = phone.replace(/[\s().-]/g, '')
    if (!/^\+?\d{10,13}$/.test(digits)) return fail('phone', PHONE_MESSAGE, phoneRef)
    setError('')
    setBadField(null)
    onSent(name.trim())
  }

  function startAgain() {
    setName('')
    setPhone('')
    onTownChange(SELL_DEFAULTS.town)
    onWantChange(SELL_DEFAULTS.want)
    onAboutChange('')
    startingAgainRef.current = true
    onSent(null)
  }

  const errorProps = (field) => ({
    'aria-invalid': badField === field,
    'aria-describedby': badField === field ? 'sell-error' : undefined,
  })

  return (
    <section className="sell" id="sell" aria-labelledby="sell-h">
      <div className="sell-text">
        {enquiry ? (
          <>
            <h2 id="sell-h">Ask about a home</h2>
            <p>Leave your details and an agent will call within two working days to arrange a viewing.</p>
          </>
        ) : (
          <>
            <h2 id="sell-h">Sell or rent out your home</h2>
            <p>Tell us about it and an agent will call within two working days to arrange a visit and photos. No fee unless it sells or rents.</p>
          </>
        )}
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
            <input name="name" required autoComplete="name" ref={nameRef} value={name} onChange={edit(setName)} {...errorProps('name')} />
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
              onChange={edit(setPhone)}
              {...errorProps('phone')}
            />
          </label>
          <label className="field">
            <span>Town</span>
            {/* Explicit values: a page translator rewrites the option text, not the value. */}
            <select name="town" ref={townRef} value={town} onChange={(e) => onTownChange(e.target.value)}>
              {TOWNS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </label>
          <label className="field">
            <span>I want to</span>
            <select name="want" ref={wantRef} value={want} onChange={(e) => onWantChange(e.target.value)}>
              {[...OWNER_WANTS, ...Object.values(BUYER_WANTS)].map((w) => <option key={w} value={w}>{w}</option>)}
            </select>
          </label>
          <label className="field field-wide">
            <span>About the home (optional)</span>
            <textarea name="about" rows="4" ref={aboutRef} value={about} onChange={(e) => onAboutChange(e.target.value)} />
          </label>
          <p className="form-error field-wide" id="sell-error" role="alert">{error && <span key={tries}>{error}</span>}</p>
          <div className="field-wide sell-foot">
            <noscript><p className="note">Sending your property details needs JavaScript turned on.</p></noscript>
            <button className="btn" type="submit" disabled={!ready}>Send details</button>
          </div>
        </form>
      )}
    </section>
  )
}
