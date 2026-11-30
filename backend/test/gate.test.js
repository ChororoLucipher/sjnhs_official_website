import assert from 'node:assert/strict'
import { after, beforeEach, describe, test } from 'node:test'
import { createApp } from '../src/createApp.js'
import { decideScan, schoolTime } from '../src/services/gateRules.js'
import { createFakes, listen, ORIGIN, sampleStudent, seed, testConfig } from './fakes.js'

// Philippine time on a fixed day.
const manila = (time) => new Date(`2026-12-01T${time}${time.length === 5 ? ':00' : ''}+08:00`)

// Runs scans through one day and describes what each one does.
function day(...times) {
  const scans = []
  return times.map((time) => {
    const decision = decideScan(manila(time), scans)
    if (decision.result !== 'recorded') return decision.result
    scans.push({ ...decision, scanned_at: manila(time).toISOString() })
    return `${decision.period} ${decision.kind}`
  })
}

describe('gate times', () => {
  test('uses the Philippine date and time', () => {
    assert.deepEqual(schoolTime('2026-11-30T22:45:00Z'), { date: '2026-12-01', minute: 405 })
  })
  test('a normal day', () => {
    assert.deepEqual(day('06:45', '11:40', '12:20', '16:30'), ['morning in', 'morning out', 'afternoon in', 'afternoon out'])
  })
  test('opens at 6:00 AM', () => {
    assert.deepEqual(day('05:59', '06:00'), ['closed', 'morning in'])
  })
  test('needs 10 minutes between scans, then switches in and out', () => {
    assert.deepEqual(day('06:00', '06:09', '06:10', '06:20'), ['morning in', 'repeat', 'morning out', 'morning in'])
    assert.deepEqual(day('06:45:50', '06:54:59', '06:55:00'), ['morning in', 'repeat', 'morning out'])
  })
  test('the morning ends at 11:30, then only time out until 12:00', () => {
    assert.deepEqual(day('11:30', '11:40'), ['morning in', 'morning out'])
    assert.deepEqual(day('11:31', '11:59', '12:00'), ['closed', 'closed', 'afternoon in'])
    assert.deepEqual(day('07:00', '11:31', '11:45'), ['morning in', 'morning out', 'closed'])
  })
  test('the first afternoon scan is always time in', () => {
    assert.deepEqual(day('07:00', '12:40', '16:30'), ['morning in', 'afternoon in', 'afternoon out'])
    assert.deepEqual(day('07:00', '11:55', '12:01', '12:05'), ['morning in', 'morning out', 'repeat', 'afternoon in'])
  })
  test('time in ends at 2:30 PM, then only time out', () => {
    assert.deepEqual(day('14:30', '14:40'), ['afternoon in', 'afternoon out'])
    assert.deepEqual(day('14:31'), ['closed'])
    assert.deepEqual(day('12:00', '13:00', '15:00'), ['afternoon in', 'afternoon out', 'closed'])
    assert.deepEqual(day('07:00', '17:00'), ['morning in', 'afternoon out'])
  })
})

let server
let base
let fakes
let data
let now
async function call(method, path, { cookie, body } = {}) {
  const headers = { origin: ORIGIN, ...(cookie && { cookie }), ...(body && { 'content-type': 'application/json' }) }
  const res = await fetch(base + path, { method, headers, body: body && JSON.stringify(body) })
  const json = (res.headers.get('content-type') ?? '').includes('json')
  return { status: res.status, headers: res.headers, data: json ? await res.json() : Buffer.from(await res.arrayBuffer()) }
}
async function login(who, password = `${who}-sample-pass`) {
  const res = await call('POST', '/api/auth/login', { body: { email: `${who}@example.com`, password } })
  return { ...res, cookie: res.headers.get('set-cookie')?.split(';')[0] }
}
async function addStudent(n, { enrolled = true, ...more } = {}) {
  const { grade_level: grade, ...student } = sampleStudent(n, more)
  const id = await fakes.repo.addStudent({
    student, yearId: data.year.id, grade, sectionId: enrolled ? data.sectionA.id : null, actorId: data.registrar.id,
  })
  return fakes.repo.getStudent(id)
}

beforeEach(async () => {
  fakes = createFakes()
  data = await seed(fakes)
  now = manila('06:45')
  if (server) await new Promise((resolve) => server.close(resolve))
  server = await listen(createApp({ ...fakes, config: testConfig, clock: () => now }))
  base = `http://127.0.0.1:${server.address().port}`
})
after(() => server.close())

describe('gate scans', () => {
  let cookie
  const scan = (code) => call('POST', '/api/gate/scan', { cookie, body: { code } })
  beforeEach(async () => {
    cookie = (await login('guard')).cookie
  })

  test('shows and records an enrolled student without private details', async () => {
    const student = await addStudent(1)
    const res = await scan(` ${student.qr_token.toUpperCase()} `)
    assert.equal(res.status, 200)
    assert.equal(res.data.result, 'recorded')
    assert.deepEqual(res.data.scan, { period: 'morning', kind: 'in', scanned_at: now.toISOString() })
    assert.deepEqual(Object.keys(res.data.student).sort(), ['first_name', 'has_photo', 'id', 'last_name', 'middle_name', 'section', 'suffix'].filter((k) => k in res.data.student))
    assert.deepEqual(res.data.student.section, { grade_level: 7, name: 'Sample A' })
    assert.doesNotMatch(JSON.stringify(res.data), /000000000001|qr_token|guardian|birthdate/)
    assert.equal(fakes.tables.scans.length, 1)
    assert.equal(fakes.tables.scans[0].recorded_by, data.guard.id)
  })
  test('a repeat scan records nothing', async () => {
    const student = await addStudent(1)
    await scan(student.qr_token)
    now = manila('06:50')
    const res = await scan(student.qr_token)
    assert.equal(res.data.result, 'repeat')
    assert.equal(res.data.scan.kind, 'in')
    assert.equal(fakes.tables.scans.length, 1)
  })
  test('two scanners at the same moment record only once', async () => {
    const student = await addStudent(1)
    const results = await Promise.all([scan(student.qr_token), scan(student.qr_token)])
    assert.deepEqual(results.map((r) => r.data.result).sort(), ['recorded', 'repeat'])
    assert.equal(fakes.tables.scans.length, 1)
  })
  test('each day starts again', async () => {
    const student = await addStudent(1)
    await scan(student.qr_token)
    now = new Date('2026-12-02T06:45:00+08:00')
    assert.equal((await scan(student.qr_token)).data.scan.kind, 'in')
  })
  test('outside the hours it shows why and records nothing', async () => {
    const student = await addStudent(1)
    now = manila('15:00')
    const res = await scan(student.qr_token)
    assert.deepEqual([res.data.result, res.data.reason], ['closed', 'Time in closed at 2:30 PM.'])
    assert.equal(fakes.tables.scans.length, 0)
  })
  test('rejects anyone not truly enrolled, with no student information', async () => {
    const waiting = await addStudent(1, { enrolled: false })
    const left = await addStudent(2)
    await fakes.repo.setEnrollmentStatus(left.id, data.year.id, 'transferred')
    const replaced = await addStudent(3)
    const oldToken = replaced.qr_token
    await fakes.repo.updateStudent(replaced.id, { qr_token: crypto.randomUUID() })
    for (const code of [waiting.qr_token, left.qr_token, oldToken, crypto.randomUUID(), '000000000001', 'hello']) {
      assert.deepEqual((await scan(code)).data, { result: 'rejected' }, code)
    }
    assert.equal(fakes.tables.scans.length, 0)
    assert.equal((await scan('')).status, 400)
  })
  test('last year students are rejected in the new year', async () => {
    const student = await addStudent(1)
    const next = await fakes.repo.insertYear({ name: '2027-2028', starts_on: '2027-06-01', ends_on: '2028-03-31' })
    await fakes.repo.activateYear(next.id)
    assert.deepEqual((await scan(student.qr_token)).data, { result: 'rejected' })
  })
  test('photos only for enrolled students, and never kept in the browser', async () => {
    const student = await addStudent(1)
    const photo = (id) => call('GET', `/api/gate/students/${id}/photo`, { cookie })
    assert.equal((await photo(student.id)).status, 404)
    await fakes.repo.updateStudent(student.id, { photo_public_id: await fakes.photos.upload(Buffer.from('photo')) })
    const res = await photo(student.id)
    assert.equal(res.status, 200)
    assert.equal(res.headers.get('cache-control'), 'no-store')
    await fakes.repo.setEnrollmentStatus(student.id, data.year.id, 'dropped')
    assert.equal((await photo(student.id)).status, 404)
  })
  test('only the guard can scan, and a guard reaches nothing else', async () => {
    for (const who of ['principal', 'registrar', 'adviser']) {
      const other = (await login(who)).cookie
      assert.equal((await call('POST', '/api/gate/scan', { cookie: other, body: { code: 'x' } })).status, 403)
    }
    assert.equal((await call('POST', '/api/gate/scan', { body: { code: 'x' } })).status, 401)
    const student = await addStudent(1)
    for (const path of ['/students', `/students/${student.id}`, `/students/${student.id}/photo`, `/students/${student.id}/qr`, '/my-section', '/my-section/qr-codes', '/users', '/guards', '/advisers', '/dashboard', '/school-years', '/sections']) {
      assert.equal((await call('GET', `/api${path}`, { cookie })).status, 403, path)
    }
  })
  test('the guard stays logged in for 14 hours, others are logged out after 30 idle minutes', async () => {
    const minutes = async (who) => {
      const { headers } = await login(who)
      const expires = headers.get('set-cookie').match(/Expires=([^;]+)/)[1]
      return Math.round((new Date(expires) - Date.now()) / 60000)
    }
    assert.equal(await minutes('guard'), 14 * 60)
    assert.equal(await minutes('adviser'), 30)
  })
})

describe('guard accounts', () => {
  const body = { first_name: 'New', last_name: 'Guard', email: 'newguard@example.com', temporary_password: 'temporary-pass' }

  test('only the principal creates and deactivates guards', async () => {
    for (const who of ['registrar', 'adviser', 'guard']) {
      const other = (await login(who)).cookie
      assert.equal((await call('POST', '/api/guards', { cookie: other, body })).status, 403)
      assert.equal((await call('PATCH', `/api/guards/${data.guard.id}`, { cookie: other, body: { is_active: false } })).status, 403)
    }
    const { cookie } = await login('principal')
    const created = await call('POST', '/api/guards', { cookie, body })
    assert.equal(created.status, 201)
    assert.equal(created.data.role, 'guard')
    const first = await login('newguard', 'temporary-pass')
    assert.equal((await call('POST', '/api/gate/scan', { cookie: first.cookie, body: { code: 'x' } })).data.error.code, 'PASSWORD_CHANGE_REQUIRED')
    assert.deepEqual((await call('GET', '/api/guards', { cookie })).data.map((g) => g.role), ['guard', 'guard'])
  })
  test('deactivating a guard logs them out, and works only on guards', async () => {
    const guard = (await login('guard')).cookie
    const { cookie } = await login('principal')
    const set = (id, is_active) => call('PATCH', `/api/guards/${id}`, { cookie, body: { is_active } })
    assert.equal((await set(data.adviser.id, false)).status, 404)
    assert.equal((await set(data.guard.id, false)).status, 204)
    assert.equal((await call('POST', '/api/gate/scan', { cookie: guard, body: { code: 'x' } })).status, 401)
    assert.equal((await login('guard')).status, 401)
    assert.equal((await set(data.guard.id, true)).status, 204)
    assert.equal((await login('guard')).status, 200)
  })
})
