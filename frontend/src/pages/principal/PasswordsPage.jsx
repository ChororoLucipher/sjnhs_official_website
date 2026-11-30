import { useState } from 'react'
import Button from '../../components/Button.jsx'
import Card from '../../components/Card.jsx'
import DataTable from '../../components/DataTable.jsx'
import Field from '../../components/Field.jsx'
import LoadState from '../../components/LoadState.jsx'
import Notice from '../../components/Notice.jsx'
import PageTitle from '../../components/PageTitle.jsx'
import Tag from '../../components/Tag.jsx'
import { roleLabels, userStatus } from '../../data/options.js'
import useLoad from '../../hooks/useLoad.js'
import useSubmit from '../../hooks/useSubmit.js'
import { api } from '../../services/api.js'

const fullName = (user) => `${user.first_name} ${user.last_name}`

function ResetForm({ user, onDone }) {
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [mismatch, setMismatch] = useState(false)
  const { busy, error, fields, submit } = useSubmit()

  function handleSubmit(event) {
    event.preventDefault()
    setMismatch(password !== repeat)
    if (password !== repeat) return
    submit(async () => {
      await api.post(`/users/${user.id}/reset-password`, { temporary_password: password })
      onDone(`Password reset for ${fullName(user)}. Give them the temporary password privately.`)
    })
  }

  return (
    <Card title={`Reset for ${fullName(user)}`}>
      <Notice>This logs the user out everywhere. They must choose a new password at the next login.</Notice>
      <form onSubmit={handleSubmit} noValidate className="grid gap-4">
        {error && <Notice tone="bad">{error.message}</Notice>}
        <Field
          label="Temporary password"
          type="password"
          autoComplete="new-password"
          hint="At least 10 characters"
          value={password}
          error={fields.temporary_password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <Field
          label="Repeat password"
          type="password"
          autoComplete="new-password"
          value={repeat}
          error={mismatch ? 'The passwords do not match.' : undefined}
          onChange={(event) => setRepeat(event.target.value)}
        />
        <Button type="submit" busy={busy}>
          Reset password
        </Button>
      </form>
    </Card>
  )
}

export default function PasswordsPage() {
  const load = useLoad('/users')
  const [text, setText] = useState('')
  const [role, setRole] = useState('')
  const [chosen, setChosen] = useState(null)
  const [notice, setNotice] = useState(null)

  function done(message) {
    setNotice(message)
    setChosen(null)
    load.reload()
  }
  function choose(user) {
    setNotice(null)
    setChosen(user)
  }

  return (
    <>
      <PageTitle title="Reset passwords" note="Only the principal can reset a password" />
      {notice && <Notice tone="good">{notice}</Notice>}
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
        <Card title="Users">
          <div className="mb-3 grid gap-2.5 sm:grid-cols-[2fr_1fr]">
            <Field label="Search name or email" type="search" value={text} onChange={(event) => setText(event.target.value)} />
            <Field
              label="Role"
              value={role}
              onChange={(event) => setRole(event.target.value)}
              options={[
                { value: '', label: 'All roles' },
                { value: 'registrar', label: 'Registrar' },
                { value: 'adviser', label: 'Adviser' },
                { value: 'guard', label: 'Guard' },
              ]}
            />
          </div>
          <LoadState load={load}>
            {(users) => (
              <DataTable
                rows={users.filter(
                  (user) =>
                    (!role || user.role === role) &&
                    `${fullName(user)} ${user.email}`.toLowerCase().includes(text.trim().toLowerCase()),
                )}
                empty="No users match."
                columns={[
                  { label: 'Name', render: fullName },
                  { label: 'Role', render: (user) => roleLabels[user.role] },
                  { label: 'Status', render: (user) => <Tag tone={userStatus(user).tone}>{userStatus(user).label}</Tag> },
                  {
                    label: 'Actions',
                    hideLabel: true,
                    render: (user) => (
                      <Button size="small" look={chosen?.id === user.id ? 'main' : 'plain'} onClick={() => choose(user)}>
                        {chosen?.id === user.id ? 'Selected' : 'Reset'}
                      </Button>
                    ),
                  },
                ]}
              />
            )}
          </LoadState>
        </Card>
        {chosen && <ResetForm key={chosen.id} user={chosen} onDone={done} />}
      </div>
    </>
  )
}
