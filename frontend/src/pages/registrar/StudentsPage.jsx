import { useState } from 'react'
import Button from '../../components/Button.jsx'
import Card from '../../components/Card.jsx'
import DataTable from '../../components/DataTable.jsx'
import LoadState from '../../components/LoadState.jsx'
import PageTitle from '../../components/PageTitle.jsx'
import StudentName from '../../components/StudentName.jsx'
import Tag from '../../components/Tag.jsx'
import { enrollmentStatus, gradeOptions, sectionName } from '../../data/options.js'
import { useAuth } from '../../hooks/useAuth.js'
import useLoad from '../../hooks/useLoad.js'

const all = (label) => ({ value: '', label })
const control = 'w-full rounded-md border border-[#a9a3c9] bg-white px-3 py-2 focus-visible:outline-3 focus-visible:outline-school-gold'

export default function StudentsPage() {
  const { schoolYear } = useAuth()
  const [typed, setTyped] = useState('')
  const [filters, setFilters] = useState({ q: '', grade: '', section: '', status: '', page: 1 })
  const sections = useLoad('/sections')
  const query = new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== ''))
  const load = useLoad(`/students?${query}`, { keepPrevious: true })

  const set = (name, value) => setFilters((current) => ({ ...current, page: 1, [name]: value }))
  const selects = [
    ['grade', 'Grade', [all('All grades'), ...gradeOptions]],
    ['section', 'Section', [all(sections.loading ? 'Loading sections…' : 'All sections'), ...(sections.data ?? []).map((s) => ({ value: s.id, label: sectionName(s) }))]],
    ['status', 'Status', [all('All statuses'), ...Object.entries(enrollmentStatus).map(([value, { label }]) => ({ value, label }))]],
  ]

  return (
    <>
      <PageTitle title="Students" note={schoolYear && `All students registered for ${schoolYear.name}`}>
        <Button look="plain" to="/registrar/import">
          Import Excel
        </Button>
        <Button to="/registrar/add-student">Add student</Button>
      </PageTitle>
      <Card>
        <div className="mb-3.5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
          <form
            role="search"
            onSubmit={(event) => {
              event.preventDefault()
              set('q', typed.trim())
            }}
            className="flex gap-2"
          >
            <input
              type="search"
              aria-label="Search name or LRN"
              placeholder="Search name or LRN"
              value={typed}
              maxLength={80}
              onChange={(event) => setTyped(event.target.value)}
              className={control}
            />
            <Button type="submit" look="plain">
              Search
            </Button>
          </form>
          {selects.map(([name, label, options]) => (
            <select
              key={name}
              aria-label={label}
              aria-busy={name === 'section' && sections.loading}
              value={filters[name]}
              onChange={(event) => set(name, event.target.value)}
              className={control}
            >
              {options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          ))}
        </div>
        <LoadState load={load}>
          {(data) => (
            <>
              <DataTable
                rows={data.rows}
                empty="No students match."
                columns={[
                  { label: 'Student', render: (s) => <StudentName student={s} /> },
                  { label: 'LRN', render: (s) => s.lrn },
                  { label: 'Grade', render: (s) => `Grade ${s.grade_level}` },
                  { label: 'Section', render: (s) => s.section_name ?? 'None yet' },
                  { label: 'Status', render: (s) => <Tag tone={enrollmentStatus[s.status].tone}>{enrollmentStatus[s.status].label}</Tag> },
                  { label: 'Added by', render: (s) => s.added_by },
                  {
                    label: 'Actions',
                    hideLabel: true,
                    render: (s) => (
                      <Button look="plain" size="small" to={`/registrar/students/${s.id}`}>
                        Open
                      </Button>
                    ),
                  },
                ]}
              />
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-school-lilac">
                <p>
                  {data.total} {data.total === 1 ? 'student' : 'students'}, page {data.page} of {data.pages}
                </p>
                <div className="flex gap-2">
                  {data.page > 1 && (
                    <Button look="plain" size="small" onClick={() => setFilters({ ...filters, page: data.page - 1 })}>
                      Previous
                    </Button>
                  )}
                  {data.page < data.pages && (
                    <Button look="plain" size="small" onClick={() => setFilters({ ...filters, page: data.page + 1 })}>
                      Next
                    </Button>
                  )}
                </div>
              </div>
            </>
          )}
        </LoadState>
      </Card>
    </>
  )
}
