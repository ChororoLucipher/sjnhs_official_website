import { useState } from 'react'
import { Link } from 'react-router'
import { eventPath } from '../data/events.js'
import useAutoSlide from '../hooks/useAutoSlide.js'
import Icon from './Icon.jsx'

const SLIDE_INTERVAL_MS = 2000

function ArrowButton({ label, icon, onClick, className }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={`absolute top-1/2 z-10 hidden size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-[#1c1432]/85 text-white hover:bg-school-violet focus-visible:outline-2 focus-visible:outline-school-gold md:flex xl:top-[17.75rem] xl:size-[2.75rem] ${className}`}
    >
      <Icon name={icon} className="size-[1.375rem]" />
    </button>
  )
}

function BannerCorners() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1672 460"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 hidden size-full xl:block"
    >
      <path className="fill-school-violet opacity-70" d="M0 348C60 375 170 425 300 460H210C130 440 50 400 0 372Z" />
      <path className="fill-school-violet" d="M0 372C50 400 130 440 210 460H135C90 450 40 430 0 410Z" />
      <path className="fill-school-gold" d="M0 410C40 430 90 450 135 460H0Z" />
      <path className="fill-white" d="M1672 398C1640 420 1580 445 1505 460H1535C1600 448 1645 430 1672 412Z" />
      <path className="fill-school-navy" d="M1672 412C1645 430 1600 448 1535 460H1590C1630 452 1655 443 1672 434Z" />
      <path className="fill-school-gold" d="M1672 434C1655 443 1630 452 1590 460H1672Z" />
    </svg>
  )
}

function SlideText({ slide }) {
  return (
    <div className="relative flex h-full flex-col items-start px-6 pt-10 pb-20 text-white md:px-20 xl:px-0 xl:pt-[9.875rem] xl:pb-0 xl:pl-[6.75rem]">
      <p className="bg-school-gold px-8 py-1.5 font-heading text-lg font-extrabold text-school-navy uppercase [clip-path:polygon(1rem_0,100%_0,calc(100%-1rem)_100%,0_100%)] xl:-ml-[2.9375rem] xl:flex xl:h-[2.625rem] xl:w-[16.875rem] xl:items-center xl:justify-center xl:px-0 xl:py-0 xl:pl-[0.75rem] xl:text-[1.6875rem]">
        Latest Event
      </p>
      <h2 className="mt-3 font-heading text-4xl font-extrabold md:text-5xl xl:mt-[0.3125rem] xl:text-[3.625rem] xl:leading-[4.25rem] xl:whitespace-nowrap">
        {slide.titleLead} <span className="text-school-gold">{slide.titleAccent}</span>
      </h2>
      <p className="font-script text-2xl font-semibold italic md:text-3xl xl:mt-[-0.25rem] xl:text-[2.6rem] xl:leading-[2.75rem] xl:whitespace-nowrap">
        {slide.subtitle}
      </p>
      <p className="mt-3 max-w-xl text-lg xl:mt-[0.75rem] xl:max-w-[36rem] xl:text-[1.3rem] xl:leading-[1.625rem]">
        {slide.description}
      </p>
      <Link
        to={eventPath(slide)}
        className="mt-5 flex items-center gap-[0.75rem] rounded-full border-2 border-white px-6 py-2 text-lg font-medium hover:bg-white hover:text-school-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-school-gold xl:absolute xl:top-[24.4375rem] xl:mt-0 xl:h-[2.75rem] xl:px-[1.65rem] xl:py-0 xl:text-[1.3125rem]"
      >
        Read More
        <span className="sr-only"> about {slide.titleLead} {slide.titleAccent}</span>
        <Icon name="arrowRight" className="size-[1.5rem]" />
      </Link>
    </div>
  )
}

export default function HeroBanner({ slides }) {
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [stopped, setStopped] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const { index, goTo, next, previous } = useAutoSlide(slides.length, SLIDE_INTERVAL_MS, hovered || focused || stopped)

  function handleBlur(event) {
    if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false)
  }

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Latest events"
      onPointerEnter={(event) => event.pointerType === 'mouse' && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={(event) => event.target.matches(':focus-visible') && setFocused(true)}
      onBlur={handleBlur}
      className="group relative overflow-hidden bg-school-navy xl:-mt-[8.5rem] xl:h-[28.75rem]"
    >
      <div className="grid h-full">
        {slides.map((slide, slideIndex) => {
          const active = slideIndex === index
          return (
            <div
              key={slide.titleAccent}
              role="group"
              aria-roledescription="slide"
              aria-label={`${slideIndex + 1} of ${slides.length}`}
              inert={!active}
              className={`relative col-start-1 row-start-1 transition-opacity duration-500 motion-reduce:transition-none ${
                active ? 'z-[1] opacity-100' : 'opacity-0'
              }`}
            >
              <img
                src={slide.image}
                alt={slide.imageAlt}
                style={{ objectPosition: slide.focus }}
                className="absolute inset-0 size-full object-cover xl:top-[5rem] xl:left-[24%] xl:h-[23.75rem] xl:w-[76%]"
              />
              <div className="absolute inset-0 bg-school-navy/75 xl:bg-transparent xl:bg-linear-to-r xl:from-school-navy xl:from-24% xl:via-school-navy/80 xl:via-38% xl:to-transparent xl:to-58%" />
              <BannerCorners />
              <SlideText slide={slide} />
            </div>
          )
        })}
      </div>

      <ArrowButton label="Previous slide" icon="chevronLeft" onClick={previous} className="left-4 xl:left-[1.6875rem]" />
      <ArrowButton label="Next slide" icon="chevronRight" onClick={next} className="right-4 xl:right-[1.6875rem]" />

      <div className="absolute inset-x-0 bottom-5 z-10 flex items-center justify-center gap-[0.8125rem] xl:bottom-[1rem]">
        {slides.map((slide, slideIndex) => (
          <button
            key={slide.titleAccent}
            type="button"
            aria-label={`Show slide ${slideIndex + 1}`}
            aria-current={slideIndex === index}
            onClick={() => goTo(slideIndex)}
            className={`relative size-4 cursor-pointer rounded-full border-2 border-white before:absolute before:-inset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-school-gold ${
              slideIndex === index ? 'bg-white' : 'bg-transparent'
            }`}
          />
        ))}
        <button
          type="button"
          aria-label={stopped ? 'Play slideshow' : 'Pause slideshow'}
          onClick={() => setStopped((current) => !current)}
          className="absolute left-1/2 ml-14 flex size-7 cursor-pointer items-center justify-center rounded-full bg-[#1c1432]/85 text-white opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-school-gold pointer-coarse:opacity-100"
        >
          <Icon name={stopped ? 'play' : 'pause'} className="size-3.5" />
        </button>
      </div>
    </section>
  )
}
