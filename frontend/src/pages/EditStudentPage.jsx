import { useNavigate, useParams } from 'react-router'
import LoadState from '../components/LoadState.jsx'
import PageTitle from '../components/PageTitle.jsx'
import StudentForm from '../components/StudentForm.jsx'
import { useAuth } from '../hooks/useAuth.js'
import useLoad from '../hooks/useLoad.js'
import { api } from '../services/api.js'

export default function EditStudentPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const load = useLoad(`/students/${id}`)
  const back = user.role === 'adviser' ? '/adviser' : `/registrar/students/${id}`

  async function save(values, photo) {
    await api.patch(`/students/${id}`, values)
    if (photo) await api.upload(`/students/${id}/photo`, 'photo', photo)
    navigate(back, { state: { notice: 'Changes saved.' } })
  }

  return (
    <LoadState load={load}>
      {(student) => (
        <>
          <PageTitle title="Edit student" note={`${student.last_name}, ${student.first_name}`} />
          <StudentForm student={student} cancelTo={back} onSave={save} />
        </>
      )}
    </LoadState>
  )
}
