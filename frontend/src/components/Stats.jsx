// items: [[number, label]]
export default function Stats({ items }) {
  return (
    <dl className="mb-5 grid grid-cols-2 rounded-[0.625rem] border border-school-lavender bg-white lg:grid-cols-4">
      {items.map(([number, label]) => (
        <div key={label} className="flex flex-col-reverse border-school-lavender px-5 py-4 lg:not-first:border-l">
          <dt className="text-[0.9375rem] text-school-lilac">{label}</dt>
          <dd className="font-heading text-3xl leading-tight font-extrabold text-school-navy">{number}</dd>
        </div>
      ))}
    </dl>
  )
}
