import { Router } from 'express'
import * as schemas from '../lib/schemas.js'
import { parse, requireRole } from '../middleware/security.js'

// The guard's only functions.
export function gateRoutes({ gate }) {
  const router = Router()
  router.use(requireRole('guard'))

  router.post('/scan', async (req, res) => {
    const { code } = parse(schemas.scanBody, req.body)
    const token = schemas.id.safeParse(code.toLowerCase())
    res.json(await gate.scan(req.user, token.success ? token.data : null))
  })
  router.get('/students/:id/photo', async (req, res) => {
    const image = await gate.readPhoto(parse(schemas.id, req.params.id))
    res.set('Cache-Control', 'no-store').type('jpeg').send(image)
  })

  return router
}
