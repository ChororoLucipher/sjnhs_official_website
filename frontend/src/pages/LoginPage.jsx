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

export default function LoginPage() {
  const { user, notice, logIn } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { busy, error, fields, submit } = useSubmit()

  if (user) return <Navigate to={homeOf(user)} replace />

  function handleSubmit(event) {
    event.preventDefault()
    submit(() => logIn({ email, password }))
  }

  return (
    <FacultyPanel title="Log in" note="For the principal, registrar, advisers and guards" onSubmit={handleSubmit}>
      {busy && <LoadingScreen message="Logging in…" />}
      {!error && notice && <Notice>{notice}</Notice>}
      {error && <Notice tone="bad">{error.message}</Notice>}
      <div className="grid gap-4">
        <Field
          label="Email"
          type="email"
          autoComplete="username"
          value={email}
          error={fields.email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <Field
          label="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          error={fields.password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </div>
      <Button type="submit" busy={busy} className="mt-5 w-full">
        Log in
      </Button>
      <p className="mt-3.5 text-sm text-school-lilac">Forgot your password? Please ask the principal to reset it.</p>
    </FacultyPanel>
  )
}
