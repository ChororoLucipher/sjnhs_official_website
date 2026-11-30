import { useState } from 'react'
import Button from '../../components/Button.jsx'
import Card from '../../components/Card.jsx'
import Field from '../../components/Field.jsx'
import LoadState from '../../components/LoadState.jsx'
import Notice from '../../components/Notice.jsx'
import PageTitle from '../../components/PageTitle.jsx'
import Tag from '../../components/Tag.jsx'
import { formatDate, yearStatus } from '../../data/options.js'
import { useAuth } from '../../hooks/useAuth.js'
import useLoad from '../../hooks/useLoad.js'
import useSubmit from '../../hooks/useSubmit.js'
import { api } from '../../services/api.js'

const blank = { name: '', starts_on: '', ends_on: '' }

function ConfirmActivate({ year, active, onCancel, onDone }) {
  const load = useLoad(`/school-years/${year.id}/summary`)
  const { busy, error, submit } = useSubmit()
  const { refresh } = useAuth()

  const activate = () =>
    submit(async () => {
      await api.post(`/school-years/${year.id}/activate`)
      await refresh()
      onDone(`${year.name} is now the active school year.`)
    })

  return (
    <>
      <PageTitle title={`Make ${year.name} active?`} note="Please read before confirming" />
      <Card className="max-w-2xl">
        {error && <Notice tone="bad">{error.message}</Notice>}
        {active && (
          <Notice>
            {active.name} will close and become read-only. Students who are not registered for {year.name} will not be
            accepted at the gate.
          </Notice>
        )}
        <LoadState load={load}>
          {(summary) => (
            <dl className="grid grid-cols-[9rem_1fr] gap-2">
              <dt className="text-school-lilac">Sections ready</dt>
              <dd>{summary.sections}</dd>
              <dt className="text-school-lilac">Advisers assigned</dt>
              <dd>{summary.advisers}</dd>
            </dl>
          )}
        </LoadState>
        <div className="mt-5 flex gap-2.5">
          <Button busy={busy} onClick={activate}>
            Make active
          </Button>
          <Button look="plain" onClick={onCancel}>
            Cancel
          </Button>
        </div>
      </Card>
    </>
  )
}

export default function SchoolYearsPage() {
  const load = useLoad('/school-years')
  const [values, setValues] = useState(blank)
  const [confirming, setConfirming] = useState(null)
  const [notice, setNotice] = useState(null)
  const { busy, error, fields, submit } = useSubmit()

  const bind = (name) => ({
    value: values[name],
    error: fields[name],
    onChange: (event) => setValues({ ...values, [name]: event.target.value }),
  })
  function done(message) {
    setNotice(message)
    setConfirming(null)
    load.reload()
  }
  function handleSubmit(event) {
    event.preventDefault()
    setNotice(null)
    submit(async () => {
      const year = await api.post('/school-years', values)
      setValues(blank)
      done(`${year.name} was created as a draft.`)
    })
  }

  if (confirming) {
    return (
      <ConfirmActivate
        year={confirming}
        active={load.data?.find((year) => year.status === 'active')}
        onCancel={() => setConfirming(null)}
        onDone={done}
      />
    )
  }

  return (
    <>
      <PageTitle title="School years" note="Only one school year can be active" />
      {notice && <Notice tone="good">{notice}</Notice>}
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
        <Card title="All school years">
          <LoadState load={load}>
            {(years) =>
              years.length ? (
                <ul className="divide-y divide-school-lavender">
                  {years.map((year) => (
                    <li key={year.id} className="flex flex-wrap items-center gap-3.5 py-3">
                      <div className="mr-auto">
                        <b className="font-semibold">{year.name}</b>
                        <p className="text-school-lilac">
                          {formatDate(year.starts_on)} to {formatDate(year.ends_on)}
                        </p>
                      </div>
                      <Tag tone={yearStatus[year.status].tone}>{yearStatus[year.status].label}</Tag>
                      {year.status !== 'active' && (
                        <Button
                          size="small"
                          look={year.status === 'draft' ? 'main' : 'plain'}
                          onClick={() => setConfirming(year)}
                        >
                          {year.status === 'draft' ? 'Make active' : 'Reopen'}
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-school-lilac">No school years yet.</p>
              )
            }
          </LoadState>
        </Card>
        <Card title="New school year">
          <form onSubmit={handleSubmit} noValidate className="grid gap-4">
            {error && <Notice tone="bad">{error.message}</Notice>}
            <Field label="School year" placeholder="2027-2028" maxLength={9} {...bind('name')} />
            <Field label="Start date" type="date" {...bind('starts_on')} />
            <Field label="End date" type="date" {...bind('ends_on')} />
            <p className="text-sm text-school-lilac">Starts with no sections or enrolled students.</p>
            <Button type="submit" busy={busy}>
              Create as draft
            </Button>
          </form>
        </Card>
      </div>
    </>
  )
}
