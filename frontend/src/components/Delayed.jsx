import { useEffect, useState } from 'react'

const WAIT_MS = 250

// Shows a loading indicator only when a response is really slow. It never holds back the page:
// the moment the response arrives, this is removed, whether or not it was showing.
export default function Delayed({ fallback = null, children }) {
  const [late, setLate] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setLate(true), WAIT_MS)
    return () => clearTimeout(timer)
  }, [])

  return late ? children : fallback
}
