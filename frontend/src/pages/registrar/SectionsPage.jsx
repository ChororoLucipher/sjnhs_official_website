import { useState } from 'react'
import Button from '../../components/Button.jsx'
import Card from '../../components/Card.jsx'
import DataTable from '../../components/DataTable.jsx'
import Field from '../../components/Field.jsx'
import LoadState from '../../components/LoadState.jsx'
import Notice from '../../components/Notice.jsx'
import PageTitle from '../../components/PageTitle.jsx'
import { gradeOptions } from '../../data/options.js'
import useLoad from '../../hooks/useLoad.js'
import useSubmit from '../../hooks/useSubmit.js'
import { api } from '../../services/api.js'

const blank = { id: null, grade_level: '7', name: '', strand: '', adviser_id: '' }

function SectionForm({ year, sections, advisers, editing, onDone }) {
  const [values, setValues] = useState(editing)
  const { busy, error, fields, submit } = useSubmit()
  const taken = sections.filter((section) => section.id !== values.id).map((section) => section.adviser_id)
  const free = advisers.filter((adviser) => adviser.is_active && !taken.includes(adviser.id))
  const senior = Number(values.grade_level) >= 11

  const bind = (name) => ({
    value: values[name],
    error: fields[name],
    onChange: (event) => setValues({ ...values, [name]: event.target.value }),
  })

  function handleSubmit(event) {
    event.preventDefault()
    const body = {
      grade_level: Number(values.grade_level),
      name: values.name,
      strand: senior ? values.strand : null,
      adviser_id: values.adviser_id || null,
    }
    submit(async () => {
      if (values.id) await api.patch(`/sections/${values.id}`, body)
      else await api.post('/sections', { ...body, school_year_id: year.id })
      onDone(values.id ? 'Section updated.' : 'Section created.')
    })
  }

  return (
    <Card title={values.id ? 'Edit section' : 'New section'}>
      <form onSubmit={handleSubmit} noValidate className="grid gap-4">
        {error && <Notice tone="bad">{error.message}</Notice>}
        <Field label="Grade level" options={gradeOptions} {...bind('grade_level')} />
        <Field label="Section name" maxLength={60} {...bind('name')} />
        {senior && <Field label="Strand" maxLength={60} {...bind('strand')} />}
        <Field
          label="Adviser"
          hint="Only active advisers without a section"
          options={[
            { value: '', label: 'Assign later' },
            ...free.map((adviser) => ({ value: adviser.id, label: `${adviser.first_name} ${adviser.last_name}` })),
          ]}
          {...bind('adviser_id')}
        />
        <Button type="submit" busy={busy}>
          {values.id ? 'Save section' : 'Create section'}
        </Button>
        {values.id && (
          <Button look="plain" onClick={() => onDone(null)}>
            Cancel
          </Button>
        )}
      </form>
    </Card>
  )
}

function YearSections({ year, advisers }) {
  const load = useLoad(`/sections?year=${year.id}`)
  const [editing, setEditing] = useState(blank)
  const [notice, setNotice] = useState(null)
  const [formKey, setFormKey] = useState(0)
  const closed = year.status === 'closed'

  function open(section) {
    setEditing(section)
    setFormKey((key) => key + 1)
  }
  function done(message) {
    setNotice(message)
    open(blank)
    load.reload()
  }

  return (
    <LoadState load={load}>
      {(sections) => (
        <>
          {notice && <Notice tone="good">{notice}</Notice>}
          {closed && <Notice>This school year is closed, so its sections cannot be changed.</Notice>}
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
            <Card title="Sections">
              <DataTable
                rows={sections}
                empty="No sections yet."
                columns={[
                  { label: 'Grade', render: (s) => `Grade ${s.grade_level}` },
                  { label: 'Section', render: (s) => s.name },
                  { label: 'Strand', render: (s) => s.strand },
                  { label: 'Adviser', render: (s) => s.adviser_name ?? 'Not assigned' },
                  { label: 'Students', render: (s) => s.students },
                  {
                    label: 'Actions',
                    hideLabel: true,
                    render: (s) =>
                      !closed && (
                        <Button
                          look="plain"
                          size="small"
                          onClick={() =>
                            open({
                              id: s.id,
                              grade_level: String(s.grade_level),
                              name: s.name,
                              strand: s.strand ?? '',
                              adviser_id: s.adviser_id ?? '',
                            })
                          }
                        >
                          Edit
                        </Button>
                      ),
                  },
                ]}
              />
            </Card>
            {!closed && (
              <SectionForm
                key={formKey}
                year={year}
                sections={sections}
                advisers={advisers}
                editing={editing}
                onDone={done}
              />
            )}
          </div>
        </>
      )}
    </LoadState>
  )
}

export default function SectionsPage() {
  const years = useLoad('/school-years')
  const advisers = useLoad('/advisers')
  const [chosen, setChosen] = useState('')

  return (
    <LoadState load={years}>
      {(list) => {
        const year = list.find((y) => y.id === chosen) ?? list.find((y) => y.status === 'active') ?? list[0]
        if (!year) {
          return (
            <>
              <PageTitle title="Sections" />
              <Notice>Create a school year first.</Notice>
              <Button to="/registrar/school-years">Go to school years</Button>
            </>
          )
        }
        return (
          <>
            <PageTitle title="Sections" note={`School year ${year.name}`}>
              <Field
                label="School year"
                value={year.id}
                onChange={(event) => setChosen(event.target.value)}
                options={list.map((y) => ({ value: y.id, label: `${y.name} (${y.status})` }))}
              />
            </PageTitle>
            <LoadState load={advisers}>{(people) => <YearSections key={year.id} year={year} advisers={people} />}</LoadState>
          </>
        )
      }}
    </LoadState>
  )
}
