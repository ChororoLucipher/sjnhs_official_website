import { useEffect } from 'react'
import { Link, useParams } from 'react-router'
import Icon from '../components/Icon.jsx'
import LoadState from '../components/LoadState.jsx'
import PageHeader from '../components/PageHeader.jsx'
import PdfLink from '../components/PdfLink.jsx'
import { issuanceName, issuancePath, issuanceTypes, previewLink } from '../data/issuances.js'
import useLoad from '../hooks/useLoad.js'
import MessagePage from './MessagePage.jsx'

const OTHERS = 4
const linkStyle = 'font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-school-gold'

function Issuance({ item, items }) {
  const { title, plural, path } = issuanceTypes[item.type]
  const name = issuanceName(item)
  const others = items.filter((other) => other.id !== item.id).slice(0, OTHERS)

  return (
    <article>
      <PageHeader title={name} note={item.title} />
      <div className="mx-auto w-full max-w-6xl px-4 pt-6 pb-14 xl:max-w-[86rem] xl:pt-[2rem]">
        <nav aria-label="Breadcrumb" className="mb-5 text-school-lilac">
          <ol className="flex flex-wrap items-center gap-2">
            <li>Issuances</li>
            <li aria-hidden="true">/</li>
            <li>
              <Link to={path} className={linkStyle}>
                {title}
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page">{name}</li>
          </ol>
        </nav>
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_19rem] xl:grid-cols-[minmax(0,1fr)_22rem]">
          <section aria-label="PDF" className="overflow-hidden rounded-[0.75rem] border border-school-lavender bg-white">
            <iframe
              src={previewLink(item)}
              title={`PDF of ${name}`}
              allow="autoplay"
              className="block h-[75vh] min-h-[28rem] w-full"
            />
            <p className="border-t border-school-lavender px-4 py-3 text-sm text-school-lilac">
              If the file does not appear, open it in Google Drive.
            </p>
          </section>
          <aside className="grid gap-5">
            <dl className="grid gap-3.5 rounded-[0.75rem] border border-school-lavender bg-white p-5">
              {[
                ['Type', issuanceTypes[item.type].label],
                ['Number', item.number],
                ['Series of', item.year],
              ].map(([label, value]) => (
                <div key={label} className="border-l-4 border-school-gold pl-3.5">
                  <dt className="text-[0.95rem] text-school-lilac">{label}</dt>
                  <dd className="text-lg font-semibold">{value}</dd>
                </div>
              ))}
              <div className="mt-1 flex flex-col gap-2.5">
                <PdfLink item={item} name={name} label="Open in Google Drive" />
                <Link
                  to={path}
                  className="flex items-center justify-center gap-2 rounded-lg bg-school-navy px-4.5 py-2 font-semibold text-white hover:bg-school-violet focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-school-gold"
                >
                  <Icon name="chevronLeft" className="size-4" />
                  All {plural}
                </Link>
              </div>
            </dl>
            {others.length > 0 && (
              <section className="rounded-[0.75rem] border border-school-lavender bg-white p-5">
                <h2 className="font-heading text-xl font-bold">Other {plural}</h2>
                <ul className="mt-2 divide-y divide-school-lavender">
                  {others.map((other) => (
                    <li key={other.id} className="py-2.5">
                      <Link to={issuancePath(other)} className={`block ${linkStyle}`}>
                        <span className="block text-sm font-medium text-school-lilac">{issuanceName(other)}</span>
                        {other.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </aside>
        </div>
      </div>
    </article>
  )
}

// One memorandum or order, with its PDF shown inside the page.
export default function IssuancePage({ type }) {
  const { year, number } = useParams()
  const load = useLoad(`/public/issuances?type=${type}`)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [year, number])

  return (
    <LoadState load={load}>
      {(items) => {
        const item = items.find((one) => String(one.year) === year && String(one.number) === number)
        if (!item) {
          return <MessagePage title="Not found" message={`This ${issuanceTypes[type].label.toLowerCase()} is not on the list. It may have been removed.`} />
        }
        return <Issuance item={item} items={items} />
      }}
    </LoadState>
  )
}
