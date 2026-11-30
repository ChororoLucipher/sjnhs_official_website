import { useState } from 'react'

// Runs a save action and keeps its busy state, error and field errors.
export default function useSubmit() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  async function submit(action) {
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (problem) {
      setError(problem)
    } finally {
      setBusy(false)
    }
  }

  return { busy, error, fields: error?.fields ?? {}, submit, fail: setError }
}
