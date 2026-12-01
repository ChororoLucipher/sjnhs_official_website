import { Router } from 'express'
import * as schemas from '../lib/schemas.js'
import { parse, requireRole } from '../middleware/security.js'

// The principal's attendance analytics.
export function attendanceRoutes({ attendance }) {
  const router = Router()
  const principal = requireRole('principal')

  router.get('/attendance', principal, async (req, res) => res.json(await attendance.report(parse(schemas.attendanceQuery, req.query))))
  router.get('/attendance/names', principal, async (req, res) => {
    res.json(await attendance.names(parse(schemas.attendanceNamesQuery, req.query)))
  })

  router.get('/no-class-days', principal, async (req, res) => res.json(await attendance.listNoClassDays()))
  router.post('/no-class-days', principal, async (req, res) => {
    res.status(201).json(await attendance.addNoClassDays(req.user, parse(schemas.noClassBody, req.body)))
  })
  router.delete('/no-class-days/:id', principal, async (req, res) => {
    await attendance.removeNoClassDay(req.user, parse(schemas.id, req.params.id))
    res.status(204).end()
  })

  return router
}
