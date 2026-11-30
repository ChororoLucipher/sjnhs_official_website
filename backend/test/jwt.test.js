import assert from 'node:assert/strict'
import { after, beforeEach, describe, test } from 'node:test'
import jwt from 'jsonwebtoken'
import { createApp } from '../src/createApp.js'
import { createFakes, listen, ORIGIN, seed, testConfig } from './fakes.js'

let server
let base
let fakes
let data

async function call(method, path, token, body) {
  const headers = { origin: ORIGIN, ...(token && { cookie: `sjnhs_session=${token}` }), ...(body && { 'content-type': 'application/json' }) }
  const res = await fetch(base + path, { method, headers, body: body && JSON.stringify(body) })
  const text = await res.text()
  return { status: res.status, cookie: res.headers.get('set-cookie'), data: text ? JSON.parse(text) : null }
}
const tokenIn = (cookie) => cookie?.match(/sjnhs_session=([^;]*)/)?.[1]
async function login(who) {
  const res = await call('POST', '/api/auth/login', null, { email: `${who}@example.com`, password: `${who}-sample-pass` })
  return tokenIn(res.cookie)
}
const me = (token) => call('GET', '/api/auth/me', token)
const now = () => Math.floor(Date.now() / 1000)

// Signs a copy of a real token with some claims changed.
function remake(token, changes = {}, { secret = testConfig.jwtSecret, ...options } = {}) {
  return jwt.sign({ ...jwt.decode(token), ...changes }, secret, { algorithm: 'HS256', ...options })
}

beforeEach(async () => {
  fakes = createFakes()
  data = await seed(fakes)
  if (server) await new Promise((resolve) => server.close(resolve))
  server = await listen(createApp({ ...fakes, config: testConfig }))
  base = `http://127.0.0.1:${server.address().port}`
})
after(() => server.close())

describe('JWT', () => {
  test('is signed, holds no personal details, and is never in the response body', async () => {
    const res = await call('POST', '/api/auth/login', null, { email: 'adviser@example.com', password: 'adviser-sample-pass' })
    const token = tokenIn(res.cookie)
    const { header, payload } = jwt.decode(token, { complete: true })
    assert.equal(header.alg, 'HS256')
    assert.deepEqual(Object.keys(payload).sort(), ['aud', 'exp', 'iat', 'iss', 'jti', 'role', 'sub'])
    assert.equal(payload.sub, data.adviser.id)
    assert.equal(payload.exp - payload.iat, 30 * 60)
    assert.ok(!JSON.stringify(res.data).includes(token))
    assert.ok(!JSON.stringify(fakes.tables.sessions).includes(payload.jti))
    assert.equal((await me(token)).status, 200)
  })
  test('rejects changed, unsigned, foreign and broken tokens', async () => {
    const token = await login('adviser')
    const [head, body, signature] = token.split('.')
    const forgedBody = Buffer.from(JSON.stringify({ ...jwt.decode(token), role: 'principal' })).toString('base64url')
    const bad = {
      'changed body': [head, forgedBody, signature].join('.'),
      'other secret': remake(token, {}, { secret: 'x'.repeat(40) }),
      'no signature': jwt.sign(jwt.decode(token), null, { algorithm: 'none' }),
      'other algorithm': remake(token, {}, { algorithm: 'HS512' }),
      'other issuer': remake(token, { iss: 'someone-else' }),
      'other audience': remake(token, { aud: 'someone-else' }),
      'no id': remake(token, { jti: undefined }),
      'random text': 'not-a-token',
      'old opaque cookie': 'A'.repeat(43),
    }
    for (const [name, value] of Object.entries(bad)) assert.equal((await me(value)).status, 401, name)
    assert.equal((await me(token)).status, 200)
  })
  test('a token with no expiry is rejected', async () => {
    const { exp, ...claims } = jwt.decode(await login('adviser'))
    assert.ok(exp)
    assert.equal((await me(jwt.sign(claims, testConfig.jwtSecret))).status, 401)
  })
  test('a correctly signed token still needs a live session for the same user and role', async () => {
    const token = await login('adviser')
    assert.equal((await me(remake(token, { jti: 'not-a-session' }))).status, 401)
    assert.equal((await me(remake(token, { sub: data.principal.id }))).status, 401)
    assert.equal((await me(remake(token, { role: 'principal' }))).status, 401)
    await fakes.repo.deleteUserSessions(data.adviser.id)
    assert.equal((await me(token)).status, 401)
  })
  test('deactivating a user ends the login at once', async () => {
    const token = await login('adviser')
    await fakes.repo.updateProfile(data.adviser.id, { is_active: false })
    assert.equal((await me(token)).status, 401)
  })
  test('an idle login ends with a clear message', async () => {
    const res = await me(remake(await login('adviser'), { iat: now() - 1801, exp: now() - 1 }))
    assert.equal(res.status, 401)
    assert.match(res.data.error.message, /not used for a while/)
  })
  test('renews while active, with the same session', async () => {
    const token = await login('adviser')
    assert.equal((await me(token)).cookie, null)
    const res = await call('POST', '/api/auth/active', remake(token, { iat: now() - 120, exp: now() + 1680 }))
    assert.equal(res.status, 204)
    const renewed = jwt.decode(tokenIn(res.cookie))
    assert.equal(renewed.jti, jwt.decode(token).jti)
    assert.ok(renewed.exp >= now() + 1795)
    assert.match(res.cookie, /HttpOnly/)
    assert.match(res.cookie, /SameSite=Strict/)
    assert.equal((await me(tokenIn(res.cookie))).status, 200)
  })
  test('renewing never goes past the 10-hour session', async () => {
    const token = await login('adviser')
    const ends = new Date(Date.now() + 5 * 60 * 1000)
    fakes.tables.sessions.at(-1).expires_at = ends.toISOString()
    const res = await me(remake(token, { iat: now() - 120 }))
    assert.equal(jwt.decode(tokenIn(res.cookie)).exp, Math.floor(ends.getTime() / 1000))
  })
  test('guards are not logged out for being idle', async () => {
    const token = await login('guard')
    const { iat, exp } = jwt.decode(token)
    assert.equal(Math.round((exp - iat) / 3600), 14)
    const res = await call('POST', '/api/gate/scan', remake(token, { iat: now() - 3600 }), { code: 'x' })
    assert.equal(res.status, 200)
    assert.equal(res.cookie, null)
  })
  test('logout ends the session, even just after the token expired', async () => {
    const token = await login('adviser')
    const res = await call('POST', '/api/auth/logout', remake(token, { exp: now() - 1 }))
    assert.equal(res.status, 204)
    assert.equal((await me(token)).status, 401)
    assert.equal((await call('POST', '/api/auth/logout')).status, 204)
  })
  test('a forged token cannot end someone else\'s session', async () => {
    const token = await login('adviser')
    await call('POST', '/api/auth/logout', remake(token, {}, { secret: 'x'.repeat(40) }))
    assert.equal((await me(token)).status, 200)
  })
})
