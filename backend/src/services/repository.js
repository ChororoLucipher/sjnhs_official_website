import { createClient } from '@supabase/supabase-js'
import { AppError, conflict, notFound } from '../lib/errors.js'

const PROFILE = 'id, first_name, last_name, email, role, is_active, must_change_password'
const STUDENT =
  'id, lrn, last_name, first_name, middle_name, suffix, sex, birthdate, house_street, barangay, municipality, province, guardian_name, guardian_contact, photo_public_id, qr_token, created_by, created_at'
const YEAR = 'id, name, starts_on, ends_on, status'
const SECTION = 'id, school_year_id, grade_level, name, strand, adviser_id'
const ISSUANCE = 'id, type, year, number, title, link'
const ENROLLMENT = 'student_id, school_year_id, grade_level, section_id, status'

const uniqueMessages = {
  students_lrn_key: 'This LRN already exists.',
  enrollments_student_id_school_year_id_key: 'This student is already registered for this school year.',
  school_years_name_key: 'This school year already exists.',
  sections_name_per_grade: 'This grade level already has a section with that name.',
  sections_one_per_adviser: 'This adviser already has a section this school year.',
  issuances_number_once: 'This number is already used for this type and year.',
  profiles_email_key: 'This email already has an account.',
  profiles_one_principal: 'There is already an active principal account.',
}

// Turns database errors into safe messages. Unknown ones stay internal.
export function translateError(error) {
  const message = error.message ?? ''
  if (error.code === '23505') {
    const name = Object.keys(uniqueMessages).find((key) => message.includes(key))
    return conflict(uniqueMessages[name] ?? 'This record already exists.')
  }
  if (error.code === '23503') return conflict('This does not match the section, grade level or school year.')
  if (message.includes('YEAR_CLOSED')) return conflict('This school year is closed and cannot be changed.')
  if (message.includes('NOT_WAITING')) return conflict('Some students are no longer waiting. Reload the list and try again.')
  if (message.includes('NOT_FOUND')) return notFound()
  return Object.assign(new AppError(500, 'DATABASE', 'Database error'), { cause: error })
}

const unwrap = async (query) => {
  const { data, error } = await query
  if (error) throw translateError(error)
  return data
}

const noStore = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }

export function createRepository({ url, secretKey }) {
  const db = createClient(url, secretKey, noStore)
  const rpc = (name, args) => unwrap(db.rpc(name, args))
  const one = (table, columns, match) => unwrap(db.from(table).select(columns).match(match).maybeSingle())

  return {
    getProfileByEmail: (email) => one('profiles', PROFILE, { email }),
    getProfile: (id) => one('profiles', PROFILE, { id }),
    listProfiles: () => unwrap(db.from('profiles').select(PROFILE).order('last_name').order('first_name')),
    insertProfile: (profile) => unwrap(db.from('profiles').insert(profile).select(PROFILE).single()),
    updateProfile: (id, patch) => unwrap(db.from('profiles').update(patch).eq('id', id).select(PROFILE).maybeSingle()),

    createSession: (session) => unwrap(db.from('sessions').insert(session)),
    getSession: (token_hash) => one('sessions', 'user_id, expires_at', { token_hash }),
    deleteSession: (token_hash) => unwrap(db.from('sessions').delete().eq('token_hash', token_hash)),
    deleteUserSessions: (userId) => unwrap(db.from('sessions').delete().eq('user_id', userId)),

    listYears: () => unwrap(db.from('school_years').select(YEAR).order('name', { ascending: false })),
    getYear: (id) => one('school_years', YEAR, { id }),
    getActiveYear: () => one('school_years', YEAR, { status: 'active' }),
    insertYear: (year) => unwrap(db.from('school_years').insert(year).select(YEAR).single()),
    activateYear: (p_year, p_actor) => rpc('activate_school_year', { p_year, p_actor }),

    listSections: (p_year) => rpc('list_sections', { p_year }),
    getSection: (id) => one('sections', SECTION, { id }),
    getAdviserSection: (school_year_id, adviser_id) => one('sections', SECTION, { school_year_id, adviser_id }),
    insertSection: (section) => unwrap(db.from('sections').insert(section).select(SECTION).single()),
    updateSection: (id, patch) => unwrap(db.from('sections').update(patch).eq('id', id).select(SECTION).maybeSingle()),

    searchStudents: ({ yearId, q, grade, sectionId, status, limit, offset }) =>
      rpc('search_students', {
        p_year: yearId,
        p_q: q ?? '',
        p_grade: grade ?? null,
        p_section: sectionId ?? null,
        p_status: status ?? null,
        p_limit: limit,
        p_offset: offset,
      }),
    getQrTokens: (ids) => unwrap(db.from('students').select('id, qr_token').in('id', ids)),
    getStudent: (id) => one('students', STUDENT, { id }),
    findStudentByLrn: (lrn) => one('students', STUDENT, { lrn }),
    findStudentByQr: (qr_token) => one('students', STUDENT, { qr_token }),
    existingLrns: async (lrns) =>
      (await unwrap(db.from('students').select('lrn').in('lrn', lrns))).map((row) => row.lrn),
    addStudent: ({ student, yearId, grade, sectionId, actorId }) =>
      rpc('add_student', { p_student: student, p_year: yearId, p_grade: grade, p_section: sectionId, p_actor: actorId }),
    importStudents: (p_rows, p_year, p_actor) => rpc('import_students', { p_rows, p_year, p_actor }),
    updateStudent: (id, patch) =>
      unwrap(
        db
          .from('students')
          .update({ ...patch, updated_at: new Date().toISOString() })
          .eq('id', id)
          .select(STUDENT)
          .maybeSingle(),
      ),
    getEnrollment: (student_id, school_year_id) => one('enrollments', ENROLLMENT, { student_id, school_year_id }),
    registerStudent: ({ studentId, yearId, grade, sectionId, actorId }) =>
      rpc('register_student', { p_student: studentId, p_year: yearId, p_grade: grade, p_section: sectionId, p_actor: actorId }),
    enrollStudents: (p_students, p_section, p_actor) => rpc('enroll_students', { p_students, p_section, p_actor }),
    setEnrollmentStatus: (student_id, school_year_id, status) =>
      unwrap(db.from('enrollments').update({ status }).match({ student_id, school_year_id })),

    listScans: (student_id, scan_date) =>
      unwrap(
        db.from('attendance_scans').select('id, scanned_at, period, kind').match({ student_id, scan_date }).order('scanned_at').order('id'),
      ),
    // Returns null when another scan was saved first.
    addScan: ({ studentId, yearId, at, period, kind, lastId, guardId }) =>
      rpc('add_scan', {
        p_student: studentId,
        p_year: yearId,
        p_at: at,
        p_period: period,
        p_kind: kind,
        p_last: lastId,
        p_guard: guardId,
      }),

    attendanceReport: ({ yearId, from, to, chartDays, now }) =>
      rpc('attendance_report', { p_year: yearId, p_from: from, p_to: to, p_chart_days: chartDays, p_now: now }),
    attendanceNames: ({ yearId, sectionId, day, now }) =>
      rpc('attendance_names', { p_year: yearId, p_section: sectionId, p_day: day, p_now: now }),
    listNoClassDays: (school_year_id) =>
      unwrap(db.from('no_class_days').select('id, day, reason').match({ school_year_id }).order('day', { ascending: false })),
    getNoClassDay: (school_year_id, day) => one('no_class_days', 'reason', { school_year_id, day }),
    // Days already on the list are left as they are.
    addNoClassDays: (rows) =>
      unwrap(db.from('no_class_days').upsert(rows, { onConflict: 'school_year_id,day', ignoreDuplicates: true }).select('id')),
    deleteNoClassDay: (id, school_year_id) =>
      unwrap(db.from('no_class_days').delete().match({ id, school_year_id }).select('id, day').maybeSingle()),

    // Newest first.
    listIssuances: (type) => {
      const query = db.from('issuances').select(ISSUANCE)
      const chosen = type ? query.eq('type', type) : query
      return unwrap(chosen.order('year', { ascending: false }).order('number', { ascending: false }))
    },
    getIssuance: (id) => one('issuances', ISSUANCE, { id }),
    findIssuance: ({ type, year, number }) => one('issuances', 'id', { type, year, number }),
    insertIssuance: (issuance) => unwrap(db.from('issuances').insert(issuance).select(ISSUANCE).single()),
    updateIssuance: (id, patch) =>
      unwrap(db.from('issuances').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', id)),
    deleteIssuance: (id) => unwrap(db.from('issuances').delete().eq('id', id).select(ISSUANCE).maybeSingle()),

    yearCounts: (p_year) => rpc('year_counts', { p_year }),
    audit: (entry) => unwrap(db.from('audit_logs').insert(entry)),
  }
}

// Passwords stay in Supabase Auth. They are never stored in our tables or logs.
export function createAuthProvider({ url, publishableKey, secretKey }) {
  const admin = createClient(url, secretKey, noStore).auth.admin
  const check = ({ data, error }) => {
    if (!error) return data
    if (error.code === 'email_exists') throw conflict('This email already has an account.')
    if (error.code === 'weak_password') throw new AppError(400, 'BAD_REQUEST', 'Choose a stronger password.')
    throw Object.assign(new AppError(500, 'AUTH', 'Account service error'), { cause: error })
  }

  return {
    // Returns the user's id, or null when the password is wrong. `closed` ends when Supabase's own unused
    // session is closed, so the caller can do other work meanwhile.
    async verifyPassword(email, password) {
      const client = createClient(url, publishableKey, noStore)
      const { data, error } = await client.auth.signInWithPassword({ email, password })
      if (error) {
        if (error.status === 400) return null
        throw Object.assign(new AppError(503, 'AUTH', 'Login is unavailable right now. Try again.'), { cause: error })
      }
      return { userId: data.user.id, closed: client.auth.signOut({ scope: 'local' }).catch(() => {}) }
    },
    createUser: async (email, password) => check(await admin.createUser({ email, password, email_confirm: true })).user.id,
    setPassword: async (id, password) => void check(await admin.updateUserById(id, { password })),
    deleteUser: async (id) => void check(await admin.deleteUser(id)),
  }
}
