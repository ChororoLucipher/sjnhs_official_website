import { Router } from 'express'
import { ipKeyGenerator, rateLimit } from 'express-rate-limit'
import { forbidden } from '../lib/errors.js'
import * as schemas from '../lib/schemas.js'
import { endSession, parse, requireUser, startSession } from '../middleware/security.js'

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
  const anyUser = requireUser(repo, config, { allowPasswordChange: true })

  router.post('/login', ...loginLimits(), async (req, res) => {
    const { email, password } = parse(schemas.loginBody, req.body)
    const user = await accounts.logIn(email, password)
    await startSession(res, repo, user, config)
    res.json({ user })
  })

  router.post('/logout', async (req, res) => {
    await endSession(req, res, repo, config)
    res.status(204).end()
  })

  router.get('/me', anyUser, async (req, res) => {
    const year = await repo.getActiveYear()
    const section = year && req.user.role === 'adviser' ? await repo.getAdviserSection(year.id, req.user.id) : null
    res.json({ user: req.user, school_year: year, section })
  })

  // Sent while someone is using a page without loading data, such as filling in a form.
  router.post('/active', anyUser, (req, res) => res.status(204).end())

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
