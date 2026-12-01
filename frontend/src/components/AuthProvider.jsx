import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AuthContext } from '../hooks/useAuth.js'
import { api, setSessionEndHandler } from '../services/api.js'

const loggedOut = { status: 'out', user: null, schoolYear: null, section: null, notice: null }

export default function AuthProvider({ children }) {
  const [session, setSession] = useState({ ...loggedOut, status: 'loading' })

  // The login form can be used before the first session check ends, so a late check must not undo a login.
  const checking = useRef(true)

  const refresh = useCallback(async () => {
    try {
      const { user, school_year: schoolYear, section } = await api.get('/auth/me')
      setSession({ status: 'in', user, schoolYear, section })
      return user
    } catch (error) {
      setSession(error.status === 401 ? loggedOut : { ...loggedOut, status: 'error' })
      return null
    }
  }, [])

  useEffect(() => {
    setSessionEndHandler((notice) => setSession({ ...loggedOut, notice }))
    api.get('/auth/me').then(
      ({ user, school_year: schoolYear, section }) =>
        checking.current && setSession({ status: 'in', user, schoolYear, section }),
      (error) => checking.current && setSession(error.status === 401 ? loggedOut : { ...loggedOut, status: 'error' }),
    )
  }, [])

  const value = useMemo(
    () => ({
      ...session,
      refresh,
      async logIn(credentials) {
        checking.current = false
        setSession((current) => (current.status === 'loading' ? loggedOut : current))
        const { user, school_year: schoolYear, section } = await api.post('/auth/login', credentials)
        setSession({ status: 'in', user, schoolYear, section })
        return user
      },
      async logOut() {
        await api.post('/auth/logout')
        setSession(loggedOut)
      },
      // Clears the screen at once. The login also ends by itself on the server.
      endIdle() {
        setSession({ ...loggedOut, notice: 'You were logged out after 30 minutes without use. Please log in again.' })
        api.post('/auth/logout').catch(() => {})
      },
    }),
    [session, refresh],
  )

  return <AuthContext value={value}>{children}</AuthContext>
}
