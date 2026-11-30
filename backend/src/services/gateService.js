import { conflict, notFound } from '../lib/errors.js'
import { decideScan, schoolTime } from './gateRules.js'

export function createGateService({ repo, photos, clock = () => new Date() }) {
  async function activeYear() {
    const year = await repo.getActiveYear()
    if (!year) throw conflict('There is no active school year, so IDs cannot be checked.')
    return year
  }

  const enrolledIn = async (student, year) => {
    const enrollment = student && (await repo.getEnrollment(student.id, year.id))
    return enrollment?.status === 'enrolled' ? enrollment : null
  }

  // Uses the server's time, never the gate computer's.
  async function record(student, year, guard) {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const at = clock()
      const scans = await repo.listScans(student.id, schoolTime(at).date)
      const decision = decideScan(at, scans)
      if (decision.result !== 'recorded') return decision
      const { period, kind } = decision
      const id = await repo.addScan({
        studentId: student.id,
        yearId: year.id,
        at: at.toISOString(),
        period,
        kind,
        lastId: scans.at(-1)?.id ?? null,
        guardId: guard.id,
      })
      // Null means another scanner recorded this student first, so decide again.
      if (id !== null) return { result: 'recorded', scan: { period, kind, scanned_at: at.toISOString() } }
    }
    throw conflict('Please scan again.')
  }

  return {
    // Only a truly enrolled student's information is ever returned.
    async scan(guard, token) {
      const year = await activeYear()
      const student = token ? await repo.findStudentByQr(token) : null
      const enrollment = await enrolledIn(student, year)
      if (!enrollment) return { result: 'rejected' }
      const [section, outcome] = await Promise.all([repo.getSection(enrollment.section_id), record(student, year, guard)])
      const { id, last_name, first_name, middle_name, suffix, photo_public_id: photo } = student
      const { result, reason, scan } = outcome
      return {
        result,
        reason,
        scan: scan && { period: scan.period, kind: scan.kind, scanned_at: scan.scanned_at },
        student: {
          id,
          last_name,
          first_name,
          middle_name,
          suffix,
          has_photo: Boolean(photo),
          section: { grade_level: section.grade_level, name: section.name },
        },
      }
    },

    async readPhoto(id) {
      const student = await repo.getStudent(id)
      const enrollment = await enrolledIn(student, await activeYear())
      if (!enrollment || !student.photo_public_id) throw notFound('This student has no photo.')
      return photos.read(student.photo_public_id)
    },
  }
}
