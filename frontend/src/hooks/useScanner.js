import { useEffect, useRef } from 'react'

const QR_VALUE = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const SAME_SCAN_MS = 3000 // A scanner may read one ID twice.
const TYPING_GAP_MS = 500 // Scanners type much faster than people.

// A USB QR scanner types the value like a keyboard, usually ending with Enter. Calls onScan(value).
export default function useScanner(onScan) {
  const handler = useRef(onScan)
  useEffect(() => {
    handler.current = onScan
  })

  useEffect(() => {
    let typed = ''
    let lastKey = 0
    let lastValue = null
    let lastScan = 0

    function finish() {
      const value = typed.trim()
      typed = ''
      const now = Date.now()
      if (!value || (value === lastValue && now - lastScan < SAME_SCAN_MS)) return
      lastValue = value
      lastScan = now
      handler.current(value)
    }

    function handleKey(event) {
      if (event.ctrlKey || event.altKey || event.metaKey) return
      const now = Date.now()
      const fast = now - lastKey < TYPING_GAP_MS
      if (event.key === 'Enter') {
        // Keeps the scanner's Enter from pressing a button such as Log out.
        if (fast) event.preventDefault()
        if (fast) finish()
        typed = ''
        return
      }
      if (event.key.length !== 1) return
      typed = fast ? typed + event.key : event.key
      lastKey = now
      if (QR_VALUE.test(typed)) finish()
    }

    window.addEventListener('keydown', handleKey, true)
    return () => window.removeEventListener('keydown', handleKey, true)
  }, [])
}
