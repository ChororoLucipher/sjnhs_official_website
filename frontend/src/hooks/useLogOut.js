import { useNavigate } from 'react-router'
import { useAuth } from './useAuth.js'
import useSubmit from './useSubmit.js'

// Logs out, then opens the login page. Keeps its busy state and error.
export default function useLogOut() {
  const { logOut } = useAuth()
  const navigate = useNavigate()
  const { busy, error, submit } = useSubmit()

  const handleLogOut = () =>
    submit(async () => {
      await logOut()
      navigate('/faculty')
    })

  return { busy, error, logOut: handleLogOut }
}
