import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth'
import { getApi } from '../lib/api'
import AppHeader from '../components/AppHeader'
import Icon from '../components/Icon'
import RoomIllustration from '../components/RoomIllustration'

export default function Dashboard() {
  const { user } = useAuth()
  const [designs, setDesigns] = useState(null)
  const [error, setError] = useState('')

  const load = () => getApi(user).list().then(setDesigns).catch((e) => setError(e.message))
  useEffect(() => { load() }, [user]) // eslint-disable-line

  const remove = async (d) => {
    if (!window.confirm(`Delete "${d.name}"? This cannot be undone.`)) return
    await getApi(user).remove(d.id)
    load()
  }

  const latest = designs?.[0]
  return (
    <>
      <AppHeader />
      <main className="page">
        <header className="page-head">
          <span className="eyebrow">{latest ? 'Welcome back' : 'Welcome'}</span>
          <h1>{latest ? 'Pick up where you left off' : "Let's design your first home"}</h1>
        </header>
        {error && <p className="error" role="alert">{error}</p>}
        {designs === null ? <p role="status" className="muted">Loading your designs…</p> : (
          <>
            <section className="actions" aria-label="Start">
              {latest ? (
                <>
                  <Link className="action-card primary" to={`/design/${latest.id}`}>
                    <span className="ac-icon"><Icon name="pencil" size={22} /></span>
                    <strong>Continue designing</strong>
                    <span>Open "{latest.name}"</span>
                  </Link>
                  <Link className="action-card" to="/new">
                    <span className="ac-icon"><Icon name="plus" size={22} /></span>
                    <strong>Start a new design</strong>
                    <span>Choose rooms and sizes for another house</span>
                  </Link>
                </>
              ) : (
                <Link className="action-card primary wide-card" to="/new">
                  <span className="ac-icon"><Icon name="plus" size={22} /></span>
                  <strong>Start designing</strong>
                  <span>Choose your rooms, set their sizes, then place furniture in 3D</span>
                </Link>
              )}
            </section>

            <h2 className="section-title">My designs</h2>
            {designs.length === 0 ? (
              <div className="empty">
                <RoomIllustration className="empty-art" />
                <p className="muted">Nothing saved yet. Your designs will show up here with a preview.</p>
              </div>
            ) : (
              <ul className="grid">
                {designs.map((d) => (
                  <li key={d.id} className="card">
                    <Link to={`/design/${d.id}`} className="thumb-link" aria-label={`Open ${d.name}`}>
                      {d.thumbnail ? <img src={d.thumbnail} alt={`Preview of ${d.name}`} /> : <div className="thumb-empty" aria-hidden="true"><Icon name="home" size={36} /></div>}
                    </Link>
                    <div className="card-body">
                      <div className="card-title"><strong>{d.name}</strong>{d.is_shared && <span className="badge">Shared</span>}</div>
                      <span className="muted">{d.data?.rooms?.length || 0} rooms · edited {new Date(d.updated_at).toLocaleDateString()}</span>
                      <div className="row wrap">
                        <Link className="btn small primary" to={`/design/${d.id}`}><Icon name="pencil" size={15} />Open</Link>
                        <Link className="btn small" to={`/design/${d.id}?view=1`}><Icon name="eye" size={15} />View only</Link>
                        <button className="btn small icon-only danger" onClick={() => remove(d)} aria-label={`Delete ${d.name}`}><Icon name="trash" size={15} /></button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </main>
    </>
  )
}
