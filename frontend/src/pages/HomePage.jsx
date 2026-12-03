import DepEdCards from '../components/DepEdCards.jsx'
import HeroBanner from '../components/HeroBanner.jsx'
import LatestNews from '../components/LatestNews.jsx'
import QuickLinks from '../components/QuickLinks.jsx'
import { school } from '../data/site.js'
import { events } from '../data/events.js'

export default function HomePage() {
  return (
    <>
      <h1 className="sr-only">{school.name}</h1>
      <HeroBanner slides={events} />
      <div className="px-4 pt-10 pb-6 xl:px-[2.5rem] xl:pt-[1.875rem] xl:pb-0">
        <div className="grid gap-8 xl:grid-cols-[871fr_681fr] xl:gap-[2.375rem]">
          <LatestNews />
          <QuickLinks />
        </div>
        <div className="mt-12 xl:mt-[2.25rem]">
          <DepEdCards />
        </div>
      </div>
    </>
  )
}
