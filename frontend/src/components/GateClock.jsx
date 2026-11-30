import { useEffect, useState } from 'react'

const zone = { timeZone: 'Asia/Manila' }
const time = new Intl.DateTimeFormat('en-US', { ...zone, hour: 'numeric', minute: '2-digit', second: '2-digit' })
const date = new Intl.DateTimeFormat('en-US', { ...zone, dateStyle: 'full' })

export default function GateClock() {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <p className="font-heading text-2xl leading-tight font-bold tabular-nums sm:ml-auto sm:text-right sm:text-3xl">
      {time.format(now)}
      <span className="block font-sans text-[0.9375rem] font-medium">{date.format(now)}</span>
    </p>
  )
}
