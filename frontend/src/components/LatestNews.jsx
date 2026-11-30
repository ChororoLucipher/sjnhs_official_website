import { Link } from 'react-router'
import { news } from '../data/news.js'
import { newsPage } from '../data/site.js'
import Icon from './Icon.jsx'
import Panel from './Panel.jsx'

const dateFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' })

export default function LatestNews() {
  const item = news[0]

  const viewAll = (
    <Link
      to={newsPage.to}
      className="flex items-center gap-[0.625rem] text-[1.125rem] font-medium whitespace-nowrap hover:text-school-gold focus-visible:outline-2 focus-visible:outline-school-gold"
    >
      View All
      <Icon name="arrowRight" className="size-[1.25rem]" />
    </Link>
  )

  return (
    <Panel title="Latest News & Announcements" icon="megaphone" action={viewAll}>
      {item ? (
        <article className="flex flex-col gap-4 p-4 sm:flex-row xl:gap-[1.3125rem] xl:px-[1.125rem] xl:pt-[0.6875rem] xl:pb-[0.5rem]">
          <img
            src={item.image}
            alt={item.imageAlt}
            className="aspect-video w-full rounded-lg object-cover object-[50%_42%] sm:w-[17.9375rem] sm:shrink-0 xl:aspect-auto xl:h-[7.25rem]"
          />
          <div>
            <h3 className="font-condensed text-2xl font-semibold xl:text-[1.59rem] xl:leading-[1.875rem]">{item.title}</h3>
            <p className="mt-1 max-w-[30rem] text-[1.1rem] leading-[1.25rem] font-medium text-[#140c33] xl:mt-[0.125rem]">
              {item.description}
            </p>
            <p className="mt-2 flex items-center gap-[0.5625rem] text-[0.9rem] font-medium xl:mt-[0.1875rem]">
              <Icon name="calendar" className="size-[1.125rem]" />
              <time dateTime={item.date}>{dateFormat.format(new Date(item.date))}</time>
            </p>
          </div>
        </article>
      ) : (
        <p className="p-6 text-lg">No news has been posted yet. Please check back soon.</p>
      )}
    </Panel>
  )
}
