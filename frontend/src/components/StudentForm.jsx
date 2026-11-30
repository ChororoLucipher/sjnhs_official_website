import { useState } from 'react'
import { gradeOptions, sexOptions, suffixOptions } from '../data/options.js'
import useSubmit from '../hooks/useSubmit.js'
import Button from './Button.jsx'
import Card from './Card.jsx'
import Field from './Field.jsx'
import Notice from './Notice.jsx'
import PhotoPicker from './PhotoPicker.jsx'
import StudentPhoto from './StudentPhoto.jsx'

const names = [
  'lrn', 'last_name', 'first_name', 'middle_name', 'suffix', 'sex', 'birthdate', 'house_street', 'barangay',
  'municipality', 'province', 'guardian_name', 'guardian_contact',
]

// Used to add a student, and to edit one when `student` is given.
export default function StudentForm({ student, section, cancelTo, onSave, onRegister }) {
  const editing = Boolean(student)
  const [values, setValues] = useState(() => ({
    ...Object.fromEntries(names.map((name) => [name, student?.[name] ?? ''])),
    grade_level: String(section?.grade_level ?? 7),
  }))
  const [enrollNow, setEnrollNow] = useState(Boolean(section))
  const [photo, setPhoto] = useState(null)
  const { busy, error, fields, submit } = useSubmit()
  const returningId = error?.extra?.returning_student_id

  const bind = (name) => ({
    name,
    value: values[name],
    error: fields[name],
    onChange: (event) => setValues((current) => ({ ...current, [name]: event.target.value })),
  })

  function handleSubmit(event) {
    event.preventDefault()
    const { grade_level: grade, ...details } = values
    submit(() => onSave(editing ? details : { ...details, grade_level: Number(grade), enroll_now: enrollNow }, photo))
  }

  const register = () =>
    submit(() => onRegister(returningId, { grade_level: Number(values.grade_level), enroll_now: enrollNow }))

  return (
    <form onSubmit={handleSubmit} noValidate>
      {error && (
        <Notice tone="bad">
          <p>{error.message}</p>
          {returningId && (
            <Button look="plain" size="small" className="mt-2" busy={busy} onClick={register}>
              Register this student again for this school year
            </Button>
          )}
        </Notice>
      )}
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
        <div className="grid gap-5">
          <Card title="Student information">
            <div className="grid gap-4 sm:grid-cols-6">
              <Field
                label="LRN (12 digits)"
                inputMode="numeric"
                maxLength={12}
                disabled={editing}
                className={editing ? 'sm:col-span-6' : 'sm:col-span-3'}
                {...bind('lrn')}
              />
              {!editing && (
                <Field
                  label="Grade level"
                  options={section ? gradeOptions.filter((grade) => grade.value === values.grade_level) : gradeOptions}
                  className="sm:col-span-3"
                  {...bind('grade_level')}
                />
              )}
              <Field label="Last name" className="sm:col-span-2" {...bind('last_name')} />
              <Field label="First name" className="sm:col-span-2" {...bind('first_name')} />
              <Field label="Middle name" hint="Leave blank if none" className="sm:col-span-2" {...bind('middle_name')} />
              <Field label="Suffix" options={suffixOptions} className="sm:col-span-2" {...bind('suffix')} />
              <Field label="Sex" options={sexOptions} className="sm:col-span-2" {...bind('sex')} />
              <Field label="Birthdate" type="date" className="sm:col-span-2" {...bind('birthdate')} />
              <Field label="House no. / street" hint="Optional" className="sm:col-span-3" {...bind('house_street')} />
              <Field label="Barangay" className="sm:col-span-3" {...bind('barangay')} />
              <Field label="Municipality" className="sm:col-span-3" {...bind('municipality')} />
              <Field label="Province" className="sm:col-span-3" {...bind('province')} />
            </div>
          </Card>
          <Card title="Guardian">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Guardian name" {...bind('guardian_name')} />
              <Field
                label="Contact number"
                type="tel"
                hint="11 digits, such as 09XXXXXXXXX"
                maxLength={11}
                {...bind('guardian_contact')}
              />
            </div>
          </Card>
          {section && !editing && (
            <Card>
              <label className="flex cursor-pointer items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={enrollNow}
                  onChange={(event) => setEnrollNow(event.target.checked)}
                  className="size-4.5 accent-school-navy"
                />
                Also enroll this student in my section, Grade {section.grade_level} - {section.name}
              </label>
            </Card>
          )}
        </div>
        <Card title="Photo (optional)">
          <PhotoPicker
            onChange={setPhoto}
            current={
              <StudentPhoto
                student={student ?? { last_name: '?', first_name: '', has_photo: false }}
                className="size-28 text-3xl"
              />
            }
          />
        </Card>
      </div>
      <div className="mt-5 flex flex-wrap gap-2.5">
        <Button type="submit" busy={busy}>
          {editing ? 'Save changes' : 'Save student'}
        </Button>
        <Button look="plain" to={cancelTo}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
