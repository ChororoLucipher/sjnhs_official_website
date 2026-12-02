import { useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import Field from '../components/Field.jsx'
import LoadState from '../components/LoadState.jsx'
import PageHeader from '../components/PageHeader.jsx'
import Pagination from '../components/Pagination.jsx'
import PdfLink from '../components/PdfLink.jsx'
import { findIssuances, issuanceName, issuancePath, issuanceTypes, yearOptions } from '../data/issuances.js'
import useLoad from '../hooks/useLoad.js'

const PER_PAGE = 20

// The public list of memorandums, or of orders, 20 at a time.
export default function IssuancesPage({ type }) {
  const { title, plural } = issuanceTypes[type]
  const load = useLoad(`/public/issuances?type=${type}`)
  const [text, setText] = useState('')
  const [year, setYear] = useState('')
  const top = useRef(null)
  // The page number is in the address, so Back returns to the same page.
  const [params, setParams] = useSearchParams()
  const asked = Math.max(1, Number.parseInt(params.get('page'), 10) || 1)
  const setPage = (number, scroll = true) => {
    setParams(number > 1 ? { page: String(number) } : {}, { replace: !scroll })
    if (scroll) top.current?.scrollIntoView({ block: 'start' })
  }
  const filter = (set) => (event) => {
    set(event.target.value)
    setPage(1, false)
  }

  return (
    <>
      <PageHeader title={title} note={`School ${plural} of San Juan National High School`} />
      <div ref={top} className="mx-auto w-full max-w-5xl scroll-mt-4 px-4 pt-8 pb-14 xl:max-w-[74rem] xl:pt-[2.4rem]">
        <LoadState load={load}>
          {(items) => {
            const found = findIssuances(items, { text, year })
            const pages = Math.max(1, Math.ceil(found.length / PER_PAGE))
            const page = Math.min(asked, pages)
            const shown = found.slice((page - 1) * PER_PAGE, page * PER_PAGE)
            const first = (page - 1) * PER_PAGE + 1
            if (!items.length) return <p className="py-6 text-lg">No {plural} have been posted yet.</p>
            return (
              <>
                <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_12rem]">
                  <Field label="Search number or title" type="search" value={text} onChange={filter(setText)} />
                  <Field label="Year" options={yearOptions(items)} value={year} onChange={filter(setYear)} />
                </div>
                <p role="status" className="mt-4 text-school-lilac">
                  {found.length > PER_PAGE
                    ? `Showing ${first} to ${first + shown.length - 1} of ${found.length} ${plural}`
                    : `${found.length} ${found.length === 1 ? issuanceTypes[type].label.toLowerCase() : plural}`}
                </p>
                <ul className="mt-2 divide-y divide-school-lavender rounded-[0.75rem] border border-school-lavender bg-white">
                  {shown.map((item) => (
                    <li key={item.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between xl:px-[1.4rem]">
                      <Link
                        to={issuancePath(item)}
                        className="group min-w-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-school-gold"
                      >
                        <span className="block font-heading font-bold text-school-lilac xl:text-[1.1rem]">{issuanceName(item)}</span>
                        <span className="block text-lg font-semibold break-words group-hover:underline xl:text-[1.25rem]">{item.title}</span>
                      </Link>
                      <PdfLink item={item} name={issuanceName(item)} />
                    </li>
                  ))}
                  {!shown.length && <li className="p-4">No {plural} match.</li>}
                </ul>
                <Pagination page={page} pages={pages} onChange={setPage} label={`Pages of ${plural}`} />
              </>
            )
          }}
        </LoadState>
      </div>
    </>
  )
}
