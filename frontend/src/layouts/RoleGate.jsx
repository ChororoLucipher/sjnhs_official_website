import { useLayoutEffect } from 'react'
import { Navigate } from 'react-router'
import Button from '../components/Button.jsx'
import LoadingScreen from '../components/LoadingScreen.jsx'
import Notice from '../components/Notice.jsx'
import { homeOf } from '../data/options.js'
import { useAuth } from '../hooks/useAuth.js'

// Shows its content only to a logged-in user with the given role.
export default function RoleGate({ role, children }) {
  const { status, user } = useAuth()

  // The public pages scale text with the window. The system uses a fixed, readable size.
  useLayoutEffect(() => {
    const root = document.documentElement
    root.style.fontSize = '16px'
    return () => {
      root.style.fontSize = ''
    }
  }, [])

  if (status === 'loading') return <LoadingScreen />
  if (status === 'error') {
    return (
      <div className="p-8">
        <Notice tone="bad">The system cannot be reached. Please try again later.</Notice>
        <Button onClick={() => window.location.reload()}>Try again</Button>
      </div>
    )
  }
  if (!user) return <Navigate to="/faculty" replace />
  if (user.role !== role || user.must_change_password) return <Navigate to={homeOf(user)} replace />
  return children
}
