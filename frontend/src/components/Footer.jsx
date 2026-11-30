import { school, socialLinks } from '../data/site.js'
import Icon from './Icon.jsx'

const socialClass = 'flex size-9 items-center justify-center rounded-full bg-white text-school-navy'

function FooterShape() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1672 113"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-x-0 top-0 h-28 w-full xl:h-full"
    >
      <path className="fill-school-violet" d="M60 34C180 22 330 20 480 26 700 34 950 38 1150 33 1250 29 1380 30 1480 34V60H60Z" />
      <path
        className="fill-school-navy"
        d="M0 22C30 30 70 34 90 36 180 34 330 26 480 28 700 35 950 39 1150 35 1250 33 1380 32 1480 34 1560 36 1620 28 1672 1V113H0Z"
      />
      <path className="fill-school-gold" d="M0 0C50 22 110 28 200 31L90 36C50 33 20 28 0 22Z" />
      <path className="fill-school-gold" d="M1480 34C1560 24 1620 16 1672 0V2C1620 28 1560 36 1480 34Z" />
    </svg>
  )
}

export default function Footer() {
  return (
    <footer className="relative overflow-hidden text-white xl:-mt-[0.4375rem] xl:h-[7.0625rem]">
      <div className="absolute inset-x-0 top-20 bottom-0 bg-school-navy xl:hidden" />
      <FooterShape />
      <Icon
        name="leaf"
        className="absolute right-[0.5rem] bottom-[0.125rem] hidden size-[4.75rem] text-school-lilac xl:block"
      />
      <div className="relative grid justify-items-center gap-6 px-4 pt-20 pb-8 text-center xl:h-full xl:grid-cols-[29rem_1fr_29rem] xl:items-center xl:gap-0 xl:px-0 xl:pt-[2.125rem] xl:pb-0">
        <div className="flex items-center gap-[0.625rem] text-left text-lg xl:w-full xl:pl-[3.875rem] xl:text-[1.25rem] xl:leading-[1.375rem]">
          <span className="flex size-[2.875rem] items-center justify-center rounded-full bg-[#160545]">
            <Icon name="pin" className="size-[1.875rem]" />
          </span>
          <p>
            {school.name}
            <br />
            {school.location}
          </p>
        </div>

        <p className="font-script text-2xl font-medium italic xl:flex xl:h-[3rem] xl:w-[41.25rem] xl:items-center xl:justify-center xl:border-x-2 xl:border-white/90 xl:text-[1.7rem] xl:whitespace-nowrap">
          “{school.motto}”
        </p>

        <div className="flex items-center gap-[0.75rem] xl:w-full xl:pl-[5rem]">
          <span className="mr-[1.125rem] text-lg xl:text-[1.25rem]">Follow Us:</span>
          {socialLinks.map((link) =>
            link.url ? (
              <a
                key={link.label}
                href={link.url}
                aria-label={link.label}
                className={`${socialClass} hover:bg-school-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-school-gold`}
              >
                <Icon name={link.icon} className="size-[1.375rem]" />
              </a>
            ) : (
              <span key={link.label} title={`${link.label} (coming soon)`} className={socialClass}>
                <Icon name={link.icon} className="size-[1.375rem]" />
              </span>
            ),
          )}
        </div>
      </div>
    </footer>
  )
}
