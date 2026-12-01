import { Router } from 'express'
import { badRequest, notFound } from '../lib/errors.js'
import * as schemas from '../lib/schemas.js'
import { parse, requireRole } from '../middleware/security.js'

export function schoolRoutes({ repo, accounts, students }) {
  const router = Router()
  const registrar = requireRole('registrar')
  const principal = requireRole('principal')
  const adviser = requireRole('adviser')
  const paramId = (req) => parse(schemas.id, req.params.id)

  async function checkAdviser(adviserId) {
    if (!adviserId) return
    const profile = await repo.getProfile(adviserId)
    if (profile?.role !== 'adviser' || !profile.is_active) throw badRequest('Choose an active adviser.')
  }

  // School years
  router.get('/school-years', registrar, async (req, res) => res.json(await repo.listYears()))
  router.post('/school-years', registrar, async (req, res) => {
    const year = await repo.insertYear({ ...parse(schemas.newYear, req.body), created_by: req.user.id })
    await repo.audit({ actor_id: req.user.id, action: 'create', entity: 'school_year', entity_id: year.id })
    res.status(201).json(year)
  })
  router.get('/school-years/:id/summary', registrar, async (req, res) => {
    const year = await repo.getYear(paramId(req))
    if (!year) throw notFound('School year not found.')
    const sections = await repo.listSections(year.id)
    res.json({ year, sections: sections.length, advisers: sections.filter((section) => section.adviser_id).length })
  })
  router.post('/school-years/:id/activate', registrar, async (req, res) => {
    await repo.activateYear(paramId(req), req.user.id)
    res.status(204).end()
  })

  // Sections, for any year so a draft year can be prepared
  router.get('/sections', registrar, async (req, res) => {
    const yearId = req.query.year ? parse(schemas.id, req.query.year) : (await repo.getActiveYear())?.id
    res.json(yearId ? await repo.listSections(yearId) : [])
  })
  router.post('/sections', registrar, async (req, res) => {
    const yearId = req.body?.school_year_id ? parse(schemas.id, req.body.school_year_id) : (await students.activeYear()).id
    const body = parse(schemas.sectionBody, req.body)
    await checkAdviser(body.adviser_id)
    const section = await repo.insertSection({ ...body, school_year_id: yearId })
    await repo.audit({ actor_id: req.user.id, action: 'create', entity: 'section', entity_id: section.id })
    res.status(201).json(section)
  })
  router.patch('/sections/:id', registrar, async (req, res) => {
    const body = parse(schemas.sectionBody, req.body)
    await checkAdviser(body.adviser_id)
    const section = await repo.updateSection(paramId(req), body)
    if (!section) throw notFound('Section not found.')
    await repo.audit({ actor_id: req.user.id, action: 'update', entity: 'section', entity_id: section.id })
    res.json(section)
  })

  // Advisers
  router.get('/advisers', registrar, async (req, res) => {
    const year = await repo.getActiveYear()
    const [profiles, sections] = await Promise.all([repo.listProfiles(), year ? repo.listSections(year.id) : []])
    res.json(
      profiles
        .filter((profile) => profile.role === 'adviser')
        .map((profile) => ({ ...profile, section: sections.find((section) => section.adviser_id === profile.id) ?? null })),
    )
  })
  router.post('/advisers', registrar, async (req, res) => {
    const body = parse(schemas.newUser, req.body)
    res.status(201).json(await accounts.createUser({ ...body, role: 'adviser', actorId: req.user.id }))
  })
  router.patch('/advisers/:id', registrar, async (req, res) => {
    await accounts.setActive(req.user, paramId(req), 'adviser', parse(schemas.activeStatus, req.body).is_active)
    res.status(204).end()
  })

  // Adviser's own section
  router.get('/my-section', adviser, async (req, res) => res.json(await students.mySection(req.user)))
  router.get('/my-section/qr-codes', adviser, async (req, res) => {
    res.set('Cache-Control', 'no-store').json(await students.sectionQrCodes(req.user))
  })
  router.post('/my-section/enroll', adviser, async (req, res) => {
    res.json(await students.enroll(req.user, parse(schemas.enrollBody, req.body).student_ids))
  })

  // Guards, managed by the principal
  router.get('/guards', principal, async (req, res) => {
    res.json((await repo.listProfiles()).filter((profile) => profile.role === 'guard'))
  })
  router.post('/guards', principal, async (req, res) => {
    const body = parse(schemas.newUser, req.body)
    res.status(201).json(await accounts.createUser({ ...body, role: 'guard', actorId: req.user.id }))
  })
  router.patch('/guards/:id', principal, async (req, res) => {
    await accounts.setActive(req.user, paramId(req), 'guard', parse(schemas.activeStatus, req.body).is_active)
    res.status(204).end()
  })

  // Principal: the only role that resets passwords
  router.get('/users', principal, async (req, res) => {
    res.json((await repo.listProfiles()).filter((profile) => profile.id !== req.user.id))
  })
  router.post('/users/:id/reset-password', principal, async (req, res) => {
    const body = parse(schemas.resetPasswordBody, req.body)
    await accounts.resetPassword(req.user, paramId(req), body.temporary_password)
    res.status(204).end()
  })

  router.get('/dashboard', requireRole('registrar', 'principal'), async (req, res) => {
    const year = await repo.getActiveYear()
    const [profiles, counts, waiting] = await Promise.all([
      repo.listProfiles(),
      year ? repo.yearCounts(year.id) : null,
      year && req.user.role === 'registrar'
        ? repo.searchStudents({ yearId: year.id, status: 'registered', limit: 10, offset: 0 })
        : null,
    ])
    res.json({
      school_year: year,
      sections: counts?.sections ?? 0,
      by_grade: counts?.by_grade ?? [],
      advisers: profiles.filter((profile) => profile.role === 'adviser').length,
      users: profiles.length,
      waiting,
    })
  })

  return router
}
