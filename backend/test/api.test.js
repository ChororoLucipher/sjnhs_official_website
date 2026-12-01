import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { after, beforeEach, describe, test } from 'node:test'
import { createApp } from '../src/createApp.js'
import { loadConfig } from '../src/config/config.js'
import { importHeaders, parseCsv } from '../src/services/importer.js'
import { createFakes, listen, ORIGIN, sampleStudent, seed, testConfig } from './fakes.js'

let server
let base
let fakes
let data

const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(20)])

async function call(method, path, { cookie, body, form, origin = ORIGIN } = {}) {
  const headers = { ...(origin && { origin }), ...(cookie && { cookie }), ...(body && { 'content-type': 'application/json' }) }
  const res = await fetch(base + path, { method, headers, body: form ?? (body && JSON.stringify(body)) })
  const type = res.headers.get('content-type') ?? ''
  return { status: res.status, headers: res.headers, data: type.includes('json') ? await res.json() : Buffer.from(await res.arrayBuffer()) }
}
async function login(who, password = `${who}-sample-pass`) {
  const res = await call('POST', '/api/auth/login', { body: { email: `${who}@example.com`, password } })
  return { ...res, cookie: res.headers.get('set-cookie')?.split(';')[0] }
}
const cookieOf = async (who) => (await login(who)).cookie
const fileForm = (field, content, name) => {
  const form = new FormData()
  form.append(field, new Blob([content]), name)
  return form
}
const quietly = async (work) => {
  const original = console.error
  console.error = () => {}
  try {
    return await work()
  } finally {
    console.error = original
  }
}

beforeEach(async () => {
  fakes = createFakes()
  data = await seed(fakes)
  if (server) await new Promise((resolve) => server.close(resolve))
  server = await listen(createApp({ ...fakes, config: testConfig }))
  base = `http://127.0.0.1:${server.address().port}`
})
after(() => server?.close())

describe('login and sessions', () => {
  test('logs in with a protected cookie and never returns a password', async () => {
    const res = await login('registrar')
    assert.equal(res.status, 200)
    assert.match(res.headers.get('set-cookie'), /HttpOnly/)
    assert.match(res.headers.get('set-cookie'), /SameSite=Strict/)
    assert.doesNotMatch(JSON.stringify(res.data), /sample-pass/)
    assert.equal(fakes.tables.sessions[0].token_hash.length, 64)
    assert.ok(!res.cookie.includes(fakes.tables.sessions[0].token_hash))
  })
  test('login returns what the first page needs, in one request', async () => {
    const { data: adviser } = await login('adviser')
    assert.equal(adviser.user.role, 'adviser')
    assert.equal(adviser.school_year.id, data.year.id)
    assert.equal(adviser.section.id, data.sectionA.id)
    assert.equal((await login('principal')).data.section, null)
  })
  test('refuses a login whose password and profile belong to different users', async () => {
    const original = fakes.auth.verifyPassword
    fakes.auth.verifyPassword = async () => ({ userId: data.principal.id, closed: Promise.resolve() })
    assert.equal((await login('adviser')).status, 401)
    assert.equal(fakes.tables.sessions.length, 0)
    fakes.auth.verifyPassword = original
  })
  test('rejects wrong passwords, inactive users, missing cookies and ended sessions', async () => {
    assert.equal((await login('registrar', 'wrong-password')).status, 401)
    data.adviser.is_active = false
    assert.equal((await login('adviser')).status, 401)
    assert.equal((await call('GET', '/api/students')).status, 401)
    const cookie = await cookieOf('registrar')
    fakes.tables.sessions[0].expires_at = new Date(0).toISOString()
    assert.equal((await call('GET', '/api/students', { cookie })).status, 401)
  })
  test('limits repeated wrong passwords', async () => {
    for (let i = 0; i < 8; i += 1) await login('adviser', 'wrong-password')
    assert.equal((await login('adviser')).status, 429)
    assert.equal((await login('registrar')).status, 200)
  })
  test('blocks changes from another website', async () => {
    const cookie = await cookieOf('registrar')
    const body = sampleStudent(1)
    assert.equal((await call('POST', '/api/students', { cookie, body, origin: 'https://evil.example' })).status, 403)
    assert.equal((await call('POST', '/api/students', { cookie, body, origin: null })).status, 403)
  })
  test('logout ends the session', async () => {
    const cookie = await cookieOf('registrar')
    assert.equal((await call('POST', '/api/auth/logout', { cookie })).status, 204)
    assert.equal((await call('GET', '/api/auth/me', { cookie })).status, 401)
  })
})

describe('roles', () => {
  test('each role only reaches its own functions', async () => {
    const id = data.adviser.id
    const rules = [
      ['GET', '/api/students', ['registrar']],
      ['POST', '/api/students', ['registrar', 'adviser']],
      ['GET', '/api/students/import/template', ['registrar']],
      ['GET', '/api/school-years', ['registrar']],
      ['POST', '/api/school-years', ['registrar']],
      ['POST', '/api/sections', ['registrar']],
      ['GET', '/api/advisers', ['registrar']],
      ['POST', '/api/advisers', ['registrar']],
      ['GET', '/api/my-section', ['adviser']],
      ['POST', '/api/my-section/enroll', ['adviser']],
      ['GET', '/api/users', ['principal']],
      ['GET', '/api/guards', ['principal']],
      ['POST', '/api/guards', ['principal']],
      ['POST', '/api/gate/scan', ['guard']],
      ['POST', `/api/users/${id}/reset-password`, ['principal']],
      ['GET', '/api/dashboard', ['registrar', 'principal']],
    ]
    for (const who of ['principal', 'registrar', 'adviser', 'guard']) {
      const cookie = await cookieOf(who)
      for (const [method, path, allowed] of rules) {
        const { status } = await call(method, path, { cookie, body: method === 'POST' ? {} : undefined })
        assert.equal(status !== 403, allowed.includes(who), `${who} ${method} ${path} gave ${status}`)
      }
    }
  })
})

describe('students', () => {
  test('registrar adds a student who then waits for an adviser', async () => {
    const cookie = await cookieOf('registrar')
    const res = await call('POST', '/api/students', { cookie, body: sampleStudent(1) })
    assert.equal(res.status, 201)
    const { data: student } = await call('GET', `/api/students/${res.data.id}`, { cookie })
    assert.equal(student.enrollment.status, 'registered')
    assert.equal(student.added_by, 'Registrar')
    assert.equal(student.qr_token, undefined)
  })
  test('checks every field', async () => {
    const cookie = await cookieOf('registrar')
    const body = sampleStudent(1, { lrn: '123', birthdate: '2014-02-30', guardian_contact: '123', sex: 'X', last_name: ' ' })
    const res = await call('POST', '/api/students', { cookie, body })
    assert.equal(res.status, 400)
    assert.deepEqual(Object.keys(res.data.error.fields).sort(), ['birthdate', 'guardian_contact', 'last_name', 'lrn', 'sex'])
  })
  test('blocks a duplicate LRN for both roles', async () => {
    await call('POST', '/api/students', { cookie: await cookieOf('registrar'), body: sampleStudent(1) })
    for (const who of ['registrar', 'adviser']) {
      const res = await call('POST', '/api/students', { cookie: await cookieOf(who), body: sampleStudent(1) })
      assert.equal(res.status, 409)
      assert.match(res.data.error.fields.lrn, /Santos, Ana/)
    }
  })
  test('adviser adds only to their own grade, and can enroll at once', async () => {
    const cookie = await cookieOf('adviser')
    assert.equal((await call('POST', '/api/students', { cookie, body: sampleStudent(1, { grade_level: 8 }) })).status, 403)
    const { data: added } = await call('POST', '/api/students', { cookie, body: sampleStudent(2, { enroll_now: true }) })
    const { data: student } = await call('GET', `/api/students/${added.id}`, { cookie })
    assert.deepEqual(student.enrollment, { grade_level: 7, status: 'enrolled', section_name: 'Sample A' })
    assert.equal(student.added_by, 'Adviser One')
  })
  test("adviser cannot see or edit another section's student", async () => {
    const { data: added } = await call('POST', '/api/students', { cookie: await cookieOf('adviser'), body: sampleStudent(1, { enroll_now: true }) })
    const cookie = await cookieOf('adviser2')
    assert.equal((await call('GET', `/api/students/${added.id}`, { cookie })).status, 404)
    assert.equal((await call('PATCH', `/api/students/${added.id}`, { cookie, body: sampleStudent(1) })).status, 404)
    assert.equal((await call('GET', `/api/students/${added.id}/qr`, { cookie })).status, 403)
  })
  test('editing cannot change the LRN', async () => {
    const cookie = await cookieOf('registrar')
    const { data: added } = await call('POST', '/api/students', { cookie, body: sampleStudent(1) })
    assert.equal((await call('PATCH', `/api/students/${added.id}`, { cookie, body: sampleStudent(9, { first_name: 'Anna' }) })).status, 204)
    const { data: student } = await call('GET', `/api/students/${added.id}`, { cookie })
    assert.equal(student.lrn, sampleStudent(1).lrn)
    assert.equal(student.first_name, 'Anna')
  })
  test('adviser enrolls waiting students once, only from their grade', async () => {
    const registrar = await cookieOf('registrar')
    const seven = (await call('POST', '/api/students', { cookie: registrar, body: sampleStudent(1) })).data.id
    const eight = (await call('POST', '/api/students', { cookie: registrar, body: sampleStudent(2, { grade_level: 8 }) })).data.id
    const cookie = await cookieOf('adviser')
    assert.deepEqual((await call('GET', '/api/my-section', { cookie })).data.waiting.map((s) => s.id), [seven])
    const enroll = (ids) => call('POST', '/api/my-section/enroll', { cookie, body: { student_ids: ids } })
    assert.equal((await enroll([eight])).status, 409)
    assert.deepEqual((await enroll([seven])).data, { enrolled: 1 })
    assert.equal((await enroll([seven])).status, 409)
  })
  test('search, filters and status changes', async () => {
    const cookie = await cookieOf('registrar')
    const { data: added } = await call('POST', '/api/students', { cookie, body: sampleStudent(1) })
    await call('POST', '/api/students', { cookie, body: sampleStudent(2, { last_name: 'Reyes', grade_level: 8 }) })
    assert.equal((await call('GET', '/api/students?q=reyes', { cookie })).data.total, 1)
    assert.equal((await call('GET', '/api/students?grade=7', { cookie })).data.total, 1)
    assert.equal((await call('GET', '/api/students?status=bad', { cookie })).status, 400)
    const mark = (status) => call('POST', `/api/students/${added.id}/status`, { cookie, body: { status } })
    assert.equal((await mark('enrolled')).status, 400)
    assert.equal((await mark('transferred')).status, 204)
    assert.equal((await mark('dropped')).status, 409)
  })
  test("adviser prints QR codes only for students enrolled in their own section", async () => {
    const registrar = await cookieOf('registrar')
    const add = async (n, more) => (await call('POST', '/api/students', { cookie: registrar, body: sampleStudent(n, more) })).data.id
    const [mine, left] = [await add(1), await add(2)]
    await add(3) // still waiting
    const other = await add(4, { grade_level: 8 })
    const cookie = await cookieOf('adviser')
    await call('POST', '/api/my-section/enroll', { cookie, body: { student_ids: [mine, left] } })
    await call('POST', '/api/my-section/enroll', { cookie: await cookieOf('adviser2'), body: { student_ids: [other] } })
    await call('POST', `/api/students/${left}/status`, { cookie: registrar, body: { status: 'transferred' } })

    const res = await call('GET', '/api/my-section/qr-codes', { cookie })
    assert.equal(res.status, 200)
    assert.equal(res.headers.get('cache-control'), 'no-store')
    assert.deepEqual(res.data.students.map((s) => s.id), [mine])
    assert.match(res.data.students[0].qr, /^data:image\/png;base64,/)
    assert.equal(res.data.students[0].qr_token, undefined)
    const single = await call('GET', `/api/students/${mine}/qr`, { cookie: registrar })
    assert.equal(res.data.students[0].qr, `data:image/png;base64,${single.data.toString('base64')}`)

    for (const who of ['registrar', 'principal']) {
      assert.equal((await call('GET', '/api/my-section/qr-codes', { cookie: await cookieOf(who) })).status, 403)
    }
    assert.equal((await call('GET', '/api/my-section/qr-codes')).status, 401)
    assert.equal((await call('GET', `/api/students/${mine}/qr`, { cookie })).status, 403)
    assert.equal((await call('POST', `/api/students/${mine}/replace-qr`, { cookie })).status, 403)
  })
  test('QR is an image and can be replaced', async () => {
    const cookie = await cookieOf('registrar')
    const { data: added } = await call('POST', '/api/students', { cookie, body: sampleStudent(1) })
    const first = await call('GET', `/api/students/${added.id}/qr`, { cookie })
    assert.equal(first.headers.get('content-type'), 'image/png')
    await call('POST', `/api/students/${added.id}/replace-qr`, { cookie })
    assert.ok(!first.data.equals((await call('GET', `/api/students/${added.id}/qr`, { cookie })).data))
  })
})

describe('photos', () => {
  let cookie
  let id
  const send = (content, name) => call('POST', `/api/students/${id}/photo`, { cookie, form: fileForm('photo', content, name) })
  beforeEach(async () => {
    cookie = await cookieOf('registrar')
    id = (await call('POST', '/api/students', { cookie, body: sampleStudent(1) })).data.id
  })
  test('saves to the photo store, keeps only a reference, and removes the old one', async () => {
    assert.equal((await send(PNG, 'a.png')).status, 204)
    assert.equal((await send(PNG, 'b.png')).status, 204)
    assert.equal(fakes.images.size, 1)
    assert.equal(typeof fakes.tables.students[0].photo_public_id, 'string')
    assert.ok((await call('GET', `/api/students/${id}/photo`, { cookie })).data.equals(PNG))
    const { data: student } = await call('GET', `/api/students/${id}`, { cookie })
    assert.equal(student.photo_public_id, undefined)
    assert.equal(student.has_photo, true)
  })
  test('rejects a disguised file and one over 4 MB', async () => {
    assert.equal((await send(Buffer.from('<script>alert(1)</script>'), 'photo.png')).status, 400)
    assert.equal((await send(Buffer.concat([PNG, Buffer.alloc(4 * 1024 * 1024)]), 'big.png')).status, 400)
  })
  test('cleans up when the reference cannot be saved', async () => {
    fakes.repo.updateStudent = async () => {
      throw new Error('down')
    }
    assert.equal((await quietly(() => send(PNG, 'a.png'))).status, 500)
    assert.equal(fakes.images.size, 0)
  })
})

describe('import', () => {
  const line = (n, more = {}) => {
    const s = sampleStudent(n, more)
    return [s.lrn, s.last_name, s.first_name, '', '', s.sex, s.birthdate, '', s.barangay, s.municipality, s.province, s.guardian_name, s.guardian_contact, s.grade_level]
      .map((v) => `"${v}"`)
      .join(',')
  }
  const csv = (...lines) => [importHeaders.join(','), ...lines].join('\r\n')
  const post = (path, cookie, content, name = 'students.csv') => call('POST', path, { cookie, form: fileForm('file', content, name) })

  test('checks first without saving, then saves only ready rows', async () => {
    const cookie = await cookieOf('registrar')
    await call('POST', '/api/students', { cookie, body: sampleStudent(1) })
    const file = csv(line(1), line(2), line(2), line(3, { lrn: '123' }), line(4, { grade_level: 'Grade 8', guardian_contact: '9000000000' }))
    const checked = await post('/api/students/import/check', cookie, file)
    assert.deepEqual(checked.data.rows.map((r) => r.ready), [false, true, false, false, true])
    assert.match(checked.data.rows[0].errors.join(), /already exists/)
    assert.match(checked.data.rows[2].errors.join(), /twice/)
    assert.equal(fakes.tables.students.length, 1)
    assert.deepEqual((await post('/api/students/import', cookie, file)).data, { saved: 2 })
    assert.equal(fakes.tables.students.length, 3)
  })
  test('rejects missing columns, empty files and other file types', async () => {
    const cookie = await cookieOf('registrar')
    assert.match((await post('/api/students/import/check', cookie, 'LRN,Name\n1,A')).data.error.message, /missing/)
    assert.match((await post('/api/students/import/check', cookie, csv())).data.error.message, /no students/)
    assert.equal((await post('/api/students/import/check', cookie, 'x', 'a.pdf')).status, 400)
    assert.equal((await post('/api/students/import/check', cookie, 'not excel', 'a.xlsx')).status, 400)
  })
  test('the Excel template downloads and is recognized', async () => {
    const cookie = await cookieOf('registrar')
    const template = await call('GET', '/api/students/import/template', { cookie })
    assert.deepEqual(template.data, await readFile(new URL('../assets/student-template.xlsx', import.meta.url)))
    assert.match((await post('/api/students/import/check', cookie, template.data, 't.xlsx')).data.error.message, /no students/)
  })
  test('reads quoted CSV values', () => {
    assert.deepEqual(parseCsv('﻿a,"b, ""c"""\n1,2'), [['a', 'b, "c"'], ['1', '2']])
  })
})

describe('school years and sections', () => {
  test('a new year starts empty, only one is active, and the old one is read-only', async () => {
    const cookie = await cookieOf('registrar')
    const { data: added } = await call('POST', '/api/students', { cookie, body: sampleStudent(1) })
    const body = { name: '2027-2028', starts_on: '2027-06-01', ends_on: '2028-03-31' }
    const { data: year } = await call('POST', '/api/school-years', { cookie, body })
    assert.equal(year.status, 'draft')
    assert.equal((await call('POST', '/api/school-years', { cookie, body })).status, 409)
    assert.equal((await call('POST', `/api/school-years/${year.id}/activate`, { cookie })).status, 204)
    const { data: years } = await call('GET', '/api/school-years', { cookie })
    assert.deepEqual(years.map((y) => y.status), ['active', 'closed'])
    assert.equal((await call('GET', '/api/students', { cookie })).data.total, 0)
    const old = { school_year_id: data.year.id, grade_level: 9, name: 'X' }
    assert.equal((await call('POST', '/api/sections', { cookie, body: old })).status, 409)
    // Returning student: found by LRN, then registered again.
    const again = await call('POST', '/api/students', { cookie, body: sampleStudent(1) })
    assert.equal(again.data.error.returning_student_id, added.id)
    assert.equal((await call('POST', `/api/students/${added.id}/register`, { cookie, body: { grade_level: 8 } })).status, 201)
    // Reopening makes the old year active again.
    assert.equal((await call('POST', `/api/school-years/${data.year.id}/activate`, { cookie })).status, 204)
    assert.equal((await call('GET', '/api/students', { cookie })).data.total, 1)
  })
  test('checks year names and dates', async () => {
    const cookie = await cookieOf('registrar')
    const make = (body) => call('POST', '/api/school-years', { cookie, body })
    assert.equal((await make({ name: '2027-2029', starts_on: '2027-06-01', ends_on: '2028-03-31' })).status, 400)
    assert.equal((await make({ name: '2027-2028', starts_on: '2027-06-01', ends_on: '2027-05-01' })).status, 400)
  })
  test('sections need a strand in Grades 11-12 and one free, active adviser', async () => {
    const cookie = await cookieOf('registrar')
    const make = (body) => call('POST', '/api/sections', { cookie, body })
    assert.equal((await make({ grade_level: 11, name: 'C' })).status, 400)
    assert.equal((await make({ grade_level: 11, name: 'C', strand: 'Sample' })).status, 201)
    assert.equal((await make({ grade_level: 9, name: 'D', adviser_id: data.adviser.id })).status, 409)
    assert.equal((await make({ grade_level: 9, name: 'D', adviser_id: data.registrar.id })).status, 400)
    assert.equal((await make({ grade_level: 7, name: 'sample a' })).status, 409)
  })
})

describe('accounts', () => {
  const body = { first_name: 'New', last_name: 'Adviser', email: 'New@Example.com', temporary_password: 'temporary-pass' }

  test('a new adviser must choose a new password before anything else', async () => {
    const cookie = await cookieOf('registrar')
    assert.equal((await call('POST', '/api/advisers', { cookie, body })).status, 201)
    assert.equal((await call('POST', '/api/advisers', { cookie, body })).status, 409)
    const first = await login('new', 'temporary-pass')
    assert.equal((await call('GET', '/api/my-section', { cookie: first.cookie })).data.error.code, 'PASSWORD_CHANGE_REQUIRED')
    const change = (p) => call('POST', '/api/auth/change-password', { cookie: first.cookie, body: { new_password: p } })
    assert.equal((await change('short')).status, 400)
    assert.equal((await change('temporary-pass')).status, 400)
    const changed = await change('a-brand-new-pass')
    assert.equal(changed.status, 204)
    const next = changed.headers.get('set-cookie').split(';')[0]
    assert.equal((await call('GET', '/api/auth/me', { cookie: next })).status, 200)
    assert.equal((await call('GET', '/api/auth/me', { cookie: first.cookie })).status, 401)
  })
  test('deactivating logs the adviser out', async () => {
    const adviser = await cookieOf('adviser')
    const registrar = await cookieOf('registrar')
    const set = (id) => call('PATCH', `/api/advisers/${id}`, { cookie: registrar, body: { is_active: false } })
    assert.equal((await set(data.principal.id)).status, 404)
    assert.equal((await set(data.adviser.id)).status, 204)
    assert.equal((await call('GET', '/api/auth/me', { cookie: adviser })).status, 401)
  })
  test('principal resets a password, which logs the user out and is recorded without the password', async () => {
    const adviser = await cookieOf('adviser')
    const cookie = await cookieOf('principal')
    const reset = (id) => call('POST', `/api/users/${id}/reset-password`, { cookie, body: { temporary_password: 'reset-sample-pass' } })
    assert.equal((await reset(data.adviser.id)).status, 204)
    assert.equal((await call('GET', '/api/auth/me', { cookie: adviser })).status, 401)
    assert.equal((await login('adviser')).status, 401)
    assert.equal((await login('adviser', 'reset-sample-pass')).data.user.must_change_password, true)
    assert.equal((await reset(data.principal.id)).status, 400)
    assert.doesNotMatch(JSON.stringify(fakes.tables.audit), /reset-sample-pass/)
  })
  test('users cannot change passwords without a reset', async () => {
    const cookie = await cookieOf('adviser')
    assert.equal((await call('POST', '/api/auth/change-password', { cookie, body: { new_password: 'another-pass-1' } })).status, 403)
  })
  test('a failed profile removes the unfinished account', async () => {
    const cookie = await cookieOf('registrar')
    let removed = 0
    fakes.repo.insertProfile = async () => {
      throw new Error('secret detail')
    }
    fakes.auth.deleteUser = async () => void (removed += 1)
    const res = await quietly(() => call('POST', '/api/advisers', { cookie, body }))
    assert.equal(res.status, 500)
    assert.equal(removed, 1)
    assert.doesNotMatch(JSON.stringify(res.data), /secret detail/)
  })
})

test('missing settings are reported by name only', () => {
  assert.throws(() => loadConfig({ SUPABASE_URL: 'hidden-value' }), (error) => {
    assert.match(error.message, /CLOUDINARY_API_SECRET/)
    assert.doesNotMatch(error.message, /hidden-value/)
    return true
  })
  const all = Object.fromEntries(
    ['SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_SECRET_KEY', 'CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET', 'FRONTEND_ORIGIN'].map((name) => [name, 'x']),
  )
  assert.throws(() => loadConfig(all), /Missing settings: JWT_SECRET/)
  assert.throws(() => loadConfig({ ...all, JWT_SECRET: 'too-short' }), (error) => !error.message.includes('too-short') && /32/.test(error.message))
})

