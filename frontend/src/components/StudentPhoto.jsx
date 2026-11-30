import { useState } from 'react'

// Photo, or initials when there is none. Pulses while the photo is loading.
export default function StudentPhoto({ student, className = 'size-9.5 text-sm', version = 0, path = '/students', round = true }) {
  const [failed, setFailed] = useState(null)
  const [loaded, setLoaded] = useState(null)
  const src = `/api${path}/${student.id}/photo?v=${version}`
  const shape = `inline-flex shrink-0 items-center justify-center ${round ? 'rounded-full' : ''} bg-school-lavender object-cover font-semibold text-school-navy ${className}`

  if (student.has_photo && failed !== src) {
    return (
      <img
        src={src}
        alt=""
        onLoad={() => setLoaded(src)}
        onError={() => setFailed(src)}
        className={`${shape} ${loaded === src ? '' : 'animate-pulse'}`}
      />
    )
  }
  return (
    <span aria-hidden="true" className={shape}>
      {`${student.last_name[0] ?? ''}${student.first_name[0] ?? ''}`.toUpperCase()}
    </span>
  )
}
