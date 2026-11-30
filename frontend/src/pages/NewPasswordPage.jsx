import { useState } from 'react'
import { Navigate } from 'react-router'
import Button from '../components/Button.jsx'
import FacultyPanel from '../components/FacultyPanel.jsx'
import Field from '../components/Field.jsx'
import LoadingScreen from '../components/LoadingScreen.jsx'
import Notice from '../components/Notice.jsx'
import { homeOf } from '../data/options.js'
import { useAuth } from '../hooks/useAuth.js'
import useSubmit from '../hooks/useSubmit.js'
import { api } from '../services/api.js'

export default function NewPasswordPage() {
  const { status, user, refresh } = useAuth()
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [mismatch, setMismatch] = useState(false)
  const { busy, error, fields, submit } = useSubmit()

  if (status === 'loading') return <LoadingScreen />
  if (!user) return <Navigate to="/faculty" replace />
  if (!user.must_change_password) return <Navigate to={homeOf(user)} replace />

  function handleSubmit(event) {
    event.preventDefault()
    setMismatch(password !== repeat)
    if (password !== repeat) return
    submit(async () => {
      await api.post('/auth/change-password', { new_password: password })
      await refresh()
    })
  }

  return (
    <FacultyPanel title="Choose a new password" note="You need this before you can continue." onSubmit={handleSubmit}>
      {busy && <LoadingScreen message="Saving your new password…" />}
      {error && <Notice tone="bad">{error.message}</Notice>}
      <div className="grid gap-4">
        <Field
          label="New password"
          type="password"
          autoComplete="new-password"
          hint="At least 10 characters"
          value={password}
          error={fields.new_password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <Field
          label="Repeat new password"
          type="password"
          autoComplete="new-password"
          value={repeat}
          error={mismatch ? 'The passwords do not match.' : undefined}
          onChange={(event) => setRepeat(event.target.value)}
        />
      </div>
      <Button type="submit" busy={busy} className="mt-5 w-full">
        Save and continue
      </Button>
    </FacultyPanel>
  )
}
