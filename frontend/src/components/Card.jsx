export default function Card({ title, className = '', children }) {
  return (
    <section className={`min-w-0 rounded-[0.625rem] border border-school-lavender bg-white p-5 ${className}`}>
      {title && <h2 className="mb-3.5 font-heading text-[1.1875rem] font-bold text-school-navy">{title}</h2>}
      {children}
    </section>
  )
}
