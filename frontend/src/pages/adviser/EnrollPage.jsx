import { useState } from 'react'
import { useNavigate } from 'react-router'
import Button from '../../components/Button.jsx'
import Card from '../../components/Card.jsx'
import DataTable from '../../components/DataTable.jsx'
import Field from '../../components/Field.jsx'
import LoadState from '../../components/LoadState.jsx'
import Notice from '../../components/Notice.jsx'
import PageTitle from '../../components/PageTitle.jsx'
import StudentName from '../../components/StudentName.jsx'
import { sectionName, studentName } from '../../data/options.js'
import useLoad from '../../hooks/useLoad.js'
import useSubmit from '../../hooks/useSubmit.js'
import { api } from '../../services/api.js'

export default function EnrollPage() {
  const load = useLoad('/my-section')
  const navigate = useNavigate()
  const [text, setText] = useState('')
  const [chosen, setChosen] = useState([])
  const { busy, error, submit } = useSubmit()

  const toggle = (id) => setChosen(chosen.includes(id) ? chosen.filter((item) => item !== id) : [...chosen, id])
  const enroll = (section) =>
    submit(async () => {
      const { enrolled } = await api.post('/my-section/enroll', { student_ids: chosen })
      const notice = `${enrolled} ${enrolled === 1 ? 'student' : 'students'} enrolled in ${sectionName(section)}.`
      navigate('/adviser', { state: { notice } })
    })

  return (
    <LoadState load={load}>
      {({ section, waiting }) => {
        const search = text.trim().toLowerCase()
        const shown = waiting.filter((s) => s.lrn.includes(search) || studentName(s).toLowerCase().includes(search))
        return (
          <>
            <PageTitle title="Enroll students" note={`Grade ${section.grade_level} students who have no section yet`} />
            {error && <Notice tone="bad">{error.message}</Notice>}
            <Card>
              <Field label="Search name or LRN" type="search" value={text} onChange={(event) => setText(event.target.value)} />
              <div className="mt-3">
                <DataTable
                  rows={shown}
                  empty="No students are waiting."
                  columns={[
                    {
                      label: 'Select',
                      hideLabel: true,
                      render: (s) => (
                        <input
                          type="checkbox"
                          aria-label={`Select ${studentName(s)}`}
                          checked={chosen.includes(s.id)}
                          onChange={() => toggle(s.id)}
                          className="size-4.5 cursor-pointer accent-school-navy"
                        />
                      ),
                    },
                    { label: 'Student', render: (s) => <StudentName student={s} /> },
                    { label: 'LRN', render: (s) => s.lrn },
                    { label: 'Added by', render: (s) => s.added_by },
                  ]}
                />
              </div>
              {chosen.length > 0 && (
                <Button busy={busy} className="mt-4.5" onClick={() => enroll(section)}>
                  Enroll {chosen.length} {chosen.length === 1 ? 'student' : 'students'}
                </Button>
              )}
            </Card>
          </>
        )
      }}
    </LoadState>
  )
}
