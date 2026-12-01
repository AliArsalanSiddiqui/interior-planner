import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth'
import Icon from './Icon'

export default function AppHeader() {
  const { user, isGuest, signOut } = useAuth()
  const nav = useNavigate()
  return (
    <header className="app-header">
      <Link to="/" className="brand"><span className="brand-mark"><Icon name="home" size={18} /></span>Room Planner</Link>
      <div className="header-right">
        <span className="who">{user ? user.email : isGuest ? 'Guest · saved in this browser' : ''}</span>
        <button className="btn ghost small" onClick={async () => { await signOut(); nav('/login') }}><Icon name="logout" size={16} />Sign out</button>
      </div>
    </header>
  )
}
