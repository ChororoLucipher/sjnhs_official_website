import ColorKey from './ColorKey.jsx'

const columns = { 4: 'lg:grid-cols-4', 5: 'lg:grid-cols-5', 6: 'lg:grid-cols-6' }

// items: [[number, label, color of its chart key (optional)]]
export default function Stats({ items }) {
  return (
    <dl className={`mb-5 grid grid-cols-2 rounded-[0.625rem] border border-school-lavender bg-white ${columns[items.length]}`}>
      {items.map(([number, label, color]) => (
        <div key={label} className="flex flex-col-reverse border-school-lavender px-5 py-4 lg:not-first:border-l">
          <dt className="flex items-center gap-2 text-[0.9375rem] text-school-lilac">
            {color && <ColorKey color={color} />}
            {label}
          </dt>
          <dd className="font-heading text-3xl leading-tight font-extrabold text-school-navy">{number}</dd>
        </div>
      ))}
    </dl>
  )
}
