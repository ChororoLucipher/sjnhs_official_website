import { useState } from 'react'
import { useParams } from 'react-router'
import Button from '../../components/Button.jsx'
import Card from '../../components/Card.jsx'
import Delayed from '../../components/Delayed.jsx'
import LoadState from '../../components/LoadState.jsx'
import Notice from '../../components/Notice.jsx'
import PageTitle from '../../components/PageTitle.jsx'
import Spinner from '../../components/Spinner.jsx'
import StudentPhoto from '../../components/StudentPhoto.jsx'
import Tag from '../../components/Tag.jsx'
import { enrollmentStatus, formatDate, studentName } from '../../data/options.js'
import useLoad from '../../hooks/useLoad.js'
import useSubmit from '../../hooks/useSubmit.js'
import { api } from '../../services/api.js'

const questions = {
  transferred: 'Mark this student as transferred out? Their QR code will stop working.',
  dropped: 'Mark this student as dropped? Their QR code will stop working.',
  qr: 'Replace this QR code? The old ID will stop working and a new one must be printed.',
}

export default function StudentPage() {
  const { id } = useParams()
  const load = useLoad(`/students/${id}`)
  const [asking, setAsking] = useState(null)
  const [qrVersion, setQrVersion] = useState(0)
  const [qrReady, setQrReady] = useState(null)
  const { busy, error, submit } = useSubmit()

  const confirm = () =>
    submit(async () => {
      if (asking === 'qr') {
        await api.post(`/students/${id}/replace-qr`)
        setQrVersion((version) => version + 1)
      } else {
        await api.post(`/students/${id}/status`, { status: asking })
        load.reload()
      }
      setAsking(null)
    })

  return (
    <LoadState load={load}>
      {(student) => {
        const { enrollment } = student
        const status = enrollment && enrollmentStatus[enrollment.status]
        const current = enrollment && ['registered', 'enrolled'].includes(enrollment.status)
        const address = [student.house_street, student.barangay, student.municipality, student.province].filter(Boolean)
        const details = [
          ['Grade', enrollment ? `Grade ${enrollment.grade_level}` : 'Not registered this school year'],
          ['Section', enrollment?.section_name ?? 'None yet'],
          ['Status', status && <Tag tone={status.tone}>{status.label}</Tag>],
          ['Sex', student.sex],
          ['Birthdate', formatDate(student.birthdate)],
          ['Address', address.join(', ')],
          ['Guardian', `${student.guardian_name}, ${student.guardian_contact}`],
          ['Added by', [student.added_by, formatDate(student.created_at)].filter(Boolean).join(', ')],
        ]
        return (
          <>
            <PageTitle title={studentName(student)} note={`LRN ${student.lrn}`}>
              <Button look="plain" to="/registrar/students">
                Back to students
              </Button>
              <Button to={`/registrar/students/${id}/edit`}>Edit student</Button>
            </PageTitle>
            {error && <Notice tone="bad">{error.message}</Notice>}
            {asking && (
              <Notice>
                <p>{questions[asking]}</p>
                <div className="mt-2.5 flex gap-2.5">
                  <Button size="small" busy={busy} onClick={confirm}>
                    Yes, continue
                  </Button>
                  <Button size="small" look="plain" onClick={() => setAsking(null)}>
                    Cancel
                  </Button>
                </div>
              </Notice>
            )}
            <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
              <Card title="Record" className="print:hidden">
                <StudentPhoto student={student} className="mb-4 size-24 text-2xl" />
                <dl className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-x-3 gap-y-2">
                  {details.map(([label, value]) => (
                    <div key={label} className="contents">
                      <dt className="text-school-lilac">{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
                {current && (
                  <div className="mt-5 flex flex-wrap gap-2.5">
                    <Button look="plain" onClick={() => setAsking('transferred')}>
                      Mark as transferred
                    </Button>
                    <Button look="plain" onClick={() => setAsking('dropped')}>
                      Mark as dropped
                    </Button>
                  </div>
                )}
              </Card>
              <Card title="ID QR code" className="text-center">
                <div className="relative mx-auto size-44">
                  <img
                    src={`/api/students/${id}/qr?v=${qrVersion}`}
                    alt={`QR code of ${studentName(student)}`}
                    width="600"
                    height="600"
                    onLoad={() => setQrReady(qrVersion)}
                    onError={() => setQrReady(qrVersion)}
                    className="size-full"
                  />
                  {qrReady !== qrVersion && (
                    <Delayed key={qrVersion}>
                      <p role="status" className="absolute inset-0 flex items-center justify-center gap-2.5 bg-white font-semibold">
                        <Spinner />
                        Loading…
                      </p>
                    </Delayed>
                  )}
                </div>
                <p className="mt-2 text-sm text-school-lilac">Holds a random value, not the LRN.</p>
                <div className="mt-3.5 flex flex-wrap justify-center gap-2.5 print:hidden">
                  <Button onClick={() => window.print()}>Print QR</Button>
                  <Button look="plain" onClick={() => setAsking('qr')}>
                    Replace QR
                  </Button>
                </div>
              </Card>
            </div>
          </>
        )
      }}
    </LoadState>
  )
}
