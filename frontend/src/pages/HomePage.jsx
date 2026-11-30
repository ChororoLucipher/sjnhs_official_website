import DepEdCards from '../components/DepEdCards.jsx'
import HeroBanner from '../components/HeroBanner.jsx'
import LatestNews from '../components/LatestNews.jsx'
import QuickLinks from '../components/QuickLinks.jsx'
import { school } from '../data/site.js'
import { slides } from '../data/slides.js'

export default function HomePage() {
  return (
    <>
      <h1 className="sr-only">{school.name}</h1>
      <HeroBanner slides={slides} />
      <div className="px-4 pt-10 pb-6 xl:px-[2.5rem] xl:pt-[1.875rem] xl:pb-0">
        <DepEdCards />
        <div className="mt-8 grid gap-8 xl:mt-[1.125rem] xl:grid-cols-[871fr_681fr] xl:gap-[2.375rem]">
          <LatestNews />
          <QuickLinks />
        </div>
      </div>
    </>
  )
}
