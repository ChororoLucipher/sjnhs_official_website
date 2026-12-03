import { z } from 'zod'

const text = (max = 80) => z.string().trim().min(1, 'This is required.').max(max, `Use ${max} characters or fewer.`)
const optionalText = (max = 80) =>
  z
    .string()
    .trim()
    .max(max, `Use ${max} characters or fewer.`)
    .nullish()
    .transform((value) => value || null)

const isRealDate = (value) => {
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}
const date = z.string().refine((v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && isRealDate(v), 'Enter a valid date.')

export const id = z.uuid()
export const gradeLevel = z.coerce.number('Choose a grade level.').int().min(7, 'Choose Grade 7 to 12.').max(12, 'Choose Grade 7 to 12.')
export const email = z.string().trim().toLowerCase().max(200).pipe(z.email('Enter a valid email.'))
export const password = z.string().min(10, 'Use at least 10 characters.').max(72, 'Use 72 characters or fewer.')

export const studentFields = z.object({
  lrn: z.string().trim().regex(/^\d{12}$/, 'LRN must have 12 digits.'),
  last_name: text(),
  first_name: text(),
  middle_name: optionalText(),
  suffix: z.enum(['Jr.', 'Sr.', 'II', 'III', 'IV']).nullish().or(z.literal('').transform(() => null)),
  sex: z.enum(['Male', 'Female'], 'Choose Male or Female.'),
  birthdate: date.refine((v) => v < new Date().toISOString().slice(0, 10), 'Birthdate must be in the past.'),
  house_street: optionalText(120),
  barangay: text(),
  municipality: text(),
  province: text(),
  guardian_name: text(120),
  guardian_contact: z.string().trim().regex(/^09\d{9}$/, 'Use 11 digits, such as 09XXXXXXXXX.'),
})

export const newStudent = studentFields.extend({ grade_level: gradeLevel, enroll_now: z.boolean().optional() })
export const loginBody = z.object({ email, password: z.string().min(1, 'This is required.').max(72) })
export const changePasswordBody = z.object({ new_password: password })
export const resetPasswordBody = z.object({ temporary_password: password })
// Only the name. Anything else, such as an email or password, is refused.
export const profileBody = z.strictObject(
  { first_name: text(), last_name: text() },
  { error: (issue) => (issue.code === 'unrecognized_keys' ? 'Only your first and last name can be changed.' : undefined) },
)
export const newUser = z.object({ first_name: text(), last_name: text(), email, temporary_password: password })
export const activeStatus = z.object({ is_active: z.boolean() })
export const newYear = z
  .object({
    name: z.string().trim().regex(/^\d{4}-\d{4}$/, 'Use the form 2027-2028.'),
    starts_on: date,
    ends_on: date,
  })
  .refine((y) => Number(y.name.slice(5)) === Number(y.name.slice(0, 4)) + 1, {
    path: ['name'],
    message: 'The second year must follow the first.',
  })
  .refine((y) => y.ends_on > y.starts_on, { path: ['ends_on'], message: 'End date must be after the start date.' })
export const sectionBody = z
  .object({ grade_level: gradeLevel, name: text(60), strand: optionalText(60), adviser_id: id.nullish().transform((v) => v || null) })
  .refine((s) => s.grade_level < 11 || s.strand, { path: ['strand'], message: 'Grades 11 and 12 need a strand.' })
  .transform((s) => ({ ...s, strand: s.grade_level >= 11 ? s.strand : null }))
export const enrollBody = z.object({ student_ids: z.array(id).min(1, 'Choose at least one student.').max(200) })
export const registerBody = z.object({ grade_level: gradeLevel, enroll_now: z.boolean().optional() })
export const statusBody = z.object({ status: z.enum(['transferred', 'dropped']) })
export const attendanceQuery = z.object({ range: z.enum(['day', 'week', 'month', 'year']), day: date.optional() })
export const attendanceNamesQuery = z.object({ section: id, day: date })
export const noClassBody = z
  .object({ from: date, to: date, reason: text(120) })
  .refine((d) => d.to >= d.from, { path: ['to'], message: 'Choose the same date or a later one.' })
const issuanceType = z.enum(['memorandum', 'order'], 'Choose memorandum or order.')
const DIGITS = 'Enter digits only, such as 15.'
export const issuanceQuery = z.object({ type: issuanceType })
export const issuanceBody = z.object({
  type: issuanceType,
  year: z.coerce
    .number('Enter a year.')
    .int('Enter a year.')
    .min(2000, 'Enter a year from 2000.')
    .refine((year) => year <= new Date().getFullYear() + 1, 'This year is too far ahead.'),
  number: z.coerce.number(DIGITS).int(DIGITS).min(1, DIGITS).max(9999, 'Use up to 4 digits.'),
  title: text(200),
  link: text(500),
})
export const scanBody = z.object({ code: text(200) })
export const searchQuery = z.object({
  q: z.string().trim().max(80).optional(),
  grade: gradeLevel.optional(),
  section: id.optional(),
  status: z.enum(['registered', 'enrolled', 'transferred', 'dropped']).optional(),
  page: z.coerce.number().int().min(1).max(10000).default(1),
})
