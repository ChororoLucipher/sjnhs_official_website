import { useState } from 'react'
import AttendanceChart from '../../components/AttendanceChart.jsx'
import Card from '../../components/Card.jsx'
import ColorKey from '../../components/ColorKey.jsx'
import DataTable from '../../components/DataTable.jsx'
import LoadState from '../../components/LoadState.jsx'
import Notice from '../../components/Notice.jsx'
import PageTitle from '../../components/PageTitle.jsx'
import SectionAttendance from '../../components/SectionAttendance.jsx'
import Stats from '../../components/Stats.jsx'
import { addUp, attendanceRate, chartBars, formatNumber, isWeekend, longDay, parts, ranges } from '../../data/attendance.js'
import useLoad from '../../hooks/useLoad.js'

function whyNotCounted({ from, today, first_scan: firstScan, no_class_reason: reason }) {
  if (reason) return `No classes on this day: ${reason}.`
  if (isWeekend(from)) return 'This is a weekend, so there is nothing to count.'
  if (from > today) return 'This day has not come yet.'
  if (from < firstScan) return `Counting starts on ${longDay(firstScan)}, the first gate scan of the school year.`
  return 'This day is outside the school year.'
}

function totals(data, oneDay) {
  const sum = addUp(data.sections)
  if (oneDay) {
    return [
      [formatNumber(sum.enrolled), 'Enrolled'],
      [formatNumber(sum.present), parts.present.label, parts.present.color],
      [formatNumber(sum.half), parts.half.label, parts.half.color],
      [formatNumber(sum.absent), parts.absent.label, parts.absent.color],
      [formatNumber(sum.late), 'Late'],
      ...(sum.pending ? [[formatNumber(sum.pending), 'Not yet in']] : []),
    ]
  }
  const rate = attendanceRate(sum)
  return [
    [rate === null ? 'None' : `${rate}%`, 'Attendance rate'],
    [formatNumber(sum.present + sum.half / 2), 'Days present', parts.present.color],
    [formatNumber(sum.half), 'Half-day absences', parts.half.color],
    [formatNumber(sum.absent), 'Whole-day absences', parts.absent.color],
    [formatNumber(sum.late), 'Late arrivals'],
  ]
}

function Report({ data, onPick }) {
  const oneDay = data.range === 'day'
  const counted = !oneDay || data.days.some((row) => row.day === data.from)
  const bars = chartBars(data.days)

  if (!data.first_scan) {
    return <Notice>There are no gate scans yet this school year. Counting starts on the day of the first scan.</Notice>
  }
  return (
    <>
      {!counted && <Notice>{whyNotCounted(data)}</Notice>}
      {counted && oneDay && data.from === data.today && (
        <Notice>
          While today is still running, students without a scan are shown as “Not yet in”. They are counted as half day absent
          when morning time in closes at 11:30 AM, and as absent when time in closes at 2:30 PM.
        </Notice>
      )}
      {counted && <Stats items={totals(data, oneDay)} />}
      {bars.length > 0 && (
        <Card title={oneDay ? `Last ${bars.length} school ${bars.length === 1 ? 'day' : 'days'}` : bars[0].day ? 'Students per school day' : 'Average school day of each week'} className="mb-5">
          <ul className="mb-4 flex flex-wrap gap-x-4 gap-y-1.5 text-sm">
            {Object.entries(parts).map(([key, part]) => (
              <li key={key} className="flex items-center gap-2">
                <ColorKey color={part.color} />
                {part.label}
              </li>
            ))}
          </ul>
          <div className="grid gap-8 xl:grid-cols-2">
            <AttendanceChart title="Present and absent" bars={bars} show={['present', 'half', 'absent']} onPick={onPick} />
            <AttendanceChart title="Absences only" bars={bars} show={['half', 'absent']} onPick={onPick} />
          </div>
          <details className="mt-4">
            <summary className="cursor-pointer font-semibold text-school-navy focus-visible:outline-3 focus-visible:outline-school-gold">
              Show as a table
            </summary>
            <DataTable
              rows={bars}
              getKey={(bar) => bar.day ?? bar.key}
              columns={[
                { label: 'Date', render: (bar) => bar.name },
                { label: 'Present', render: (bar) => formatNumber(bar.present) },
                { label: 'Half day absent', render: (bar) => formatNumber(bar.half) },
                { label: 'Absent', render: (bar) => formatNumber(bar.absent) },
                { label: 'Late', render: (bar) => formatNumber(bar.late) },
              ]}
            />
          </details>
        </Card>
      )}
      {counted && (
        <Card title={oneDay ? 'Absent per section' : 'Total absent per section'}>
          <SectionAttendance key={`${data.range} ${data.from}`} sections={data.sections} day={oneDay ? data.from : null} />
          <p className="mt-3 text-sm text-school-lilac">
            A half day counts as 0.5 absence. A time out after 2:30 PM also counts as present in the afternoon. Late means the first time in is after 7:45 AM, or after 1:15 PM in the afternoon.
          </p>
        </Card>
      )}
    </>
  )
}

const note = (data) => {
  if (data.range === 'day') return longDay(data.from)
  const label = ranges.find(([range]) => range === data.range)[1]
  return `${data.range === 'year' ? `School year ${data.school_year}` : label}, ${data.days.length} school ${data.days.length === 1 ? 'day' : 'days'} counted`
}

export default function AttendancePage() {
  const [range, setRange] = useState('day')
  const [day, setDay] = useState('')
  const load = useLoad(`/attendance?range=${range}${range === 'day' && day ? `&day=${day}` : ''}`, { keepPrevious: true })

  function openDay(value) {
    setDay(value)
    setRange('day')
  }
  return (
    <>
      <PageTitle title="Attendance" note={load.data && note(load.data)} />
      <div role="group" aria-label="Period" className="mb-5 flex flex-wrap items-center gap-2">
        {ranges.map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={range === value}
            onClick={() => setRange(value)}
            className={`cursor-pointer rounded-lg border border-school-navy px-4 py-2 font-semibold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-school-gold ${
              range === value ? 'bg-school-navy text-white' : 'bg-white text-school-navy hover:bg-school-lavender/60'
            }`}
          >
            {label}
          </button>
        ))}
        {range === 'day' && (
          <label className="flex items-center gap-2 font-medium">
            Date
            <input
              type="date"
              value={day || (load.data?.today ?? '')}
              max={load.data?.today}
              onChange={(event) => event.target.value && setDay(event.target.value)}
              className="rounded-md border border-[#a9a3c9] bg-white px-3 py-1.5 focus-visible:outline-3 focus-visible:outline-school-gold"
            />
          </label>
        )}
      </div>
      <LoadState load={load}>{(data) => <Report data={data} onPick={openDay} />}</LoadState>
    </>
  )
}
