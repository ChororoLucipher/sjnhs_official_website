import assert from 'node:assert/strict'
import { after, beforeEach, describe, test } from 'node:test'
import { createApp } from '../src/createApp.js'
import { createFakes, listen, ORIGIN, seed, testConfig } from './fakes.js'

let server
let base
let fakes
let data
let now
let cookie
async function call(method, path, body, as = cookie) {
  const headers = { origin: ORIGIN, ...(as && { cookie: as }), ...(body && { 'content-type': 'application/json' }) }
  const res = await fetch(base + path, { method, headers, body: body && JSON.stringify(body) })
  const text = await res.text()
  return { status: res.status, headers: res.headers, data: text ? JSON.parse(text) : null }
}
async function login(who) {
  const res = await call('POST', '/api/auth/login', { email: `${who}@example.com`, password: `${who}-sample-pass` }, null)
  return res.headers.get('set-cookie').split(';')[0]
}

beforeEach(async () => {
  fakes = createFakes()
  data = await seed(fakes)
  now = new Date('2026-12-02T15:00:00+08:00') // a Wednesday
  if (server) await new Promise((resolve) => server.close(resolve))
  server = await listen(createApp({ ...fakes, config: testConfig, clock: () => now }))
  base = `http://127.0.0.1:${server.address().port}`
  cookie = await login('principal')
})
after(() => server.close())

test('only the principal reaches attendance and no-class days', async () => {
  const id = data.sectionA.id
  const paths = [
    ['GET', '/api/attendance?range=day'],
    ['GET', `/api/attendance/names?section=${id}&day=2026-12-01`],
    ['GET', '/api/no-class-days'],
    ['POST', '/api/no-class-days', { from: '2026-12-08', to: '2026-12-08', reason: 'x' }],
    ['DELETE', `/api/no-class-days/${id}`],
  ]
  for (const who of ['registrar', 'adviser', 'guard']) {
    const other = await login(who)
    for (const [method, path, body] of paths) assert.equal((await call(method, path, body, other)).status, 403, `${who} ${path}`)
  }
  for (const [method, path, body] of paths) assert.equal((await call(method, path, body, null)).status, 401, path)
  assert.equal(fakes.tables.noClass.length, 0)
})

describe('periods', () => {
  const ask = async (query) => {
    const res = await call('GET', `/api/attendance?${query}`)
    assert.equal(res.status, 200)
    const { from, to, chartDays } = fakes.calls.at(-1)
    return [from, to, chartDays]
  }
  test('day, week, month and year use Philippine dates', async () => {
    assert.deepEqual(await ask('range=day'), ['2026-12-02', '2026-12-02', 10])
    assert.deepEqual(await ask('range=day&day=2026-11-20'), ['2026-11-20', '2026-11-20', 10])
    assert.deepEqual(await ask('range=week'), ['2026-11-30', '2026-12-02', null])
    assert.deepEqual(await ask('range=month'), ['2026-12-01', '2026-12-02', null])
    assert.deepEqual(await ask('range=year'), ['2026-06-01', '2026-12-02', null])
  })
  test('a Sunday still belongs to the week that began on Monday', async () => {
    now = new Date('2026-12-05T20:00:00Z') // already Sunday at the school
    cookie = await login('principal')
    assert.deepEqual(await ask('range=week'), ['2026-11-30', '2026-12-06', null])
  })
  test('rejects wrong periods and dates', async () => {
    for (const query of ['', 'range=decade', 'range=day&day=2026-02-30', 'range=day&day=x']) {
      assert.equal((await call('GET', `/api/attendance?${query}`)).status, 400, query)
    }
  })
  test('says why a day has no classes', async () => {
    await call('POST', '/api/no-class-days', { from: '2026-11-30', to: '2026-11-30', reason: ' Holiday ' })
    assert.equal((await call('GET', '/api/attendance?range=day&day=2026-11-30')).data.no_class_reason, 'Holiday')
    assert.equal((await call('GET', '/api/attendance?range=day&day=2026-12-01')).data.no_class_reason, null)
  })
  test('needs an active school year', async () => {
    data.year.status = 'closed'
    assert.equal((await call('GET', '/api/attendance?range=day')).status, 409)
  })
})

test('names are only for a section of the active year', async () => {
  const get = (section, day = '2026-12-01') => call('GET', `/api/attendance/names?section=${section}&day=${day}`)
  assert.equal((await get(data.sectionA.id)).status, 200)
  assert.equal((await get(crypto.randomUUID())).status, 404)
  assert.equal((await get('x')).status, 400)
  assert.equal((await get(data.sectionA.id, '')).status, 400)
})

describe('no-class days', () => {
  const add = (from, to, reason = 'Sample') => call('POST', '/api/no-class-days', { from, to, reason })
  test('adds weekdays only, skips days already listed, and records who did it', async () => {
    assert.deepEqual((await add('2026-12-04', '2026-12-08')).data, { added: 3 })
    assert.deepEqual((await add('2026-12-08', '2026-12-09')).data, { added: 1 })
    const { days } = (await call('GET', '/api/no-class-days')).data
    assert.deepEqual(days.map((d) => d.day).sort(), ['2026-12-04', '2026-12-07', '2026-12-08', '2026-12-09'])
    assert.equal(fakes.tables.audit.filter((a) => a.entity === 'no_class_day').length, 2)
  })
  test('checks the dates and reason', async () => {
    assert.equal((await add('2026-12-05', '2026-12-06')).status, 400) // weekend
    assert.equal((await add('2026-12-09', '2026-12-08')).status, 400)
    assert.equal((await add('2026-12-01', '2027-03-30')).status, 400)
    assert.equal((await add('2026-05-25', '2026-05-29')).status, 400)
    assert.equal((await add('2026-12-08', '2026-12-08', ' ')).status, 400)
    assert.equal(fakes.tables.noClass.length, 0)
  })
  test('removes a day once', async () => {
    await add('2026-12-08', '2026-12-08')
    const { id } = fakes.tables.noClass[0]
    assert.equal((await call('DELETE', `/api/no-class-days/${id}`)).status, 204)
    assert.equal((await call('DELETE', `/api/no-class-days/${id}`)).status, 404)
  })
})
