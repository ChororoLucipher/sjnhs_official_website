import { Fragment, useState } from 'react'
import { addUp, attendanceRate, formatNumber, missedLabels } from '../data/attendance.js'
import { sectionName, studentName } from '../data/options.js'
import useLoad from '../hooks/useLoad.js'
import Button from './Button.jsx'
import LoadState from './LoadState.jsx'

const head = 'border-b-2 border-school-lavender px-2.5 py-2 text-sm font-semibold whitespace-nowrap text-school-lilac'
const cell = 'border-b border-school-lavender px-2.5 py-2.5 whitespace-nowrap'
const number = 'text-right tabular-nums'

function Names({ sectionId, day }) {
  const load = useLoad(`/attendance/names?section=${sectionId}&day=${day}`)
  return (
    <LoadState load={load}>
      {(students) =>
        students.length ? (
          <ul className="list-disc gap-6 py-1 pl-5 sm:columns-2">
            {students.map((student) => (
              <li key={student.id} className="break-inside-avoid py-0.5 whitespace-normal">
                <b className="font-semibold">{studentName(student)}</b>, {missedLabels[student.missed]}
              </li>
            ))}
          </ul>
        ) : (
          <p>No one is absent.</p>
        )
      }
    </LoadState>
  )
}

function Numbers({ row, day }) {
  const rate = attendanceRate(row)
  const values = [...(day ? [row.enrolled, row.present] : []), row.half, row.absent, row.absent + row.half / 2, row.late]
  return (
    <>
      {values.map((value, index) => (
        <td key={index} className={`${cell} ${number}`}>
          {formatNumber(value)}
        </td>
      ))}
      <td className={`${cell} ${number}`}>
        {rate === null ? (
          'None'
        ) : (
          <span className="flex items-center justify-end gap-2">
            <span aria-hidden="true" className="h-2 w-22 rounded bg-[#ececf7]">
              <span style={{ width: `${rate}%` }} className="block h-2 rounded bg-school-lilac" />
            </span>
            {rate}%
          </span>
        )}
      </td>
    </>
  )
}

// `day` is set when one day is shown. Only then can the names be opened.
export default function SectionAttendance({ sections, day }) {
  const [open, setOpen] = useState(null)
  const labels = day
    ? ['Enrolled', 'Present', 'Half day', 'Absent', 'Total absent', 'Late', 'Attendance']
    : ['Half-day absences', 'Whole-day absences', 'Total absent (days)', 'Late', 'Attendance']

  if (!sections.length) return <p className="text-school-lilac">No sections yet.</p>
  return (
    <div className="relative overflow-x-auto">
      <table className="w-full border-collapse text-[0.9375rem]">
        <thead>
          <tr>
            <th scope="col" className={`${head} text-left`}>Section</th>
            <th scope="col" className={`${head} text-left`}>Adviser</th>
            {labels.map((label) => (
              <th key={label} scope="col" className={`${head} text-right`}>
                {label}
              </th>
            ))}
            {day && (
              <th scope="col" className={head}>
                <span className="sr-only">Names</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {sections.map((section) => (
            <Fragment key={section.id}>
              <tr>
                <td className={cell}>{sectionName(section)}</td>
                <td className={cell}>{section.adviser_name ?? 'Not assigned'}</td>
                <Numbers row={section} day={day} />
                {day && (
                  <td className={`${cell} text-right`}>
                    <Button
                      look="plain"
                      size="small"
                      aria-expanded={open === section.id}
                      onClick={() => setOpen(open === section.id ? null : section.id)}
                    >
                      {open === section.id ? 'Hide names' : 'Names'}
                      <span className="sr-only"> of {sectionName(section)}</span>
                    </Button>
                  </td>
                )}
              </tr>
              {day && open === section.id && (
                <tr>
                  <td colSpan={labels.length + 3} className="border-b border-school-lavender bg-school-mist px-2.5 py-2.5">
                    <Names sectionId={section.id} day={day} />
                  </td>
                </tr>
              )}
            </Fragment>
          ))}
        </tbody>
        <tfoot className="font-semibold">
          <tr>
            <td className={cell}>All sections</td>
            <td className={cell} />
            <Numbers row={addUp(sections)} day={day} />
            {day && <td className={cell} />}
          </tr>
        </tfoot>
      </table>
    </div>
  )
}
