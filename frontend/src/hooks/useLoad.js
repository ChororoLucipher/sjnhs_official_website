import { useEffect, useState } from 'react'
import { api } from '../services/api.js'

// Loads data from the backend, and again when the path changes or reload() is called.
// keepPrevious keeps the old data on screen until the new path responds. Use it for filtered lists.
export default function useLoad(path, { keepPrevious = false } = {}) {
  const [version, setVersion] = useState(0)
  const [result, setResult] = useState({ path: null, version: null, data: null, error: null })

  useEffect(() => {
    let current = true
    api.get(path).then(
      (data) => current && setResult({ path, version, data, error: null }),
      (error) => current && setResult({ path, version, data: null, error }),
    )
    return () => {
      current = false
    }
  }, [path, version])

  const ready = result.path === path
  return {
    data: ready || keepPrevious ? result.data : null,
    error: ready ? result.error : null,
    loading: !ready || result.version !== version,
    reload: () => setVersion((value) => value + 1),
  }
}
