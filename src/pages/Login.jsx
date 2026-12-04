import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth'
import { Link } from 'react-router-dom'
import { CONTACT_EMAIL } from '../config'
import RoomIllustration from '../components/RoomIllustration'

export default function Login() {
  const { authed, cloud, signIn, signUp, signInGoogle, continueGuest } = useAuth()
  const nav = useNavigate()
  const [mode, setMode] = useState('in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  if (authed) return <Navigate to="/" replace />

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true); setMsg('')
    const { data, error } = await (mode === 'in' ? signIn(email, password) : signUp(email, password))
    setBusy(false)
    if (error) return setMsg(error.message)
    if (mode === 'up' && !data.session) setMsg('Account created. Check your email to confirm, then sign in.')
    else nav('/')
  }

  return (
    <main className="login">
      <section className="login-hero">
        <div className="hero-copy">
          <span className="eyebrow">Free room &amp; furniture planner</span>
          <h1>Design your home before you buy a single chair.</h1>
          <p>Add your rooms, enter real sizes in metres or feet, then arrange furniture in 3D and see if it all fits.</p>
          <ul className="hero-points">
            <li>Rotate every room 360° in 3D</li>
            <li>Metric or feet &amp; inches</li>
            <li>Save designs and share a link</li>
          </ul>
        </div>
        <RoomIllustration className="hero-art" />
      </section>
      <section className="login-side">
        <div className="login-card">
          <h2>Welcome</h2>
          <p className="muted">Sign in to keep your designs, or try it as a guest.</p>
          {cloud ? (
            <>
              <div className="segmented full" role="tablist" aria-label="Sign in or sign up">
                <button role="tab" aria-selected={mode === 'in'} className={mode === 'in' ? 'on' : ''} onClick={() => setMode('in')}>Sign in</button>
                <button role="tab" aria-selected={mode === 'up'} className={mode === 'up' ? 'on' : ''} onClick={() => setMode('up')}>Create account</button>
              </div>
              <form onSubmit={submit}>
                <label className="field stack"><span>Email</span>
                  <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                </label>
                <label className="field stack"><span>Password</span>
                  <input type="password" required minLength={6} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} />
                </label>
                <button className="btn primary wide" disabled={busy}>{busy ? 'Please wait…' : mode === 'in' ? 'Sign in' : 'Create account'}</button>
              </form>
              <button className="btn wide" onClick={signInGoogle}>Continue with Google</button>
              <p className="divider"><span>or</span></p>
            </>
          ) : (
            <p className="notice">Demo mode: cloud sign-in is not set up, so designs are saved only in this browser.</p>
          )}
          <button className={'btn wide' + (cloud ? '' : ' primary')} onClick={() => { continueGuest(); nav('/') }}>Continue as guest</button>
          {msg && <p className="error" role="alert">{msg}</p>}
          <p className="legal-links muted small">By continuing you agree to the <Link to="/terms">Terms</Link> and <Link to="/privacy">Privacy policy</Link>. <a href={`mailto:${CONTACT_EMAIL}`}>Contact</a></p>
        </div>
      </section>
    </main>
  )
}
