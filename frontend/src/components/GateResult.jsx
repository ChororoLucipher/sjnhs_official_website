import { sectionName, studentName } from '../data/options.js'
import Icon from './Icon.jsx'
import StudentPhoto from './StudentPhoto.jsx'

const clock = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Manila', hour: 'numeric', minute: '2-digit' })
const WAIT_MS = 10 * 60 * 1000

function describe({ result, reason, scan }) {
  if (result === 'closed') return `Not recorded. ${reason}`
  const at = new Date(scan.scanned_at)
  if (result === 'repeat') {
    return `Already timed ${scan.kind} at ${clock.format(at)}. Scan again from ${clock.format(new Date(at.getTime() + WAIT_MS))}.`
  }
  return `${scan.period === 'morning' ? 'Morning' : 'Afternoon'} time ${scan.kind}, ${clock.format(at)}`
}

// Shrinks while the result is on screen.
function TimeLeft() {
  return (
    <div aria-hidden="true" className="col-span-full h-3 bg-school-lavender">
      <div className="h-full animate-gate-left bg-school-gold" />
    </div>
  )
}

function Message({ icon, tone, title, children }) {
  return (
    <article className="w-full max-w-[56rem] overflow-hidden rounded-[1.125rem] bg-white">
      <div className={`px-6 py-10 sm:px-10 sm:py-14 ${tone}`}>
        <Icon name={icon} className="mx-auto mb-3.5 size-24" />
        <h1 className="font-heading text-4xl leading-tight font-extrabold sm:text-[3.5rem]">{title}</h1>
        <p className="mt-3.5 text-xl text-[#1a1040] sm:text-[1.5625rem]">{children}</p>
      </div>
      <TimeLeft />
    </article>
  )
}

export default function GateResult({ view }) {
  if (view.result === 'error') {
    return (
      <Message icon="warning" tone="text-amber-900" title="Cannot check this ID">
        {view.message}
      </Message>
    )
  }
  if (view.result === 'rejected') {
    return (
      <Message icon="rejected" tone="text-red-800" title="Not accepted">
        This ID does not belong to a currently enrolled student.
      </Message>
    )
  }
  const saved = view.result === 'recorded'
  return (
    <article className="grid w-full max-w-[67.5rem] overflow-hidden rounded-[1.125rem] bg-white text-left text-school-navy md:grid-cols-[20.625rem_minmax(0,1fr)]">
      <StudentPhoto
        student={view.student}
        path="/gate/students"
        round={false}
        className="h-52 w-full font-heading text-7xl md:h-full md:min-h-[25rem] md:text-[6.875rem]"
      />
      <div className="flex min-w-0 flex-col justify-center gap-2.5 p-5 md:px-10 md:py-8">
        <h1 className="font-heading text-[2rem] leading-tight font-extrabold [overflow-wrap:anywhere] md:text-[3.125rem]">
          {studentName(view.student)}
        </h1>
        <p className="text-xl font-medium text-school-lilac md:text-[1.75rem]">{sectionName(view.student.section)}</p>
        <p
          className={`mt-3.5 inline-flex items-center gap-3 self-start rounded-xl px-5 py-2.5 font-heading text-xl font-bold md:text-[1.75rem] md:leading-tight ${
            saved ? 'bg-green-100 text-green-900' : 'bg-amber-100 text-amber-900'
          }`}
        >
          <Icon name={saved ? 'check' : 'info'} className="size-7" />
          {describe(view)}
        </p>
      </div>
      <TimeLeft />
    </article>
  )
}
