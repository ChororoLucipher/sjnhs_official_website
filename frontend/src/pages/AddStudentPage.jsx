import { useNavigate } from 'react-router'
import Notice from '../components/Notice.jsx'
import PageTitle from '../components/PageTitle.jsx'
import StudentForm from '../components/StudentForm.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { api } from '../services/api.js'

// Used by the registrar, and by advisers for their own grade level.
export default function AddStudentPage() {
  const { user, schoolYear, section } = useAuth()
  const navigate = useNavigate()
  const isAdviser = user.role === 'adviser'

  function finish(id, notice, tone = 'good') {
    navigate(isAdviser ? '/adviser' : `/registrar/students/${id}`, { state: { notice, tone } })
  }

  async function save(values, photo) {
    const { id } = await api.post('/students', values)
    try {
      if (photo) await api.upload(`/students/${id}/photo`, 'photo', photo)
    } catch (error) {
      finish(id, `The student was saved, but the photo was not. ${error.message}`, 'info')
      return
    }
    finish(id, 'Student saved.')
  }

  async function register(id, values) {
    await api.post(`/students/${id}/register`, values)
    finish(id, `Student registered for ${schoolYear.name}. Their saved information was kept.`)
  }

  if (!schoolYear) return <Notice>There is no active school year, so students cannot be added yet.</Notice>
  if (isAdviser && !section) return <Notice>You have no section this school year. Ask the registrar to assign one.</Notice>

  return (
    <>
      <PageTitle
        title="Add student"
        note={isAdviser ? 'The registrar can see students you add' : `Registers the student for ${schoolYear.name}`}
      />
      {isAdviser && <Notice>This student will be added to Grade {section.grade_level}, your grade level.</Notice>}
      <StudentForm
        section={isAdviser ? section : null}
        cancelTo={isAdviser ? '/adviser' : '/registrar/students'}
        onSave={save}
        onRegister={register}
      />
    </>
  )
}
