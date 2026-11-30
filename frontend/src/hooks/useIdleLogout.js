import { useEffect } from 'react'
import { api } from '../services/api.js'
import { useAuth } from './useAuth.js'

const IDLE_MS = 30 * 60 * 1000
const TELL_SERVER_MS = 60 * 1000
const CHECK_MS = 15 * 1000
const KEY = 'sjnhs_last_active'

// Shared between tabs, so working in one tab keeps the others logged in.
function readShared() {
  try {
    return Number(localStorage.getItem(KEY)) || 0
  } catch {
    return 0
  }
}
function writeShared(time) {
  try {
    localStorage.setItem(KEY, String(time))
  } catch {
    // Private windows may block storage. This tab then keeps its own time.
  }
}

// Logs out after 30 minutes without typing, clicking, touching or scrolling.
export default function useIdleLogout() {
  const { endIdle } = useAuth()

  useEffect(() => {
    let lastActive = Date.now()
    let lastTold = Date.now()
    writeShared(lastActive)

    const isIdle = (now) => now - Math.max(lastActive, readShared()) >= IDLE_MS
    function handleUse() {
      const now = Date.now()
      // The computer may have been asleep, so check before counting this as use.
      if (isIdle(now)) return endIdle()
      if (now - lastActive > 1000) writeShared(now)
      lastActive = now
      if (now - lastTold < TELL_SERVER_MS) return undefined
      lastTold = now
      api.post('/auth/active').catch(() => {})
      return undefined
    }
    const check = () => isIdle(Date.now()) && endIdle()

    const events = ['keydown', 'pointerdown', 'wheel', 'touchmove']
    const options = { capture: true, passive: true }
    for (const name of events) window.addEventListener(name, handleUse, options)
    document.addEventListener('visibilitychange', check)
    const timer = setInterval(check, CHECK_MS)
    return () => {
      for (const name of events) window.removeEventListener(name, handleUse, options)
      document.removeEventListener('visibilitychange', check)
      clearInterval(timer)
    }
  }, [endIdle])
}
