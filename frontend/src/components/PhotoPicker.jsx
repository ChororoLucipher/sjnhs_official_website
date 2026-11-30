import { useEffect, useRef, useState } from 'react'
import Button from './Button.jsx'

const MAX_BYTES = 5 * 1024 * 1024
const TYPES = ['image/jpeg', 'image/png', 'image/webp']

export default function PhotoPicker({ onChange, current }) {
  const inputRef = useRef(null)
  const [preview, setPreview] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview])

  function choose(event) {
    const file = event.target.files[0]
    if (!file) return
    const problem = !TYPES.includes(file.type)
      ? 'Choose a JPG, PNG or WebP photo.'
      : file.size > MAX_BYTES
        ? 'The photo is larger than 5 MB.'
        : null
    setError(problem)
    setPreview(problem ? null : URL.createObjectURL(file))
    onChange(problem ? null : file)
    event.target.value = ''
  }

  return (
    <div className="rounded-[0.625rem] border-2 border-dashed border-[#a9a3c9] px-3.5 py-6 text-center">
      {preview ? (
        <img src={preview} alt="Chosen photo" className="mx-auto mb-3 size-28 rounded-full object-cover" />
      ) : (
        <div className="mb-3 flex justify-center">{current}</div>
      )}
      <input ref={inputRef} type="file" accept={TYPES.join()} onChange={choose} aria-label="Student photo" className="hidden" />
      <Button look="plain" onClick={() => inputRef.current.click()}>
        Choose photo
      </Button>
      <p className={`mt-2 text-sm ${error ? 'text-red-800' : 'text-school-lilac'}`} role={error ? 'alert' : undefined}>
        {error ?? 'JPG, PNG or WebP, up to 5 MB. Saved privately in Cloudinary.'}
      </p>
    </div>
  )
}
