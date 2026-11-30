import { useEffect, useState } from 'react'

// Cycles through `count` slides every `interval` ms until `paused`.
export default function useAutoSlide(count, interval, paused) {
  const [index, setIndex] = useState(0)

  useEffect(() => {
    if (paused || count < 2) return undefined
    const timer = setTimeout(() => setIndex((index + 1) % count), interval)
    return () => clearTimeout(timer)
  }, [index, count, interval, paused])

  return {
    index,
    goTo: setIndex,
    next: () => setIndex((index + 1) % count),
    previous: () => setIndex((index - 1 + count) % count),
  }
}
