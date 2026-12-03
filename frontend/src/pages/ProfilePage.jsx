import { useState } from 'react'
import Button from '../components/Button.jsx'
import Card from '../components/Card.jsx'
import Field from '../components/Field.jsx'
import Notice from '../components/Notice.jsx'
import PageTitle from '../components/PageTitle.jsx'
import { roleLabels } from '../data/options.js'
import { useAuth } from '../hooks/useAuth.js'
import useSubmit from '../hooks/useSubmit.js'
import { api } from '../services/api.js'

// For the registrar and advisers. Only the name can be changed here.
export default function ProfilePage() {
  const { user, refresh } = useAuth()
  const [values, setValues] = useState({ first_name: user.first_name, last_name: user.last_name })
  const [saved, setSaved] = useState(false)
  const { busy, error, fields, submit } = useSubmit()
  const changed = values.first_name.trim() !== user.first_name || values.last_name.trim() !== user.last_name

  const bind = (name) => ({
    value: values[name],
    error: fields[name],
    onChange: (event) => {
      setSaved(false)
      setValues({ ...values, [name]: event.target.value })
    },
  })

  function handleSubmit(event) {
    event.preventDefault()
    submit(async () => {
      await api.patch('/auth/profile', values)
      await refresh()
      setSaved(true)
    })
  }

  return (
    <>
      <PageTitle title="Update profile" note={roleLabels[user.role]} />
      {saved && <Notice tone="good">Your name was updated.</Notice>}
      <Card className="max-w-2xl">
        <form onSubmit={handleSubmit} noValidate>
          {error && <Notice tone="bad">{error.message}</Notice>}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="First name" maxLength={80} autoComplete="given-name" {...bind('first_name')} />
            <Field label="Last name" maxLength={80} autoComplete="family-name" {...bind('last_name')} />
            <Field
              label="Email"
              type="email"
              value={user.email}
              disabled
              readOnly
              hint="You cannot change your email. It is what you log in with."
              className="sm:col-span-2"
            />
          </div>
          <div className="mt-4 rounded-md border-l-4 border-school-gold bg-school-mist px-4 py-3 text-[0.9375rem]">
            <b className="font-semibold">Password</b>
            <p className="text-school-lilac">You cannot change your password here. If you forget it, ask the principal to reset it.</p>
          </div>
          <Button type="submit" busy={busy} disabled={!changed || busy} className="mt-5">
            Save name
          </Button>
        </form>
      </Card>
    </>
  )
}
