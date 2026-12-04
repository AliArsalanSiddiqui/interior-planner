import { Link } from 'react-router-dom'
import { APP_NAME, CONTACT_EMAIL } from '../config'

function Shell({ title, children }) {
  return (
    <main className="page narrow legal">
      <Link className="btn ghost small" to="/">← Back to {APP_NAME}</Link>
      <h1>{title}</h1>
      <p className="muted small">Last updated: {new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}</p>
      {children}
    </main>
  )
}

export function Privacy() {
  return (
    <Shell title="Privacy policy">
      <p>{APP_NAME} is a free tool for planning room layouts and furniture. This page explains what information it keeps and why.</p>
      <h2>What we store</h2>
      <ul>
        <li><strong>Your account:</strong> your email address (and your name and profile picture if you sign in with Google). It is used only to sign you in and keep your designs.</li>
        <li><strong>Your designs:</strong> the rooms, sizes, furniture and colours you create, plus a small preview picture of each design.</li>
        <li><strong>Guest mode:</strong> designs made as a guest stay in your own browser and are never sent to us.</li>
      </ul>
      <h2>What we do not do</h2>
      <ul>
        <li>We do not sell your information, show advertising, or share it with other companies for marketing.</li>
        <li>We only ask Google for your basic profile (name, email, picture).</li>
      </ul>
      <h2>Sharing</h2>
      <p>A design is private until you press Share. Anyone who has the share link can then view (not edit) that design. You can stop sharing at any time.</p>
      <h2>Where it is kept</h2>
      <p>Accounts and designs are stored with Supabase, a database and sign-in service. The website itself is delivered by a hosting provider.</p>
      <h2>Deleting your data</h2>
      <p>You can delete any design from your dashboard. To delete your account and everything saved with it, {CONTACT_EMAIL ? <>write to <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a></> : 'contact the person who runs this site'}.</p>
    </Shell>
  )
}

export function Terms() {
  return (
    <Shell title="Terms of use">
      <p>By using {APP_NAME} you agree to these simple terms.</p>
      <ul>
        <li>{APP_NAME} is provided free of charge, as is, for planning and inspiration. Furniture sizes and sunlight are approximate, so check real measurements before you buy anything.</li>
        <li>You own the designs you create. Please do not upload or share anything unlawful or harmful.</li>
        <li>We may change or stop the service, and we may remove accounts that misuse it.</li>
        <li>We do our best to keep your designs safe, but we cannot guarantee they will never be lost, so export a picture of anything important.</li>
      </ul>
      <p>Questions? {CONTACT_EMAIL ? <>Write to <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. </> : null}See also the <Link to="/privacy">privacy policy</Link>.</p>
    </Shell>
  )
}
