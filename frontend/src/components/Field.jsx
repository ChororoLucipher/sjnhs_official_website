import { useId } from 'react'

// Text input, or a select when `options` is given.
export default function Field({ label, error, hint, options, className = '', ...rest }) {
  const id = useId()
  const note = error ?? hint
  const shared = {
    ...rest,
    id,
    'aria-invalid': Boolean(error),
    'aria-describedby': note ? `${id}-note` : undefined,
    className: `mt-1 block w-full rounded-md bg-white px-3 py-2 text-base focus-visible:outline-3 focus-visible:outline-school-gold disabled:bg-slate-100 ${
      error ? 'border-2 border-red-800' : 'border border-[#a9a3c9]'
    }`,
  }

  return (
    <div className={className}>
      <label htmlFor={id} className="text-[0.9375rem] font-medium">
        {label}
      </label>
      {options ? (
        <select {...shared}>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      ) : (
        <input type="text" {...shared} />
      )}
      {note && (
        <p id={`${id}-note`} className={`mt-1 text-sm ${error ? 'text-red-800' : 'text-school-lilac'}`}>
          {note}
        </p>
      )}
    </div>
  )
}
