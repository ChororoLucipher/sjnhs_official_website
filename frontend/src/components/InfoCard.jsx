import Icon from './Icon.jsx'

function CornerSwoosh({ className }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 150 78"
      preserveAspectRatio="none"
      className={`pointer-events-none absolute bottom-0 h-[4.875rem] w-[9.375rem] ${className}`}
    >
      <path className="fill-school-navy" d="M0 18C25 48 65 68 110 78H0Z" />
      <path className="fill-school-violet" d="M0 22C20 42 55 66 98 78H62C35 68 15 55 0 42Z" />
      <path className="fill-school-gold" d="M0 0C30 42 80 66 150 78H116C70 70 25 48 0 18Z" />
    </svg>
  )
}

export default function InfoCard({ title, icon, watermark, swooshRight = false, children }) {
  const indent = swooshRight ? 'pl-[8.625rem]' : 'pl-[9.25rem]'
  const bodyIndent = swooshRight ? 'sm:pl-[8.625rem]' : 'sm:pl-[9.25rem]'

  return (
    <section className="relative min-h-[9.0625rem] rounded-[0.625rem] bg-linear-to-r from-white to-[#eae8fc] shadow-[0_0.125rem_0.375rem_rgb(90_65_165/0.45)] ring-1 ring-school-lavender">
      <div className="absolute inset-0 overflow-hidden rounded-[0.625rem]">
        <Icon
          name={watermark}
          className={`absolute bottom-[0.375rem] size-[6rem] text-school-lavender ${swooshRight ? 'right-[0.25rem]' : 'right-0'}`}
        />
        <CornerSwoosh className="left-0" />
        {swooshRight && <CornerSwoosh className="right-0 -scale-x-100 max-xl:h-[3.5rem] xl:h-[2.75rem]" />}
      </div>

      <svg
        aria-hidden="true"
        viewBox="0 0 345 36"
        preserveAspectRatio="none"
        className="absolute top-[0.125rem] left-[7.8125rem] h-[2.25rem] w-[65%] max-w-[calc(100%-8.5rem)]"
      >
        <defs>
          <linearGradient id="card-ribbon" x1="0" x2="1">
            <stop offset="0.45" stopColor="var(--color-school-navy)" />
            <stop offset="1" stopColor="var(--color-school-lilac)" />
          </linearGradient>
        </defs>
        <path fill="url(#card-ribbon)" d="M0 2 345 0C335 22 320 36 290 36H0Z" />
      </svg>

      <div className={`absolute -top-[0.75rem] flex size-[5.875rem] items-center justify-center rounded-full border-[0.25rem] border-white bg-school-navy text-white ${swooshRight ? 'left-[1.75rem]' : 'left-[2.375rem]'}`}>
        <Icon name={icon} className="size-[3.75rem]" />
      </div>

      <div className="relative">
        <h2
          className={`flex h-[2.375rem] items-center pt-[0.1875rem] font-heading text-[1.3rem] font-bold text-white sm:text-[1.5rem] ${indent}`}
        >
          {title}
        </h2>
        <div
          className={`pt-[0.5625rem] pb-4 text-[1.06rem] leading-[1.375rem] font-normal text-[#1a1040] max-sm:px-5 max-sm:pt-12 max-sm:pb-16 xl:pb-[0.5rem] ${bodyIndent}`}
        >
          {children}
        </div>
      </div>
    </section>
  )
}
