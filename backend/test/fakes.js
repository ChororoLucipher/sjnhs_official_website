// In-memory stand-ins for Supabase and Cloudinary, with the same rules as the database.
import { randomBytes, randomUUID } from 'node:crypto'
import { conflict, notFound } from '../src/lib/errors.js'

export const ORIGIN = 'http://localhost:5173'
// A new random value on every run.
export const testConfig = { frontendOrigin: ORIGIN, secureCookies: false, jwtSecret: randomBytes(32).toString('hex') }

const find = (rows, match) => rows.find((row) => Object.entries(match).every(([k, v]) => row[k] === v)) ?? null

// Starts the app on a free port. fetch() refuses some ports up to 10080, so those are skipped.
export async function listen(app) {
  for (;;) {
    const server = await new Promise((resolve) => {
      const started = app.listen(0, '127.0.0.1', () => resolve(started))
    })
    if (server.address().port > 10080) return server
    await new Promise((resolve) => server.close(resolve))
  }
}

export function createFakes() {
  const t = { profiles: [], sessions: [], years: [], sections: [], students: [], enrollments: [], scans: [], noClass: [], issuances: [], audit: [] }
  const calls = []
  const passwords = new Map()
  const images = new Map()
  const open = (yearId) => {
    if (find(t.years, { id: yearId })?.status === 'closed') throw conflict('This school year is closed and cannot be changed.')
  }
  const unique = (rows, test, message) => {
    if (rows.some(test)) throw conflict(message)
  }
  const patchRow = (rows, id, patch) => {
    const row = find(rows, { id })
    return row ? Object.assign(row, patch) : null
  }
  const checkSection = (section, ignoreId) => {
    open(section.school_year_id)
    const others = t.sections.filter((s) => s.id !== ignoreId && s.school_year_id === section.school_year_id)
    unique(others, (s) => s.grade_level === section.grade_level && s.name.toLowerCase() === section.name.toLowerCase(), 'This grade level already has a section with that name.')
    unique(others, (s) => section.adviser_id && s.adviser_id === section.adviser_id, 'This adviser already has a section this school year.')
  }

  const repo = {
    getProfileByEmail: async (email) => find(t.profiles, { email }),
    getProfile: async (id) => find(t.profiles, { id }),
    listProfiles: async () => [...t.profiles],
    async insertProfile(profile) {
      unique(t.profiles, (p) => p.email === profile.email, 'This email already has an account.')
      const row = { is_active: true, must_change_password: true, ...profile }
      t.profiles.push(row)
      return row
    },
    updateProfile: async (id, patch) => patchRow(t.profiles, id, patch),
    createSession: async (s) => void t.sessions.push(s),
    getSession: async (token_hash) => find(t.sessions, { token_hash }),
    deleteSession: async (hash) => void (t.sessions = t.sessions.filter((s) => s.token_hash !== hash)),
    deleteUserSessions: async (id) => void (t.sessions = t.sessions.filter((s) => s.user_id !== id)),

    listYears: async () => [...t.years].sort((a, b) => b.name.localeCompare(a.name)),
    getYear: async (id) => find(t.years, { id }),
    getActiveYear: async () => find(t.years, { status: 'active' }),
    async insertYear(year) {
      unique(t.years, (y) => y.name === year.name, 'This school year already exists.')
      const row = { id: randomUUID(), status: 'draft', ...year }
      t.years.push(row)
      return row
    },
    async activateYear(id) {
      if (!find(t.years, { id })) throw notFound()
      for (const year of t.years) if (year.status === 'active') year.status = 'closed'
      find(t.years, { id }).status = 'active'
    },

    listSections: async (yearId) =>
      t.sections
        .filter((s) => s.school_year_id === yearId)
        .sort((a, b) => a.grade_level - b.grade_level)
        .map((s) => {
          const adviser = find(t.profiles, { id: s.adviser_id })
          return {
            ...s,
            adviser_name: adviser ? `${adviser.first_name} ${adviser.last_name}` : null,
            students: t.enrollments.filter((e) => e.section_id === s.id && e.status === 'enrolled').length,
          }
        }),
    getSection: async (id) => find(t.sections, { id }),
    getAdviserSection: async (school_year_id, adviser_id) => find(t.sections, { school_year_id, adviser_id }),
    async insertSection(section) {
      checkSection(section)
      const row = { id: randomUUID(), ...section }
      t.sections.push(row)
      return row
    },
    async updateSection(id, patch) {
      const current = find(t.sections, { id })
      if (!current) return null
      const next = { ...current, ...patch }
      checkSection(next, id)
      if (next.grade_level !== current.grade_level && t.enrollments.some((e) => e.section_id === id)) {
        throw conflict('This does not match the section, grade level or school year.')
      }
      return Object.assign(current, patch)
    },

    async searchStudents({ yearId, q = '', grade, sectionId, status, limit, offset }) {
      const text = (q ?? '').toLowerCase()
      const rows = t.enrollments
        .filter((e) => e.school_year_id === yearId && (!grade || e.grade_level === grade) && (!sectionId || e.section_id === sectionId) && (!status || e.status === status))
        .map((e) => {
          const s = find(t.students, { id: e.student_id })
          const by = find(t.profiles, { id: s.created_by })
          return {
            id: s.id, lrn: s.lrn, last_name: s.last_name, first_name: s.first_name, middle_name: s.middle_name, suffix: s.suffix,
            has_photo: Boolean(s.photo_public_id), grade_level: e.grade_level, status: e.status, section_id: e.section_id,
            section_name: find(t.sections, { id: e.section_id })?.name ?? null,
            added_by: by?.role === 'registrar' ? 'Registrar' : by ? `${by.first_name} ${by.last_name}` : null,
          }
        })
        .filter((s) => s.lrn.includes(text) || `${s.last_name}, ${s.first_name} ${s.last_name}`.toLowerCase().includes(text))
        .sort((a, b) => `${a.last_name}${a.first_name}`.localeCompare(`${b.last_name}${b.first_name}`))
      return { total: rows.length, rows: rows.slice(offset, offset + limit) }
    },
    getQrTokens: async (ids) => t.students.filter((s) => ids.includes(s.id)).map(({ id, qr_token }) => ({ id, qr_token })),
    getStudent: async (id) => find(t.students, { id }),
    findStudentByLrn: async (lrn) => find(t.students, { lrn }),
    findStudentByQr: async (qr_token) => find(t.students, { qr_token }),
    existingLrns: async (lrns) => t.students.map((s) => s.lrn).filter((lrn) => lrns.includes(lrn)),
    async addStudent({ student, yearId, grade, sectionId, actorId }) {
      unique(t.students, (s) => s.lrn === student.lrn, 'This LRN already exists.')
      const row = { id: randomUUID(), photo_public_id: null, qr_token: randomUUID(), created_by: actorId, created_at: new Date().toISOString(), ...student }
      open(yearId)
      t.students.push(row)
      await repo.registerStudent({ studentId: row.id, yearId, grade, sectionId, actorId })
      return row.id
    },
    async importStudents(rows, yearId, actorId) {
      for (const { grade_level: grade, ...student } of rows) await repo.addStudent({ student, yearId, grade, sectionId: null, actorId })
      return rows.length
    },
    updateStudent: async (id, patch) => patchRow(t.students, id, patch),
    getEnrollment: async (student_id, school_year_id) => find(t.enrollments, { student_id, school_year_id }),
    async registerStudent({ studentId, yearId, grade, sectionId }) {
      open(yearId)
      unique(t.enrollments, (e) => e.student_id === studentId && e.school_year_id === yearId, 'This student is already registered for this school year.')
      t.enrollments.push({ student_id: studentId, school_year_id: yearId, grade_level: grade, section_id: sectionId, status: sectionId ? 'enrolled' : 'registered' })
    },
    async enrollStudents(ids, sectionId) {
      const section = find(t.sections, { id: sectionId })
      const rows = t.enrollments.filter((e) => ids.includes(e.student_id) && e.school_year_id === section.school_year_id && e.grade_level === section.grade_level && e.status === 'registered')
      if (rows.length !== ids.length) throw conflict('Some students are no longer waiting. Reload the list and try again.')
      for (const row of rows) Object.assign(row, { section_id: sectionId, status: 'enrolled' })
      return rows.length
    },
    async setEnrollmentStatus(student_id, school_year_id, status) {
      open(school_year_id)
      find(t.enrollments, { student_id, school_year_id }).status = status
    },
    listScans: async (student_id, scan_date) => t.scans.filter((s) => s.student_id === student_id && s.scan_date === scan_date),
    async addScan({ studentId, yearId, at, period, kind, lastId, guardId }) {
      open(yearId)
      if (find(t.enrollments, { student_id: studentId, school_year_id: yearId })?.status !== 'enrolled') throw notFound()
      const scan_date = new Date(new Date(at).getTime() + 8 * 3600000).toISOString().slice(0, 10)
      const last = t.scans.filter((s) => s.student_id === studentId && s.scan_date === scan_date).at(-1)
      if ((last?.id ?? null) !== lastId) return null
      const id = t.scans.length + 1
      t.scans.push({ id, student_id: studentId, school_year_id: yearId, scan_date, scanned_at: at, period, kind, recorded_by: guardId })
      return id
    },
    // The real counting is in the database. These only record what was asked.
    async attendanceReport(args) {
      calls.push(args)
      return { days: [], sections: [], first_scan: null }
    },
    attendanceNames: async () => [],
    listNoClassDays: async (yearId) => t.noClass.filter((d) => d.school_year_id === yearId),
    getNoClassDay: async (school_year_id, day) => find(t.noClass, { school_year_id, day }),
    async addNoClassDays(rows) {
      const added = rows
        .filter((row) => !find(t.noClass, { school_year_id: row.school_year_id, day: row.day }))
        .map((row) => ({ id: randomUUID(), ...row }))
      t.noClass.push(...added)
      return added
    },
    async deleteNoClassDay(id, school_year_id) {
      const row = find(t.noClass, { id, school_year_id })
      t.noClass = t.noClass.filter((d) => d !== row)
      return row
    },
    listIssuances: async (type) =>
      t.issuances
        .filter((i) => !type || i.type === type)
        .sort((a, b) => b.year - a.year || b.number - a.number)
        .map(({ id, type: kind, year, number, title, link }) => ({ id, type: kind, year, number, title, link })),
    getIssuance: async (id) => find(t.issuances, { id }),
    findIssuance: async ({ type, year, number }) => find(t.issuances, { type, year, number }),
    async insertIssuance(issuance) {
      const row = { id: randomUUID(), ...issuance }
      t.issuances.push(row)
      return row
    },
    updateIssuance: async (id, patch) => void patchRow(t.issuances, id, patch),
    async deleteIssuance(id) {
      const row = find(t.issuances, { id })
      t.issuances = t.issuances.filter((i) => i !== row)
      return row
    },
    yearCounts: async (yearId) => ({
      sections: t.sections.filter((s) => s.school_year_id === yearId).length,
      by_grade: [7, 8, 9, 10, 11, 12].map((grade_level) => {
        const rows = t.enrollments.filter((e) => e.school_year_id === yearId && e.grade_level === grade_level)
        return {
          grade_level,
          registered: rows.filter((e) => ['registered', 'enrolled'].includes(e.status)).length,
          enrolled: rows.filter((e) => e.status === 'enrolled').length,
        }
      }),
    }),
    audit: async (entry) => void t.audit.push(entry),
  }

  const auth = {
    async verifyPassword(email, password) {
      const profile = find(t.profiles, { email })
      return profile && passwords.get(profile.id) === password ? { userId: profile.id, closed: Promise.resolve() } : null
    },
    async createUser(email, password) {
      unique(t.profiles, (p) => p.email === email, 'This email already has an account.')
      const id = randomUUID()
      passwords.set(id, password)
      return id
    },
    setPassword: async (id, password) => void passwords.set(id, password),
    deleteUser: async (id) => void passwords.delete(id),
  }

  const photos = {
    async upload(buffer) {
      const id = randomUUID()
      images.set(id, buffer)
      return id
    },
    remove: async (id) => void images.delete(id),
    read: async (id) => images.get(id),
  }

  return { repo, auth, photos, tables: t, images, calls }
}

export const sampleStudent = (n, more = {}) => ({
  lrn: String(n).padStart(12, '0'),
  last_name: 'Santos',
  first_name: 'Ana',
  sex: 'Female',
  birthdate: '2014-01-01',
  barangay: 'Sample',
  municipality: 'Sample',
  province: 'Sample',
  guardian_name: 'Sample Guardian',
  guardian_contact: '09000000000',
  grade_level: 7,
  ...more,
})

// One principal, one registrar, two advisers, an active year and two sections.
export async function seed({ repo, auth }) {
  const people = {}
  for (const [key, role, first, last] of [
    ['principal', 'principal', 'Principal', 'One'],
    ['registrar', 'registrar', 'Registrar', 'One'],
    ['adviser', 'adviser', 'Adviser', 'One'],
    ['adviser2', 'adviser', 'Adviser', 'Two'],
    ['guard', 'guard', 'Guard', 'One'],
  ]) {
    const email = `${key}@example.com`
    const id = await auth.createUser(email, `${key}-sample-pass`)
    people[key] = await repo.insertProfile({ id, first_name: first, last_name: last, email, role, must_change_password: false })
  }
  const year = await repo.insertYear({ name: '2026-2027', starts_on: '2026-06-01', ends_on: '2027-03-31' })
  await repo.activateYear(year.id)
  const section = (grade_level, name, adviser_id) => repo.insertSection({ school_year_id: year.id, grade_level, name, strand: null, adviser_id })
  return { ...people, year, sectionA: await section(7, 'Sample A', people.adviser.id), sectionB: await section(8, 'Sample B', people.adviser2.id) }
}
