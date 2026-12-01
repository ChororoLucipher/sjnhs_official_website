import Button from '../../components/Button.jsx'
import Card from '../../components/Card.jsx'
import DataTable from '../../components/DataTable.jsx'
import LoadState from '../../components/LoadState.jsx'
import PageTitle from '../../components/PageTitle.jsx'
import Stats from '../../components/Stats.jsx'
import useLoad from '../../hooks/useLoad.js'

export default function PrincipalDashboard() {
  const load = useLoad('/dashboard')

  return (
    <LoadState load={load}>
      {(data) => {
        const total = (name) => data.by_grade.reduce((sum, grade) => sum + grade[name], 0)
        return (
          <>
            <PageTitle
              title="Dashboard"
              note={data.school_year ? `School year ${data.school_year.name} is active` : 'No school year is active'}
            />
            <Stats
              items={[
                [total('registered'), 'Students registered'],
                [total('enrolled'), 'Enrolled'],
                [data.sections, 'Sections'],
                [data.users, 'User accounts'],
              ]}
            />
            <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
              <Card title="Students by grade">
                <DataTable
                  rows={data.by_grade}
                  getKey={(grade) => grade.grade_level}
                  columns={[
                    { label: 'Grade', render: (grade) => `Grade ${grade.grade_level}` },
                    { label: 'Registered', render: (grade) => grade.registered },
                    { label: 'Enrolled', render: (grade) => grade.enrolled },
                  ]}
                />
              </Card>
              <Card title="Attendance">
                <p className="mb-3.5">See present, absent and late counts, and absences per section.</p>
                <Button to="/principal/attendance">Open attendance</Button>
              </Card>
            </div>
          </>
        )
      }}
    </LoadState>
  )
}
