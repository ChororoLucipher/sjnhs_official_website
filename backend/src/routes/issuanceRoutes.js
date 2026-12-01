import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import * as schemas from '../lib/schemas.js'
import { parse, requireRole } from '../middleware/security.js'

// For everyone, without login. Generous, because the whole school may share one internet address.
export function publicIssuanceRoutes({ issuances }) {
  const router = Router()
  const limit = rateLimit({
    windowMs: 60 * 1000,
    limit: 300,
    legacyHeaders: false,
    message: { error: { code: 'TOO_MANY', message: 'Too many requests. Please try again in a minute.' } },
  })
  router.get('/issuances', limit, async (req, res) => res.json(await issuances.list(parse(schemas.issuanceQuery, req.query).type)))
  return router
}

// For the principal.
export function issuanceRoutes({ issuances }) {
  const router = Router()
  const principal = requireRole('principal')
  const id = (req) => parse(schemas.id, req.params.id)

  router.get('/issuances', principal, async (req, res) => res.json(await issuances.list()))
  router.post('/issuances', principal, async (req, res) => {
    res.status(201).json(await issuances.add(req.user, parse(schemas.issuanceBody, req.body)))
  })
  router.patch('/issuances/:id', principal, async (req, res) => {
    await issuances.update(req.user, id(req), parse(schemas.issuanceBody, req.body))
    res.status(204).end()
  })
  router.delete('/issuances/:id', principal, async (req, res) => {
    await issuances.remove(req.user, id(req))
    res.status(204).end()
  })
  return router
}
