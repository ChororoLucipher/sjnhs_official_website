import { useState } from 'react'
import Button from './Button.jsx'
import Card from './Card.jsx'
import DataTable from './DataTable.jsx'
import Field from './Field.jsx'
import LoadState from './LoadState.jsx'
import Notice from './Notice.jsx'
import PageTitle from './PageTitle.jsx'
import Tag from './Tag.jsx'
import { userStatus } from '../data/options.js'
import useLoad from '../hooks/useLoad.js'
import useSubmit from '../hooks/useSubmit.js'
import { api } from '../services/api.js'

const blank = { first_name: '', last_name: '', email: '', temporary_password: '' }

// Creates, lists, activates and deactivates accounts of one kind, such as advisers or guards.
export default function StaffAccounts({ title, word, path, extraColumns = [] }) {
  const load = useLoad(path)
  const [values, setValues] = useState(blank)
  const [notice, setNotice] = useState(null)
  const [changingId, setChangingId] = useState(null)
  const create = useSubmit()
  const change = useSubmit()

  const bind = (name) => ({
    value: values[name],
    error: create.fields[name],
    onChange: (event) => setValues({ ...values, [name]: event.target.value }),
  })

  function handleCreate(event) {
    event.preventDefault()
    setNotice(null)
    create.submit(async () => {
      const account = await api.post(path, values)
      setNotice(`Account created for ${account.first_name} ${account.last_name}. Give them the temporary password privately.`)
      setValues(blank)
      load.reload()
    })
  }

  function setActive(account) {
    if (change.busy) return
    setChangingId(account.id)
    change.submit(async () => {
      await api.patch(`${path}/${account.id}`, { is_active: !account.is_active })
      load.reload()
    })
  }

  return (
    <>
      <PageTitle title={title} note="Create accounts and manage access" />
      {notice && <Notice tone="good">{notice}</Notice>}
      {change.error && <Notice tone="bad">{change.error.message}</Notice>}
      <Card title="Accounts" className="mb-5">
        <LoadState load={load}>
          {(accounts) => (
            <DataTable
              rows={accounts}
              empty={`No ${title.toLowerCase()} yet.`}
              columns={[
                { label: 'Name', render: (a) => `${a.first_name} ${a.last_name}` },
                { label: 'Email', render: (a) => a.email },
                ...extraColumns,
                { label: 'Status', render: (a) => <Tag tone={userStatus(a).tone}>{userStatus(a).label}</Tag> },
                {
                  label: 'Actions',
                  hideLabel: true,
                  render: (a) => (
                    <Button look="plain" size="small" busy={change.busy && changingId === a.id} onClick={() => setActive(a)}>
                      {a.is_active ? 'Deactivate' : 'Activate'}
                    </Button>
                  ),
                },
              ]}
            />
          )}
        </LoadState>
        <p className="mt-2 text-sm text-school-lilac">Forgotten passwords are reset by the principal.</p>
      </Card>
      <Card title={`New ${word}`}>
        <form onSubmit={handleCreate} noValidate>
          {create.error && <Notice tone="bad">{create.error.message}</Notice>}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="First name" {...bind('first_name')} />
            <Field label="Last name" {...bind('last_name')} />
            <Field label="Email" type="email" autoComplete="off" hint="Used to log in" {...bind('email')} />
            <Field
              label="Temporary password"
              type="password"
              autoComplete="new-password"
              hint={`At least 10 characters. The ${word} changes it at first login.`}
              {...bind('temporary_password')}
            />
          </div>
          <Button type="submit" busy={create.busy} className="mt-4">
            Create account
          </Button>
        </form>
      </Card>
    </>
  )
}
