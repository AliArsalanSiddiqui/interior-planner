import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import HouseSetup from './pages/HouseSetup'
import Designer from './pages/Designer'
import { Privacy, Terms } from './pages/Legal'

function Protected({ children }) {
  const { authed, loading } = useAuth()
  if (loading) return <p className="center-note" role="status">Loading…</p>
  return authed ? children : <Navigate to="/login" replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/privacy" element={<Privacy />} />
      <Route path="/terms" element={<Terms />} />
      <Route path="/" element={<Protected><Dashboard /></Protected>} />
      <Route path="/new" element={<Protected><HouseSetup /></Protected>} />
      <Route path="/design/:id" element={<Protected><Designer /></Protected>} />
      <Route path="/shared/:shareId" element={<Designer shared />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
