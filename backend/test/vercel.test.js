import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readdir, readFile } from 'node:fs/promises'
import { loadConfig } from '../src/config/config.js'
import { createApp } from '../src/createApp.js'
import { createFakes, listen, ORIGIN, testConfig } from './fakes.js'

const src = new URL('../src/', import.meta.url)

// Vercel starts the first app, index or server file that imports Express.
test('only server.js can be chosen as the start file', async () => {
  const names = (await readdir(src)).filter((name) => /^(app|index|server)\./.test(name))
  assert.deepEqual(names, ['server.js'])
  const text = await readFile(new URL('server.js', src), 'utf8')
  assert.match(text, /import express from 'express'/)
  assert.match(text, /export default app/)
})

test('knows when it runs on Vercel', () => {
  const names = ['SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_SECRET_KEY', 'CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET', 'JWT_SECRET']
  const env = { ...Object.fromEntries(names.map((name) => [name, 'x'.repeat(32)])), FRONTEND_ORIGIN: 'https://site.example' }
  assert.equal(loadConfig(env).behindProxy, false)
  assert.equal(loadConfig({ ...env, VERCEL: '1' }).behindProxy, true)
  assert.equal(loadConfig(env).secureCookies, true)
})

test('counts wrong passwords per visitor address only when behind Vercel', async () => {
  const fails = async (behindProxy, address) => {
    const server = await listen(createApp({ ...createFakes(), config: { ...testConfig, behindProxy } }))
    const url = `http://127.0.0.1:${server.address().port}/api/auth/login`
    const attempt = async (from) =>
      (await fetch(url, {
        method: 'POST',
        headers: { origin: ORIGIN, 'content-type': 'application/json', 'x-forwarded-for': from },
        body: JSON.stringify({ email: 'a@example.com', password: 'wrong' }),
      })).status
    const original = console.error
    console.error = () => {}
    try {
      for (let i = 0; i < 8; i += 1) await attempt('203.0.113.1')
      return [await attempt('203.0.113.1'), await attempt(address)]
    } finally {
      console.error = original
      await new Promise((resolve) => server.close(resolve))
    }
  }
  assert.deepEqual(await fails(true, '203.0.113.2'), [429, 401])
  // Elsewhere the header can be faked, so it is ignored.
  assert.deepEqual(await fails(false, '203.0.113.2'), [429, 429])
})
