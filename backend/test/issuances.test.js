import assert from 'node:assert/strict'
import { after, beforeEach, describe, test } from 'node:test'
import { createApp } from '../src/createApp.js'
import { createDriveChecker, parseDriveLink } from '../src/services/drivePdf.js'
import { createFakes, listen, ORIGIN, seed, testConfig } from './fakes.js'

const FILE = 'A1b2C3d4E5f6G7h8I9j0K1l2M3'
const LINK = `https://drive.google.com/file/d/${FILE}/view?usp=sharing`
const CLEAN = `https://drive.google.com/file/d/${FILE}/view`
const body = (more = {}) => ({ type: 'memorandum', year: 2026, number: 15, title: ' Sample title ', link: LINK, ...more })

describe('Google Drive links', () => {
  test('accepts file links and cleans them', () => {
    for (const link of [LINK, CLEAN, `https://drive.google.com/file/d/${FILE}`, `https://drive.google.com/file/u/1/d/${FILE}/edit#x`, ` ${LINK} `]) {
      assert.equal(parseDriveLink(link)?.link, CLEAN, link)
    }
    assert.equal(parseDriveLink(`${CLEAN}?resourcekey=0-abc&usp=x`).link, `${CLEAN}?resourcekey=0-abc`)
    assert.equal(parseDriveLink(`${CLEAN}?resourcekey=%22%3E`).link, CLEAN)
  })
  test('refuses everything else', () => {
    for (const link of [
      `http://drive.google.com/file/d/${FILE}/view`,
      `https://drive.google.com.evil.example/file/d/${FILE}/view`,
      `https://evil.example/https://drive.google.com/file/d/${FILE}/view`,
      `https://user@drive.google.com/file/d/${FILE}/view`,
      `https://docs.google.com/document/d/${FILE}/edit`,
      `https://drive.google.com/drive/folders/${FILE}`,
      'https://drive.google.com/file/d/short/view',
      `https://drive.google.com/file/d/${FILE}<script>`,
      'javascript:alert(1)',
      '',
    ]) assert.equal(parseDriveLink(link), null, link)
  })
})

describe('PDF check', () => {
  const answer = (status, content, type = 'application/octet-stream') => async () => new Response(content, { status, headers: { 'content-type': type } })
  const check = (get) => createDriveChecker({ fetch: get })({ fileId: FILE, resourceKey: null })

  test('recognizes a PDF, another file and one the public cannot open', async () => {
    assert.equal(await check(answer(206, '%PDF-1.7 ...')), 'pdf')
    assert.equal(await check(answer(206, 'PK zip')), 'other')
    assert.equal(await check(answer(200, '<html>%PDF-', 'text/html; charset=utf-8')), 'private')
    assert.equal(await check(answer(404, 'x', 'text/html')), 'private')
    assert.equal(await check(async () => new Response(null, { status: 302, headers: { location: 'https://accounts.google.com' } })), 'private')
  })
  test('asks to try again when Google does not answer', async () => {
    for (const get of [answer(429, 'x'), answer(503, 'x'), async () => { throw new TypeError('offline') }]) {
      await assert.rejects(check(get), (error) => error.status === 502 && /Try again/.test(error.message))
    }
  })
  test('asks only Google, for the start of the file, without following redirects', async () => {
    let asked
    await check(async (url, options) => {
      asked = { url: String(url), ...options }
      return new Response('%PDF-')
    })
    assert.match(asked.url, new RegExp(`^https://drive\\.usercontent\\.google\\.com/download\\?.*id=${FILE}$`))
    assert.equal(asked.redirect, 'manual')
    assert.equal(asked.headers.Range, 'bytes=0-1023')
  })
  test('stops reading a large file early', async () => {
    let sent = 0
    const stream = new ReadableStream({
      pull(controller) {
        sent += 1
        controller.enqueue(new Uint8Array(512))
      },
    })
    assert.equal(await check(async () => new Response(stream)), 'other')
    assert.ok(sent < 10)
  })
})

describe('issuances', () => {
  let server
  let base
  let fakes
  let data
  let cookie
  let kind
  let checks
  async function call(method, path, sent, as = cookie) {
    const headers = { origin: ORIGIN, ...(as && { cookie: as }), ...(sent && { 'content-type': 'application/json' }) }
    const res = await fetch(base + path, { method, headers, body: sent && JSON.stringify(sent) })
    const text = await res.text()
    return { status: res.status, headers: res.headers, data: text ? JSON.parse(text) : null }
  }
  async function login(who) {
    const res = await call('POST', '/api/auth/login', { email: `${who}@example.com`, password: `${who}-sample-pass` }, null)
    return res.headers.get('set-cookie').split(';')[0]
  }
  const add = (more) => call('POST', '/api/issuances', body(more))

  beforeEach(async () => {
    fakes = createFakes()
    data = await seed(fakes)
    kind = 'pdf'
    checks = 0
    const checkPdf = async () => {
      checks += 1
      return kind
    }
    if (server) await new Promise((resolve) => server.close(resolve))
    server = await listen(createApp({ ...fakes, checkPdf, config: testConfig }))
    base = `http://127.0.0.1:${server.address().port}`
    cookie = await login('principal')
  })
  after(() => server.close())

  test('the principal posts, and everyone sees the list without login', async () => {
    const res = await add()
    assert.equal(res.status, 201)
    await add({ type: 'order', number: 4 })
    await add({ number: 16 })
    await add({ year: 2025, number: 99 })
    const shown = await call('GET', '/api/public/issuances?type=memorandum', null, null)
    assert.equal(shown.status, 200)
    assert.deepEqual(shown.data.map((i) => `${i.year}-${i.number}`), ['2026-16', '2026-15', '2025-99'])
    assert.deepEqual(Object.keys(shown.data[1]).sort(), ['id', 'link', 'number', 'title', 'type', 'year'])
    assert.equal(shown.data[1].title, 'Sample title')
    assert.equal(shown.data[1].link, CLEAN)
    assert.equal((await call('GET', '/api/public/issuances', null, null)).status, 400)
    assert.equal((await call('GET', '/api/public/issuances?type=x', null, null)).status, 400)
  })
  test('only the principal can manage them', async () => {
    const { id } = (await add()).data
    for (const who of ['registrar', 'adviser', 'guard', null]) {
      const as = who && (await login(who))
      const expected = who ? 403 : 401
      assert.equal((await call('GET', '/api/issuances', null, as)).status, expected)
      assert.equal((await call('POST', '/api/issuances', body({ number: 20 }), as)).status, expected)
      assert.equal((await call('PATCH', `/api/issuances/${id}`, body(), as)).status, expected)
      assert.equal((await call('DELETE', `/api/issuances/${id}`, null, as)).status, expected)
      assert.equal((await call('POST', '/api/public/issuances', body(), as)).status, expected === 401 ? 401 : 404)
    }
    assert.equal(fakes.tables.issuances.length, 1)
  })
  test('checks every field', async () => {
    const year = new Date().getFullYear()
    const fieldsOf = async (more) => Object.keys((await add(more)).data.error.fields)
    assert.deepEqual(await fieldsOf({ type: 'letter' }), ['type'])
    for (const value of [1999, year + 2, 2026.5, null, 'x']) assert.deepEqual(await fieldsOf({ year: value }), ['year'], value)
    for (const value of [0, -1, 1.5, 10000, null, '15-A']) assert.deepEqual(await fieldsOf({ number: value }), ['number'], value)
    assert.deepEqual(await fieldsOf({ title: ' ' }), ['title'])
    assert.deepEqual(await fieldsOf({ title: 'x'.repeat(201) }), ['title'])
    assert.deepEqual(await fieldsOf({ link: 'https://example.com/a.pdf' }), ['link'])
    assert.equal(checks, 0)
    assert.equal(fakes.tables.issuances.length, 0)
  })
  test('refuses a file that is not a PDF or is not public', async () => {
    kind = 'other'
    assert.match((await add()).data.error.fields.link, /not a PDF/)
    kind = 'private'
    assert.match((await add()).data.error.fields.link, /Anyone with the link/)
    assert.equal(fakes.tables.issuances.length, 0)
  })
  test('a number is used once for each type and year', async () => {
    await add()
    assert.match((await add()).data.error.fields.number, /already used/)
    assert.equal((await add({ type: 'order' })).status, 201)
    assert.equal((await add({ year: 2025 })).status, 201)
  })
  test('edits, and checks the file again only when the link changes', async () => {
    const { id } = (await add()).data
    await add({ number: 16 })
    checks = 0
    assert.equal((await call('PATCH', `/api/issuances/${id}`, body({ title: 'New title' }))).status, 204)
    assert.equal(checks, 0)
    assert.equal((await call('PATCH', `/api/issuances/${id}`, body({ number: 16 }))).status, 400)
    assert.equal((await call('PATCH', `/api/issuances/${id}`, body({ link: LINK.replace('A1', 'Z9') }))).status, 204)
    assert.equal(checks, 1)
    assert.equal(fakes.tables.issuances[0].title, 'Sample title')
    assert.equal((await call('PATCH', `/api/issuances/${crypto.randomUUID()}`, body({ number: 30 }))).status, 404)
  })
  test('deletes once, and records what was deleted', async () => {
    const { id } = (await add()).data
    assert.equal((await call('DELETE', `/api/issuances/${id}`)).status, 204)
    assert.equal((await call('DELETE', `/api/issuances/${id}`)).status, 404)
    assert.deepEqual((await call('GET', '/api/public/issuances?type=memorandum', null, null)).data, [])
    const entry = fakes.tables.audit.find((a) => a.action === 'delete' && a.entity === 'issuance')
    assert.equal(entry.details.number, 15)
    assert.equal(entry.actor_id, data.principal.id)
  })
})
