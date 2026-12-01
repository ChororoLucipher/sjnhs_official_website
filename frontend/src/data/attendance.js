// Colors were checked for color-blind separation. Labels and a table always go with them.
export const parts = {
  present: { label: 'Present', color: 'bg-school-lilac' },
  half: { label: 'Half day absent', color: 'bg-[#d9a300]' },
  absent: { label: 'Absent', color: 'bg-[#c8324a]' },
}
export const ranges = [
  ['day', 'Day'],
  ['week', 'This week'],
  ['month', 'This month'],
  ['year', 'School year'],
]
export const missedLabels = { day: 'Absent', morning: 'Absent in the morning', afternoon: 'Absent in the afternoon' }

const keys = ['enrolled', 'present', 'half', 'absent', 'pending', 'late']
export const addUp = (rows) => Object.fromEntries(keys.map((key) => [key, rows.reduce((sum, row) => sum + row[key], 0)]))

// Students who are not yet in are left out of the rate. A half day counts as 0.5.
export function attendanceRate({ enrolled, pending, present, half }) {
  const counted = enrolled - pending
  return counted ? Math.round(((present + half / 2) / counted) * 1000) / 10 : null
}
export const formatNumber = (value) => value.toLocaleString('en-US', { maximumFractionDigits: 1 })
export const formatDay = (day, options) =>
  new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...options }).format(new Date(`${day}T00:00:00Z`))
export const longDay = (day) => formatDay(day, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
export const isWeekend = (day) => new Date(`${day}T00:00:00Z`).getUTCDay() % 6 === 0

const MAX_BARS = 25

// One bar per day, or the average day of each week when there are too many days to read.
export function chartBars(days) {
  if (days.length <= MAX_BARS) {
    return days.map((row) => ({ ...row, day: row.day, name: formatDay(row.day, { month: 'long', day: 'numeric' }), short: formatDay(row.day, { month: 'short', day: 'numeric' }) }))
  }
  const weeks = new Map()
  for (const row of days) {
    const date = new Date(`${row.day}T00:00:00Z`)
    date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7))
    const monday = date.toISOString().slice(0, 10)
    weeks.set(monday, [...(weeks.get(monday) ?? []), row])
  }
  return [...weeks].map(([monday, rows]) => {
    const total = addUp(rows)
    const average = Object.fromEntries(Object.entries(total).map(([key, value]) => [key, Math.round((value / rows.length) * 10) / 10]))
    const short = formatDay(monday, { month: 'short', day: 'numeric' })
    return { ...average, day: null, key: monday, name: `Week of ${short}, average day`, short }
  })
}
