import { useState } from 'react'
import { formatNumber, parts } from '../data/attendance.js'
import ColorKey from './ColorKey.jsx'

const LABELS = 5
const stepFor = (top) => [1, 2, 5, 10, 20, 50, 100, 200].find((step) => top / step <= 5) ?? 500

// Stacked bars. `show` lists the parts from top to bottom. Clicking a day's bar opens that day.
export default function AttendanceChart({ title, bars, show, onPick }) {
  const [active, setActive] = useState(null)
  const top = Math.max(1, ...bars.map((bar) => show.reduce((sum, key) => sum + bar[key], 0)))
  const step = stepFor(top)
  const max = Math.ceil(top / step) * step
  const ticks = Array.from({ length: max / step + 1 }, (_, index) => index * step)
  const every = Math.ceil(bars.length / LABELS)
  const shown = active !== null && bars[active]

  return (
    <div className="min-w-0">
      <h3 className="mb-3 font-semibold">{title}</h3>
      <div className="relative ml-9.5 h-60 border-b border-[#a9a3c9]">
        {ticks.map((tick) => (
          <div key={tick} style={{ bottom: `${(tick / max) * 100}%` }} className="absolute inset-x-0 border-t border-[#ececf7]">
            <span className="absolute -top-2.5 -left-9.5 w-8 text-right text-[0.8125rem] text-school-lilac">{formatNumber(tick)}</span>
          </div>
        ))}
        <div className="absolute inset-0 flex items-end justify-around gap-0.5">
          {bars.map((bar, index) => {
            const hover = {
              onPointerEnter: () => setActive(index),
              onPointerLeave: () => setActive(null),
              onFocus: () => setActive(index),
              onBlur: () => setActive(null),
            }
            return (
              <button
                key={bar.day ?? bar.key}
                type="button"
                {...hover}
                onClick={() => bar.day && onPick(bar.day)}
                aria-label={`${bar.name}: ${bar.present} present, ${bar.half} half day absent, ${bar.absent} absent`}
                className={`flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-0.5 hover:bg-school-lavender/40 focus-visible:outline-3 focus-visible:outline-school-gold ${
                  bar.day ? 'cursor-pointer' : 'cursor-default'
                }`}
              >
                {show
                  .filter((key) => bar[key] > 0)
                  .map((key) => (
                    <i
                      key={key}
                      style={{ height: `calc(${(bar[key] / max) * 100}% - 2px)` }}
                      className={`block w-[min(1.5rem,72%)] first:rounded-t ${parts[key].color}`}
                    />
                  ))}
              </button>
            )
          })}
        </div>
        {shown && (
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute top-1.5 z-10 rounded-lg bg-school-navy px-3 py-2 text-sm leading-relaxed whitespace-nowrap text-white ${
              active < bars.length / 2 ? 'right-1' : 'left-1'
            }`}
          >
            <b className="block">{shown.name}</b>
            {Object.entries(parts).map(([key, part]) => (
              <span key={key} className="flex items-center gap-2">
                <ColorKey color={part.color} className="ring-1 ring-white" />
                {part.label}: {formatNumber(shown[key])}
              </span>
            ))}
            <span className="block">Late: {formatNumber(shown.late)}</span>
          </div>
        )}
      </div>
      <div aria-hidden="true" className="mt-1.5 ml-9.5 flex justify-around gap-0.5 text-[0.8125rem] text-school-lilac">
        {bars.map((bar, index) => (
          <span key={bar.day ?? bar.key} className="flex min-w-0 flex-1 justify-center whitespace-nowrap">
            {index % every === 0 ? bar.short : ''}
          </span>
        ))}
      </div>
    </div>
  )
}
