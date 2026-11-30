export const gradeOptions = [7, 8, 9, 10, 11, 12].map((grade) => ({ value: String(grade), label: `Grade ${grade}` }))
export const suffixOptions = ['', 'Jr.', 'Sr.', 'II', 'III', 'IV'].map((value) => ({ value, label: value || 'None' }))
export const sexOptions = [
  { value: '', label: 'Choose' },
  { value: 'Male', label: 'Male' },
  { value: 'Female', label: 'Female' },
]

export const enrollmentStatus = {
  registered: { label: 'Waiting for adviser', tone: 'wait' },
  enrolled: { label: 'Enrolled', tone: 'good' },
  transferred: { label: 'Transferred out', tone: 'off' },
  dropped: { label: 'Dropped', tone: 'off' },
}
export const yearStatus = {
  draft: { label: 'Draft', tone: 'wait' },
  active: { label: 'Active', tone: 'good' },
  closed: { label: 'Closed', tone: 'off' },
}
export const userStatus = (user) => {
  if (!user.is_active) return { label: 'Inactive', tone: 'off' }
  return user.must_change_password ? { label: 'New password needed', tone: 'wait' } : { label: 'Active', tone: 'good' }
}
export const roleLabels = { principal: 'Principal', registrar: 'Registrar', adviser: 'Adviser', guard: 'Guard' }

export const homeOf = (user) => (user.must_change_password ? '/faculty/new-password' : `/${user.role}`)
export const studentName = (s) => [`${s.last_name}, ${s.first_name}`, s.middle_name, s.suffix].filter(Boolean).join(' ')
export const sectionName = (s) => `Grade ${s.grade_level} - ${s.name}`

const dateFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' })
export const formatDate = (value) => dateFormat.format(new Date(value.slice(0, 10)))
