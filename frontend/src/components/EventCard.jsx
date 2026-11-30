import { Link } from 'react-router'
import { eventPath } from '../data/events.js'
import Icon from './Icon.jsx'

export default function EventCard({ event }) {
  return (
    <Link
      to={eventPath(event)}
      className="group flex flex-col overflow-hidden rounded-[0.75rem] border border-school-lavender bg-white shadow-sm hover:border-school-lilac focus-visible:outline-3 focus-visible:outline-school-gold sm:flex-row"
    >
      <img
        src={event.image}
        alt=""
        loading="lazy"
        style={{ objectPosition: event.focus }}
        className="aspect-video w-full object-cover sm:aspect-auto sm:h-36 sm:w-48 sm:shrink-0 xl:h-[9.5rem] xl:w-[15rem]"
      />
      <span className="flex min-w-0 flex-col justify-center p-4 xl:px-[1.4rem]">
        <span className="font-heading text-xl font-bold xl:text-[1.45rem]">
          {event.titleLead} {event.titleAccent}
        </span>
        <span className="mt-0.5 text-school-lilac xl:text-[1.1rem]">{event.subtitle}</span>
        <span className="mt-2.5 flex items-center gap-2 font-semibold group-hover:underline xl:text-[1.1rem]">
          Read More
          <Icon name="arrowRight" className="size-[1.15rem]" />
        </span>
      </span>
    </Link>
  )
}
