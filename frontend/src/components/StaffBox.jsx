// `lead` gives the navy style used for team leaders.
export default function StaffBox({ person, lead = false }) {
  const boxClass = lead
    ? 'border-b-4 border-school-gold bg-school-navy text-white'
    : 'border border-school-lavender bg-white'

  return (
    <div
      className={`flex h-full flex-col justify-center rounded-[0.75rem] px-3.5 py-3 text-center xl:py-[1.15rem] shadow-[0_0.0625rem_0.3rem_rgb(90_65_165/0.25)] ${boxClass}`}
    >
      <p
        className={`font-heading leading-tight font-bold uppercase ${lead ? 'text-[1.0625rem] xl:text-[1.375rem]' : 'text-[0.96875rem] xl:text-[1.25rem]'}`}
      >
        {person.name}
      </p>
      <p
        className={`mt-1 text-[0.90625rem] leading-snug xl:text-[1.1875rem] ${lead ? 'text-school-lavender' : 'text-school-navy/90'}`}
      >
        {person.position}
      </p>
    </div>
  )
}
