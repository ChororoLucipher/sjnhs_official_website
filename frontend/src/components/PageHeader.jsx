export default function PageHeader({ title, note }) {
  return (
    <div className="border-b-4 border-school-gold bg-linear-to-r from-school-navy to-school-violet px-4 py-10 xl:-mt-[3.5rem] xl:px-[6.75rem] xl:pt-[6rem] xl:pb-[2.75rem]">
      <h1 className="font-heading text-4xl font-extrabold text-white xl:text-[3rem]">{title}</h1>
      {note && <p className="mt-1.5 font-script text-xl font-semibold text-white italic xl:text-[1.6rem]">{note}</p>}
    </div>
  )
}
