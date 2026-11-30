export default function PageTitle({ title, note, children }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="font-heading text-[1.75rem] leading-tight font-bold text-school-navy">{title}</h1>
        {note && <p className="mt-1 text-school-lilac">{note}</p>}
      </div>
      <div className="flex flex-wrap gap-2.5 print:hidden">{children}</div>
    </div>
  )
}
