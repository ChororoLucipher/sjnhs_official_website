import { useRef, useState } from 'react'
import Button from '../../components/Button.jsx'
import Card from '../../components/Card.jsx'
import DataTable from '../../components/DataTable.jsx'
import Field from '../../components/Field.jsx'
import LoadState from '../../components/LoadState.jsx'
import Notice from '../../components/Notice.jsx'
import PageTitle from '../../components/PageTitle.jsx'
import PdfLink from '../../components/PdfLink.jsx'
import { findIssuances, issuanceName, issuanceTypes, yearOptions } from '../../data/issuances.js'
import useLoad from '../../hooks/useLoad.js'
import useSubmit from '../../hooks/useSubmit.js'
import { api } from '../../services/api.js'

const typeOptions = Object.entries(issuanceTypes).map(([value, { label }]) => ({ value, label }))
const blank = () => ({ id: null, type: 'memorandum', year: String(new Date().getFullYear()), number: '', title: '', link: '' })

function IssuanceForm({ editing, onDone }) {
  const [values, setValues] = useState(editing)
  const { busy, error, fields, submit } = useSubmit()
  const bind = (name) => ({
    value: values[name],
    error: fields[name],
    onChange: (event) => setValues({ ...values, [name]: event.target.value }),
  })

  function handleSubmit(event) {
    event.preventDefault()
    const { id, ...details } = values
    const body = { ...details, year: Number(details.year), number: Number(details.number) }
    submit(async () => {
      if (id) await api.patch(`/issuances/${id}`, body)
      else await api.post('/issuances', body)
      onDone(`${issuanceName(body)} was ${id ? 'updated' : 'added'}.`)
    })
  }

  return (
    <Card title={values.id ? 'Edit issuance' : 'Add memorandum or order'} className="mb-5">
      <form onSubmit={handleSubmit} noValidate>
        {error && <Notice tone="bad">{error.message}</Notice>}
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Type" options={typeOptions} {...bind('type')} />
          <Field label="Year" inputMode="numeric" maxLength={4} {...bind('year')} />
          <Field label="Number" inputMode="numeric" maxLength={4} hint="Digits only, such as 15" {...bind('number')} />
          <Field label="Title" maxLength={200} className="sm:col-span-3" {...bind('title')} />
          <Field
            label="Google Drive link of the PDF"
            type="url"
            maxLength={500}
            placeholder="https://drive.google.com/file/d/..."
            hint="In Google Drive, choose Share, then Anyone with the link, then Copy link."
            className="sm:col-span-3"
            {...bind('link')}
          />
        </div>
        <div className="mt-4 flex flex-wrap gap-2.5">
          <Button type="submit" busy={busy}>
            {values.id ? 'Save changes' : 'Add'}
          </Button>
          {values.id && (
            <Button look="plain" onClick={() => onDone(null)}>
              Cancel
            </Button>
          )}
        </div>
      </form>
    </Card>
  )
}

export default function ManageIssuancesPage() {
  const load = useLoad('/issuances')
  const top = useRef(null)
  const [editing, setEditing] = useState(blank)
  const [formKey, setFormKey] = useState(0)
  const [notice, setNotice] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [filters, setFilters] = useState({ type: '', year: '', text: '' })
  const remove = useSubmit()

  function open(item) {
    setEditing(item)
    setFormKey((key) => key + 1)
  }
  function done(message) {
    setNotice(message)
    open(blank())
    if (message) load.reload()
  }
  function edit(item) {
    setNotice(null)
    setDeleting(null)
    open({ ...item, year: String(item.year), number: String(item.number) })
    top.current.scrollIntoView({ block: 'start' })
  }
  function ask(item) {
    setNotice(null)
    setDeleting(item)
    top.current.scrollIntoView({ block: 'start' })
  }
  const confirmDelete = () =>
    remove.submit(async () => {
      await api.delete(`/issuances/${deleting.id}`)
      setNotice(`${issuanceName(deleting)} was deleted.`)
      if (editing.id === deleting.id) open(blank())
      setDeleting(null)
      load.reload()
    })
  const set = (name) => (event) => setFilters({ ...filters, [name]: event.target.value })

  return (
    <div ref={top}>
      <PageTitle title="Issuances" note="Memorandums and orders. Everyone can see them on the website." />
      {notice && <Notice tone="good">{notice}</Notice>}
      {remove.error && <Notice tone="bad">{remove.error.message}</Notice>}
      {deleting && (
        <Notice>
          <p>
            Delete {issuanceName(deleting)}, “{deleting.title}”? This cannot be undone. The file in Google Drive is not touched.
          </p>
          <div className="mt-2.5 flex gap-2.5">
            <Button size="small" busy={remove.busy} onClick={confirmDelete}>
              Yes, delete
            </Button>
            <Button size="small" look="plain" onClick={() => setDeleting(null)}>
              Cancel
            </Button>
          </div>
        </Notice>
      )}
      <IssuanceForm key={formKey} editing={editing} onDone={done} />
      <Card title="Posted">
        <LoadState load={load}>
          {(items) => (
            <>
              <div className="mb-3 grid gap-3 sm:grid-cols-[2fr_1fr_1fr]">
                <Field label="Search number or title" type="search" value={filters.text} onChange={set('text')} />
                <Field label="Show" options={[{ value: '', label: 'All types' }, ...typeOptions]} value={filters.type} onChange={set('type')} />
                <Field label="In year" options={yearOptions(items)} value={filters.year} onChange={set('year')} />
              </div>
              <DataTable
                rows={findIssuances(items, filters).filter((item) => !filters.type || item.type === filters.type)}
                empty={items.length ? 'Nothing matches.' : 'Nothing has been posted yet.'}
                columns={[
                  { label: 'Type', render: (item) => issuanceTypes[item.type].label },
                  { label: 'Year', render: (item) => item.year },
                  { label: 'Number', render: (item) => item.number },
                  { label: 'Title', render: (item) => <span className="block min-w-52 whitespace-normal">{item.title}</span> },
                  {
                    label: 'Actions',
                    hideLabel: true,
                    render: (item) => (
                      <span className="flex justify-end gap-2">
                        <PdfLink item={item} name={issuanceName(item)} small />
                        <Button look="plain" size="small" onClick={() => edit(item)}>
                          Edit<span className="sr-only"> {issuanceName(item)}</span>
                        </Button>
                        <Button look="plain" size="small" onClick={() => ask(item)}>
                          Delete<span className="sr-only"> {issuanceName(item)}</span>
                        </Button>
                      </span>
                    ),
                  },
                ]}
              />
            </>
          )}
        </LoadState>
      </Card>
    </div>
  )
}
