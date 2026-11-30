// facts: [label, value]. Facts without a value are left out.
export default function EventFacts({ facts }) {
  return (
    <dl className="grid gap-4 p-5 xl:gap-[1.1rem] xl:p-[1.4rem]">
      {facts
        .filter(([, value]) => value)
        .map(([label, value]) => (
          <div key={label} className="border-l-4 border-school-gold pl-3.5">
            <dt className="text-[0.95rem] font-medium text-school-lilac xl:text-[1rem]">{label}</dt>
            <dd className="text-lg leading-snug font-medium xl:text-[1.2rem]">{value}</dd>
          </div>
        ))}
    </dl>
  )
}
