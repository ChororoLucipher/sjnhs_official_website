import { useState } from 'react'
import Button from '../../components/Button.jsx'
import Card from '../../components/Card.jsx'
import DataTable from '../../components/DataTable.jsx'
import Field from '../../components/Field.jsx'
import LoadState from '../../components/LoadState.jsx'
import Notice from '../../components/Notice.jsx'
import PageTitle from '../../components/PageTitle.jsx'
import { longDay } from '../../data/attendance.js'
import useLoad from '../../hooks/useLoad.js'
import useSubmit from '../../hooks/useSubmit.js'
import { api } from '../../services/api.js'

const blank = { from: '', to: '', reason: '' }

export default function NoClassDaysPage() {
  const load = useLoad('/no-class-days')
  const [values, setValues] = useState(blank)
  const [notice, setNotice] = useState(null)
  const [removingId, setRemovingId] = useState(null)
  const add = useSubmit()
  const remove = useSubmit()

  const bind = (name) => ({
    value: values[name],
    error: add.fields[name],
    onChange: (event) => setValues({ ...values, [name]: event.target.value }),
  })

  function handleAdd(event) {
    event.preventDefault()
    setNotice(null)
    add.submit(async () => {
      const { added } = await api.post('/no-class-days', { ...values, to: values.to || values.from })
      setNotice(added ? `${added} no-class ${added === 1 ? 'day' : 'days'} added.` : 'These days were already on the list.')
      setValues(blank)
      load.reload()
    })
  }
  function handleRemove(row) {
    if (remove.busy) return
    setNotice(null)
    setRemovingId(row.id)
    remove.submit(async () => {
      await api.delete(`/no-class-days/${row.id}`)
      setNotice(`${longDay(row.day)} was removed. It is a school day again.`)
      load.reload()
    })
  }

  return (
    <>
      <PageTitle title="No-class days" note="Holidays and suspensions. No one is counted absent on these days." />
      {notice && <Notice tone="good">{notice}</Notice>}
      {remove.error && <Notice tone="bad">{remove.error.message}</Notice>}
      <Card title="Add no-class days" className="mb-5">
        <form onSubmit={handleAdd} noValidate>
          {add.error && <Notice tone="bad">{add.error.message}</Notice>}
          <div className="grid gap-4 md:grid-cols-[1fr_1fr_2fr]">
            <Field label="From" type="date" {...bind('from')} />
            <Field label="To" type="date" hint="Leave blank for one day" {...bind('to')} />
            <Field label="Reason" maxLength={120} hint="Such as a holiday or class suspension" {...bind('reason')} />
          </div>
          <Button type="submit" busy={add.busy} className="mt-4">
            Add
          </Button>
        </form>
      </Card>
      <LoadState load={load}>
        {({ school_year: year, days }) => (
          <Card title={`School year ${year.name}`}>
            <DataTable
              rows={days}
              empty="No no-class days yet. Weekends are never counted, so they do not need to be added."
              columns={[
                { label: 'Date', render: (row) => longDay(row.day) },
                { label: 'Reason', render: (row) => row.reason },
                {
                  label: 'Actions',
                  hideLabel: true,
                  render: (row) => (
                    <Button look="plain" size="small" busy={remove.busy && removingId === row.id} onClick={() => handleRemove(row)}>
                      Remove
                      <span className="sr-only"> {longDay(row.day)}</span>
                    </Button>
                  ),
                },
              ]}
            />
          </Card>
        )}
      </LoadState>
    </>
  )
}
