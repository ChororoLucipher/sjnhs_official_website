import { studentName } from '../data/options.js'
import StudentPhoto from './StudentPhoto.jsx'

export default function StudentName({ student }) {
  return (
    <span className="flex items-center gap-2.5">
      <StudentPhoto student={student} />
      {studentName(student)}
    </span>
  )
}
