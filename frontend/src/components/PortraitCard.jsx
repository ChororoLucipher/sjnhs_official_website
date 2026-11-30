// `wide` places the name beside the photo instead of below it.
export default function PortraitCard({ person, wide = false }) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-5 rounded-[0.75rem] border-b-4 border-school-gold bg-white p-5 text-center shadow-[0_0.125rem_0.5rem_rgb(90_65_165/0.35)] ${
        wide ? 'sm:flex-row sm:gap-9 sm:text-left' : ''
      }`}
    >
      <img
        src={person.photo}
        alt={`Portrait of ${person.name}`}
        width="640"
        height="800"
        className="h-[14.6875rem] w-[12.5rem] shrink-0 rounded-lg object-cover object-[50%_12%] xl:h-[19.125rem] xl:w-[16.25rem]"
      />
      <div>
        <h2 className="font-heading text-[1.4375rem] leading-tight font-extrabold uppercase xl:text-[1.875rem]">
          {person.name}
        </h2>
        <p className="mt-2 text-[1.0625rem] leading-snug xl:text-[1.375rem]">{person.position}</p>
      </div>
    </div>
  )
}
