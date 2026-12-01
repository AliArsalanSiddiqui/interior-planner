import { createContext, useContext, useEffect, useState } from 'react'
import { cloudEnabled, supabase } from './lib/supabase'

const Ctx = createContext(null)
export const useAuth = () => useContext(Ctx)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(cloudEnabled)
  const [guest, setGuest] = useState(() => localStorage.getItem('planner:guest') === '1')

  useEffect(() => {
    if (!cloudEnabled) return
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  const user = session?.user ?? null
  const value = {
    user,
    loading,
    cloud: cloudEnabled,
    authed: Boolean(user) || guest,
    isGuest: !user && guest,
    signIn: (email, password) => supabase.auth.signInWithPassword({ email, password }),
    signUp: (email, password) => supabase.auth.signUp({ email, password }),
    signInGoogle: () => supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } }),
    continueGuest: () => {
      localStorage.setItem('planner:guest', '1')
      setGuest(true)
    },
    signOut: async () => {
      if (session) await supabase.auth.signOut()
      localStorage.removeItem('planner:guest')
      setGuest(false)
    },
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
