// School gate times, in minutes after midnight, Philippine time.
const OPENS = 6 * 60
const MORNING_ENDS = 11 * 60 + 30
const AFTERNOON_STARTS = 12 * 60
const AFTERNOON_ENDS = 14 * 60 + 30
const WAIT_MINUTES = 10
const MANILA_OFFSET_MS = 8 * 60 * 60 * 1000 // The Philippines has no daylight saving time.

// The date and minute of the day at the school, whatever the server's own time zone is.
export function schoolTime(at) {
  const local = new Date(new Date(at).getTime() + MANILA_OFFSET_MS)
  return { date: local.toISOString().slice(0, 10), minute: local.getUTCHours() * 60 + local.getUTCMinutes() }
}

// Decides what a scan records. `scans` are the student's scans today, oldest first.
export function decideScan(at, scans) {
  const { minute } = schoolTime(at)
  const last = scans.at(-1)
  const afternoon = minute >= AFTERNOON_STARTS
  const period = afternoon ? 'afternoon' : 'morning'
  const isIn = last?.kind === 'in'

  if (last && minute - schoolTime(last.scanned_at).minute < WAIT_MINUTES) return { result: 'repeat', scan: last }
  if (minute < OPENS) return { result: 'closed', reason: 'Scanning opens at 6:00 AM.' }

  const canTimeIn = minute <= MORNING_ENDS || (afternoon && minute <= AFTERNOON_ENDS)
  if (!canTimeIn) {
    if (isIn) return { result: 'recorded', period, kind: 'out' }
    return { result: 'closed', reason: afternoon ? 'Time in closed at 2:30 PM.' : 'Time in opens again at 12:00 PM.' }
  }
  const firstThisAfternoon = afternoon && !scans.some((scan) => scan.period === 'afternoon')
  return { result: 'recorded', period, kind: isIn && !firstThisAfternoon ? 'out' : 'in' }
}
