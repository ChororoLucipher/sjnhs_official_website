import Button from '../../components/Button.jsx'
import Card from '../../components/Card.jsx'
import DataTable from '../../components/DataTable.jsx'
import LoadState from '../../components/LoadState.jsx'
import Notice from '../../components/Notice.jsx'
import PageTitle from '../../components/PageTitle.jsx'
import Stats from '../../components/Stats.jsx'
import StudentName from '../../components/StudentName.jsx'
import useLoad from '../../hooks/useLoad.js'

export default function RegistrarDashboard() {
  const load = useLoad('/dashboard')

  return (
    <LoadState load={load}>
      {(data) => (
        <>
          <PageTitle
            title="Dashboard"
            note={data.school_year ? `School year ${data.school_year.name} is active` : 'No school year is active'}
          >
            {data.school_year && <Button to="/registrar/add-student">Add student</Button>}
          </PageTitle>
          {!data.school_year && (
            <Notice>
              Create a school year and make it active before adding students.{' '}
              <Button look="plain" size="small" to="/registrar/school-years">
                Go to school years
              </Button>
            </Notice>
          )}
          <Stats
            items={[
              [data.by_grade.reduce((sum, grade) => sum + grade.registered, 0), 'Students registered'],
              [data.waiting?.total ?? 0, 'Waiting for adviser'],
              [data.advisers, 'Advisers'],
              [data.sections, 'Sections'],
            ]}
          />
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
            <Card title="Waiting for an adviser">
              <DataTable
                rows={data.waiting?.rows ?? []}
                empty="No students are waiting."
                columns={[
                  { label: 'Student', render: (student) => <StudentName student={student} /> },
                  { label: 'LRN', render: (student) => student.lrn },
                  { label: 'Grade', render: (student) => `Grade ${student.grade_level}` },
                ]}
              />
            </Card>
            <Card title="Common tasks">
              <div className="grid gap-2.5">
                <Button look="plain" to="/registrar/import">
                  Import students from Excel
                </Button>
                <Button look="plain" to="/registrar/advisers">
                  Create an adviser account
                </Button>
                <Button look="plain" to="/registrar/school-years">
                  Create a school year
                </Button>
              </div>
            </Card>
          </div>
        </>
      )}
    </LoadState>
  )
}
