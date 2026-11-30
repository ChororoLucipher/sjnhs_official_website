import { Router } from 'express'
import { fileURLToPath } from 'node:url'
import multer from 'multer'
import { badRequest } from '../lib/errors.js'
import * as schemas from '../lib/schemas.js'
import { parse, requireRole } from '../middleware/security.js'
import { checkImport } from '../services/importer.js'

const TEMPLATE = fileURLToPath(new URL('../../assets/student-template.xlsx', import.meta.url))
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 4 * 1024 * 1024, files: 1 } })

export function studentRoutes({ repo, students }) {
  const router = Router()
  const registrar = requireRole('registrar')
  const staff = requireRole('registrar', 'adviser')
  const studentId = (req) => parse(schemas.id, req.params.id)
  const check = (req) => {
    if (!req.file) throw badRequest('Choose a file.')
    return checkImport(req.file.buffer, req.file.originalname, repo.existingLrns)
  }

  router.get('/', registrar, async (req, res) => res.json(await students.search(parse(schemas.searchQuery, req.query))))
  router.post('/', staff, async (req, res) => {
    res.status(201).json(await students.add(req.user, parse(schemas.newStudent, req.body)))
  })

  router.get('/import/template', registrar, (req, res) => res.download(TEMPLATE, 'student-template.xlsx'))
  router.post('/import/check', registrar, upload.single('file'), async (req, res) => {
    const rows = await check(req)
    res.json({ rows: rows.map(({ student, ...row }) => ({ ...row, ready: Boolean(student) })) })
  })
  // Checks the file again, then saves only the rows without errors.
  router.post('/import', registrar, upload.single('file'), async (req, res) => {
    const year = await students.activeYear()
    const ready = (await check(req)).map((row) => row.student).filter(Boolean)
    if (!ready.length) throw badRequest('No rows are ready to save.')
    res.status(201).json({ saved: await repo.importStudents(ready, year.id, req.user.id) })
  })

  router.get('/:id', staff, async (req, res) => res.json(await students.get(req.user, studentId(req))))
  router.patch('/:id', staff, async (req, res) => {
    await students.update(req.user, studentId(req), parse(schemas.studentFields.omit({ lrn: true }), req.body))
    res.status(204).end()
  })
  router.post('/:id/register', staff, async (req, res) => {
    res.status(201).json(await students.registerReturning(req.user, studentId(req), parse(schemas.registerBody, req.body)))
  })
  router.get('/:id/photo', staff, async (req, res) => {
    const image = await students.readPhoto(req.user, studentId(req))
    res.set('Cache-Control', 'private, max-age=300').type('jpeg').send(image)
  })
  router.post('/:id/photo', staff, upload.single('photo'), async (req, res) => {
    await students.setPhoto(req.user, studentId(req), req.file?.buffer)
    res.status(204).end()
  })
  router.get('/:id/qr', registrar, async (req, res) => {
    res.set('Cache-Control', 'no-store').type('png').send(await students.qr(studentId(req)))
  })
  router.post('/:id/replace-qr', registrar, async (req, res) => {
    await students.replaceQr(req.user, studentId(req))
    res.status(204).end()
  })
  router.post('/:id/status', registrar, async (req, res) => {
    await students.setStatus(req.user, studentId(req), parse(schemas.statusBody, req.body).status)
    res.status(204).end()
  })

  return router
}
