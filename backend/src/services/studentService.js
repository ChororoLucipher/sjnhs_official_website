import QRCode from 'qrcode'
import { randomUUID } from 'node:crypto'
import { badRequest, conflict, forbidden, notFound } from '../lib/errors.js'
import { imageType } from './photos.js'

const PAGE_SIZE = 25
const QR_OPTIONS = { width: 600, margin: 2, errorCorrectionLevel: 'Q' }

export function createStudentService({ repo, photos }) {
  async function activeYear() {
    const year = await repo.getActiveYear()
    if (!year) throw conflict('There is no active school year. The registrar must make one active first.')
    return year
  }

  async function adviserSection(user, year) {
    const section = await repo.getAdviserSection(year.id, user.id)
    if (!section) throw conflict('You have no section this school year. Ask the registrar to assign one.')
    return section
  }

  // Works out the section for a new registration, limited to the adviser's own grade.
  async function placement(user, year, grade, enrollNow) {
    if (user.role === 'registrar') return null
    const section = await adviserSection(user, year)
    if (section.grade_level !== grade) throw forbidden(`You can only add Grade ${section.grade_level} students.`)
    return enrollNow ? section.id : null
  }

  // Registrar: any student. Adviser: only students enrolled in their own section this year.
  async function accessible(user, studentId) {
    const student = await repo.getStudent(studentId)
    if (!student) throw notFound('Student not found.')
    const year = await repo.getActiveYear()
    const enrollment = year ? await repo.getEnrollment(student.id, year.id) : null
    if (user.role === 'adviser') {
      const section = year ? await repo.getAdviserSection(year.id, user.id) : null
      if (!section || enrollment?.section_id !== section.id) throw notFound('Student not found.')
    }
    return { student, year, enrollment }
  }

  const publicView = ({ student, year, enrollment }, section, addedBy) => {
    const { photo_public_id: photo, qr_token: qr, created_by: createdBy, ...safe } = student
    return {
      ...safe,
      has_photo: Boolean(photo),
      added_by: addedBy ? (addedBy.role === 'registrar' ? 'Registrar' : `${addedBy.first_name} ${addedBy.last_name}`) : null,
      school_year: year?.name ?? null,
      enrollment: enrollment
        ? { grade_level: enrollment.grade_level, status: enrollment.status, section_name: section?.name ?? null }
        : null,
    }
  }

  return {
    activeYear,
    adviserSection,

    async search(query) {
      const year = await activeYear()
      const found = await repo.searchStudents({
        yearId: year.id,
        q: query.q,
        grade: query.grade,
        sectionId: query.section,
        status: query.status,
        limit: PAGE_SIZE,
        offset: (query.page - 1) * PAGE_SIZE,
      })
      return { ...found, page: query.page, pages: Math.max(1, Math.ceil(found.total / PAGE_SIZE)) }
    },

    async get(user, id) {
      const found = await accessible(user, id)
      const section = found.enrollment?.section_id ? await repo.getSection(found.enrollment.section_id) : null
      const addedBy = found.student.created_by ? await repo.getProfile(found.student.created_by) : null
      return publicView(found, section, addedBy)
    },

    async add(user, { grade_level: grade, enroll_now: enrollNow, ...student }) {
      const year = await activeYear()
      const sectionId = await placement(user, year, grade, enrollNow)
      const existing = await repo.findStudentByLrn(student.lrn)
      if (existing) {
        const enrollment = await repo.getEnrollment(existing.id, year.id)
        const name = `${existing.last_name}, ${existing.first_name}`
        throw conflict(
          enrollment
            ? `This LRN already belongs to ${name}, who is registered this school year.`
            : `This LRN already belongs to ${name}, who is not yet registered this school year.`,
          {
            fields: { lrn: `This LRN already belongs to ${name}.` },
            returning_student_id: enrollment ? null : existing.id,
          },
        )
      }
      return { id: await repo.addStudent({ student, yearId: year.id, grade, sectionId, actorId: user.id }) }
    },

    async registerReturning(user, id, { grade_level: grade, enroll_now: enrollNow }) {
      const student = await repo.getStudent(id)
      if (!student) throw notFound('Student not found.')
      const year = await activeYear()
      const sectionId = await placement(user, year, grade, enrollNow)
      await repo.registerStudent({ studentId: id, yearId: year.id, grade, sectionId, actorId: user.id })
      return { id }
    },

    async update(user, id, fields) {
      await accessible(user, id)
      await repo.updateStudent(id, fields)
      await repo.audit({ actor_id: user.id, action: 'update', entity: 'student', entity_id: id })
    },

    async setPhoto(user, id, buffer) {
      if (!buffer || !imageType(buffer)) throw badRequest('Choose a JPG, PNG or WebP photo.')
      const student = await repo.getStudent(id)
      const justAdded = student && user.role === 'adviser' && student.created_by === user.id && !student.photo_public_id
      if (!justAdded) await accessible(user, id)
      const oldPhoto = student.photo_public_id
      const publicId = await photos.upload(buffer)
      try {
        await repo.updateStudent(id, { photo_public_id: publicId })
      } catch (error) {
        await photos.remove(publicId).catch(() => {})
        throw error
      }
      if (oldPhoto) {
        await photos.remove(oldPhoto).catch(() => console.error('Old photo was not removed for student', id))
      }
      await repo.audit({ actor_id: user.id, action: 'photo', entity: 'student', entity_id: id })
    },

    async readPhoto(user, id) {
      const { student } = await accessible(user, id)
      if (!student.photo_public_id) throw notFound('This student has no photo.')
      return photos.read(student.photo_public_id)
    },

    async qr(id) {
      const student = await repo.getStudent(id)
      if (!student) throw notFound('Student not found.')
      return QRCode.toBuffer(student.qr_token, QR_OPTIONS)
    },

    async replaceQr(user, id) {
      const updated = await repo.updateStudent(id, { qr_token: randomUUID() })
      if (!updated) throw notFound('Student not found.')
      await repo.audit({ actor_id: user.id, action: 'replace_qr', entity: 'student', entity_id: id })
    },

    async setStatus(user, id, status) {
      const { year, enrollment } = await accessible(user, id)
      if (!enrollment) throw conflict('This student is not registered this school year.')
      if (['transferred', 'dropped'].includes(enrollment.status)) throw conflict(`This student is already marked as ${enrollment.status}.`)
      await repo.setEnrollmentStatus(id, year.id, status)
      await repo.audit({ actor_id: user.id, action: status, entity: 'student', entity_id: id })
    },

    async mySection(user) {
      const year = await activeYear()
      const section = await adviserSection(user, year)
      const list = (filter) => repo.searchStudents({ yearId: year.id, limit: 500, offset: 0, ...filter })
      const [students, waiting] = await Promise.all([
        list({ sectionId: section.id }),
        list({ grade: section.grade_level, status: 'registered' }),
      ])
      return { section, school_year: year.name, students: students.rows, waiting: waiting.rows }
    },

    // For printing: only students enrolled in the adviser's own section this year.
    async sectionQrCodes(user) {
      const year = await activeYear()
      const section = await adviserSection(user, year)
      const { rows } = await repo.searchStudents({ yearId: year.id, sectionId: section.id, status: 'enrolled', limit: 500, offset: 0 })
      const tokens = rows.length ? await repo.getQrTokens(rows.map((row) => row.id)) : []
      const tokenOf = new Map(tokens.map((row) => [row.id, row.qr_token]))
      const students = await Promise.all(
        rows.map(async ({ id, lrn, last_name, first_name, middle_name, suffix }) => ({
          id,
          lrn,
          last_name,
          first_name,
          middle_name,
          suffix,
          qr: await QRCode.toDataURL(tokenOf.get(id), QR_OPTIONS),
        })),
      )
      return { section, students }
    },

    async enroll(user, ids) {
      const section = await adviserSection(user, await activeYear())
      return { enrolled: await repo.enrollStudents([...new Set(ids)], section.id, user.id) }
    },
  }
}
