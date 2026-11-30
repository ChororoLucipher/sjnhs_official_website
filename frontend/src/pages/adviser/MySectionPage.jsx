import Button from '../../components/Button.jsx'
import Card from '../../components/Card.jsx'
import DataTable from '../../components/DataTable.jsx'
import LoadState from '../../components/LoadState.jsx'
import PageTitle from '../../components/PageTitle.jsx'
import Stats from '../../components/Stats.jsx'
import StudentName from '../../components/StudentName.jsx'
import Tag from '../../components/Tag.jsx'
import { enrollmentStatus, sectionName } from '../../data/options.js'
import useLoad from '../../hooks/useLoad.js'

export default function MySectionPage() {
  const load = useLoad('/my-section')

  return (
    <LoadState load={load}>
      {({ section, school_year: year, students, waiting }) => {
        const count = (status) => students.filter((student) => student.status === status).length
        return (
          <>
            <PageTitle title={sectionName(section)} note={`School year ${year}`}>
              <Button look="plain" to="/adviser/qr-codes">
                Print QR codes
              </Button>
              <Button look="plain" to="/adviser/enroll">
                Enroll students
              </Button>
              <Button to="/adviser/add-student">Add student</Button>
            </PageTitle>
            <Stats
              items={[
                [count('enrolled'), 'Enrolled'],
                [waiting.length, `Waiting in Grade ${section.grade_level}`],
                [count('transferred'), 'Transferred'],
                [count('dropped'), 'Dropped'],
              ]}
            />
            <Card title="My students">
              <DataTable
                rows={students}
                empty="No students are enrolled yet."
                columns={[
                  { label: 'Student', render: (s) => <StudentName student={s} /> },
                  { label: 'LRN', render: (s) => s.lrn },
                  { label: 'Status', render: (s) => <Tag tone={enrollmentStatus[s.status].tone}>{enrollmentStatus[s.status].label}</Tag> },
                  {
                    label: 'Actions',
                    hideLabel: true,
                    render: (s) => (
                      <Button look="plain" size="small" to={`/adviser/students/${s.id}/edit`}>
                        Edit
                      </Button>
                    ),
                  },
                ]}
              />
            </Card>
          </>
        )
      }}
    </LoadState>
  )
}
