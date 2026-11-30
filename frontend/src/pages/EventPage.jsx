import { useEffect } from 'react'
import { Link, useParams } from 'react-router'
import EventCard from '../components/EventCard.jsx'
import EventFacts from '../components/EventFacts.jsx'
import PageHeader from '../components/PageHeader.jsx'
import Panel from '../components/Panel.jsx'
import { events } from '../data/events.js'
import MessagePage from './MessagePage.jsx'

export default function EventPage() {
  const { slug } = useParams()
  const event = events.find((item) => item.slug === slug)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [slug])

  if (!event) return <MessagePage title="Event not found" message="The event you are looking for does not exist." />

  const title = (
    <>
      {event.titleLead} <span className="text-school-gold">{event.titleAccent}</span>
    </>
  )
  return (
    <article>
      <PageHeader title={title} note={event.subtitle} />
      <div className="mx-auto w-full max-w-7xl px-4 pt-7 pb-12 xl:max-w-[92rem] xl:px-[1.625rem] xl:pt-[2.4rem]">
        <img
          src={event.image}
          alt={event.imageAlt}
          width="2048"
          height="1536"
          style={{ objectPosition: event.pageFocus }}
          className="aspect-[4/3] w-full rounded-[0.75rem] object-cover sm:aspect-[2/1]"
        />
        <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)] xl:mt-[2.4rem] xl:gap-[2.6rem]">
          <section aria-label="Story">
            <p className="font-script text-2xl leading-snug font-semibold text-school-violet italic xl:text-[1.9rem]">{event.description}</p>
            {event.story.map((paragraph) => (
              <p key={paragraph} className="mt-5 text-lg leading-relaxed text-[#140c33] xl:text-[1.28rem]">
                {paragraph}
              </p>
            ))}
            <Link
              to="/"
              className="mt-8 inline-block rounded-full bg-school-navy px-6 py-3 font-semibold text-white hover:bg-school-violet focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-school-navy xl:text-[1.1rem]"
            >
              Back to home
            </Link>
          </section>
          <Panel title="Event details" icon="calendar">
            <EventFacts facts={event.facts} />
          </Panel>
        </div>
        <section className="mt-12 border-t-4 border-school-gold pt-7">
          <h2 className="font-heading text-2xl font-bold xl:text-[1.9rem]">Other events</h2>
          <div className="mt-4 grid gap-5 lg:grid-cols-2">
            {events
              .filter((item) => item !== event)
              .map((item) => (
                <EventCard key={item.slug} event={item} />
              ))}
          </div>
        </section>
      </div>
    </article>
  )
}
