import { Router } from 'express'
import { ipKeyGenerator, rateLimit } from 'express-rate-limit'
import { forbidden } from '../lib/errors.js'
import * as schemas from '../lib/schemas.js'
import { endSession, parse, requireRole, requireUser, startSession } from '../middleware/security.js'

const tooMany = { error: { code: 'TOO_MANY', message: 'Too many attempts. Wait 15 minutes, then try again.' } }

// The whole school may share one internet address, so the tighter limit is per email.
const loginLimits = () => [
  rateLimit({ windowMs: 15 * 60 * 1000, limit: 100, message: tooMany, legacyHeaders: false }),
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 8,
    message: tooMany,
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    keyGenerator: (req) => `${ipKeyGenerator(req.ip)}|${String(req.body?.email ?? '').trim().toLowerCase()}`,
  }),
]

export function authRoutes({ repo, accounts, config }) {
  const router = Router()
  // What the website needs to open the user's first page.
  async function sessionData(user) {
    const year = await repo.getActiveYear()
    const section = year && user.role === 'adviser' ? await repo.getAdviserSection(year.id, user.id) : null
    return { user, school_year: year, section }
  }
  const anyUser = requireUser(repo, config, { allowPasswordChange: true })

  router.post('/login', ...loginLimits(), async (req, res) => {
    const { email, password } = parse(schemas.loginBody, req.body)
    const { user, closed } = await accounts.logIn(email, password)
    const [data] = await Promise.all([sessionData(user), startSession(res, repo, user, config), closed])
    res.json(data)
  })

  router.post('/logout', async (req, res) => {
    await endSession(req, res, repo, config)
    res.status(204).end()
  })

  router.get('/me', anyUser, async (req, res) => res.json(await sessionData(req.user)))

  // Sent while someone is using a page without loading data, such as filling in a form.
  router.post('/active', anyUser, (req, res) => res.status(204).end())

  // The registrar and advisers may change their own name. Email and password cannot be changed here.
  router.patch('/profile', requireUser(repo, config), requireRole('registrar', 'adviser'), async (req, res) => {
    const { first_name, last_name } = parse(schemas.profileBody, req.body)
    const before = `${req.user.first_name} ${req.user.last_name}`
    await repo.updateProfile(req.user.id, { first_name, last_name })
    await repo.audit({
      actor_id: req.user.id,
      action: 'update_name',
      entity: 'profile',
      entity_id: req.user.id,
      details: { from: before, to: `${first_name} ${last_name}` },
    })
    res.status(204).end()
  })

  // Only for a required change, at first login or after a reset.
  router.post('/change-password', anyUser, async (req, res) => {
    if (!req.user.must_change_password) throw forbidden('Ask the principal to reset your password first.')
    const { new_password: newPassword } = parse(schemas.changePasswordBody, req.body)
    await accounts.changeOwnPassword(req.user, newPassword)
    await startSession(res, repo, req.user, config)
    res.status(204).end()
  })

  return router
}
