import { badRequest, conflict, notFound } from '../lib/errors.js'
import { schoolTime } from './gateRules.js'

const DAY_MS = 24 * 60 * 60 * 1000
const CHART_DAYS = 10
const MAX_SPAN_DAYS = 60
const toDate = (day) => new Date(`${day}T00:00:00Z`)
const toDay = (date) => date.toISOString().slice(0, 10)
const weekday = (day) => toDate(day).getUTCDay() // 0 is Sunday

// The counting itself is in the database: see attendance_rows in database/004_afternoon_time_out.sql.
export function createAttendanceService({ repo, clock = () => new Date() }) {
  async function activeYear() {
    const year = await repo.getActiveYear()
    if (!year) throw conflict('There is no active school year.')
    return year
  }

  // The first and last day of a period, up to today.
  function period(range, day, today, year) {
    if (range === 'day') return { from: day ?? today, to: day ?? today }
    if (range === 'week') return { from: toDay(new Date(toDate(today) - ((weekday(today) + 6) % 7) * DAY_MS)), to: today }
    if (range === 'month') return { from: `${today.slice(0, 8)}01`, to: today }
    return { from: year.starts_on, to: today }
  }

  return {
    async report({ range, day }) {
      const year = await activeYear()
      const now = clock()
      const today = schoolTime(now).date
      const { from, to } = period(range, day, today, year)
      const [counts, noClass] = await Promise.all([
        repo.attendanceReport({ yearId: year.id, from, to, chartDays: range === 'day' ? CHART_DAYS : null, now: now.toISOString() }),
        range === 'day' ? repo.getNoClassDay(year.id, from) : null,
      ])
      return { ...counts, range, from, to, today, school_year: year.name, no_class_reason: noClass?.reason ?? null }
    },

    async names({ section: sectionId, day }) {
      const year = await activeYear()
      const section = await repo.getSection(sectionId)
      if (section?.school_year_id !== year.id) throw notFound('Section not found.')
      return repo.attendanceNames({ yearId: year.id, sectionId, day, now: clock().toISOString() })
    },

    async listNoClassDays() {
      const year = await activeYear()
      return { school_year: year, days: await repo.listNoClassDays(year.id) }
    },

    // Saves the Mondays to Fridays in the period. Days already on the list are kept as they are.
    async addNoClassDays(user, { from, to, reason }) {
      const year = await activeYear()
      const span = (toDate(to) - toDate(from)) / DAY_MS
      if (span > MAX_SPAN_DAYS) throw badRequest('Add up to 60 days at a time.', { fields: { to: 'Choose an earlier date.' } })
      if (from < year.starts_on || to > year.ends_on) {
        throw badRequest(`Choose dates within school year ${year.name}.`, { fields: { from: `Between ${year.starts_on} and ${year.ends_on}.` } })
      }
      const days = []
      for (let i = 0; i <= span; i += 1) {
        const day = toDay(new Date(toDate(from).getTime() + i * DAY_MS))
        if (weekday(day) % 6) days.push({ school_year_id: year.id, day, reason, created_by: user.id })
      }
      if (!days.length) throw badRequest('Weekends are not school days, so there is nothing to add.')
      const added = await repo.addNoClassDays(days)
      await repo.audit({ actor_id: user.id, action: 'add', entity: 'no_class_day', entity_id: null, details: { from, to } })
      return { added: added.length }
    },

    async removeNoClassDay(user, id) {
      const year = await activeYear()
      const removed = await repo.deleteNoClassDay(id, year.id)
      if (!removed) throw notFound('This day is no longer on the list.')
      await repo.audit({ actor_id: user.id, action: 'remove', entity: 'no_class_day', entity_id: id, details: { day: removed.day } })
    },
  }
}
