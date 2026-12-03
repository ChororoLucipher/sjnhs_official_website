import assert from 'node:assert/strict'
import { after, beforeEach, test } from 'node:test'
import { createApp } from '../src/createApp.js'
import { createFakes, listen, ORIGIN, seed, testConfig } from './fakes.js'

let server
let base
let fakes
let data
async function call(method, path, body, cookie) {
  const headers = { origin: ORIGIN, ...(cookie && { cookie }), ...(body && { 'content-type': 'application/json' }) }
  const res = await fetch(base + path, { method, headers, body: body && JSON.stringify(body) })
  const text = await res.text()
  return { status: res.status, data: text ? JSON.parse(text) : null }
}
async function login(who, password = `${who}-sample-pass`) {
  const res = await fetch(base + '/api/auth/login', {
    method: 'POST',
    headers: { origin: ORIGIN, 'content-type': 'application/json' },
    body: JSON.stringify({ email: `${who}@example.com`, password }),
  })
  return res.headers.get('set-cookie')?.split(';')[0]
}
const profile = (cookie, body) => call('PATCH', '/api/auth/profile', body, cookie)

beforeEach(async () => {
  fakes = createFakes()
  data = await seed(fakes)
  if (server) await new Promise((resolve) => server.close(resolve))
  server = await listen(createApp({ ...fakes, config: testConfig }))
  base = `http://127.0.0.1:${server.address().port}`
})
after(() => server.close())

test('advisers and the registrar change their own name, and it is recorded', async () => {
  for (const who of ['adviser', 'registrar']) {
    const cookie = await login(who)
    assert.equal((await profile(cookie, { first_name: ' Maria Clara ', last_name: 'Santos-Reyes' })).status, 204)
    const me = (await call('GET', '/api/auth/me', null, cookie)).data.user
    assert.deepEqual([me.first_name, me.last_name, me.email], ['Maria Clara', 'Santos-Reyes', `${who}@example.com`])
  }
  const entry = fakes.tables.audit.find((a) => a.action === 'update_name' && a.actor_id === data.adviser.id)
  assert.deepEqual(entry.details, { from: 'Adviser One', to: 'Maria Clara Santos-Reyes' })
})

test('the email, password and role cannot be changed this way', async () => {
  const cookie = await login('adviser')
  for (const extra of [{ email: 'new@example.com' }, { password: 'another-pass-1' }, { role: 'principal' }, { is_active: false }]) {
    const res = await profile(cookie, { first_name: 'A', last_name: 'B', ...extra })
    assert.equal(res.status, 400, JSON.stringify(extra))
    assert.match(JSON.stringify(res.data), /Only your first and last name/)
  }
  const me = fakes.tables.profiles.find((p) => p.id === data.adviser.id)
  assert.deepEqual([me.first_name, me.email, me.role], ['Adviser', 'adviser@example.com', 'adviser'])
  assert.ok(await login('adviser'), 'the old password still works')
})

test('checks the names', async () => {
  const cookie = await login('registrar')
  const fieldsOf = async (body) => Object.keys((await profile(cookie, body)).data.error.fields).sort()
  assert.deepEqual(await fieldsOf({ first_name: ' ', last_name: 'B' }), ['first_name'])
  assert.deepEqual(await fieldsOf({ first_name: 'A' }), ['last_name'])
  assert.deepEqual(await fieldsOf({ first_name: 'A', last_name: 'x'.repeat(81) }), ['last_name'])
})

test('only advisers and the registrar, and only when logged in', async () => {
  for (const who of ['principal', 'guard']) {
    assert.equal((await profile(await login(who), { first_name: 'A', last_name: 'B' })).status, 403, who)
  }
  assert.equal((await profile(null, { first_name: 'A', last_name: 'B' })).status, 401)
  assert.equal(fakes.tables.audit.filter((a) => a.action === 'update_name').length, 0)
})

test('a user who must choose a new password does that first', async () => {
  fakes.tables.profiles.find((p) => p.id === data.adviser.id).must_change_password = true
  const res = await profile(await login('adviser'), { first_name: 'A', last_name: 'B' })
  assert.equal(res.data.error.code, 'PASSWORD_CHANGE_REQUIRED')
})
