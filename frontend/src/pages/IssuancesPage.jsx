import { useState } from 'react'
import { Link } from 'react-router'
import Field from '../components/Field.jsx'
import LoadState from '../components/LoadState.jsx'
import PageHeader from '../components/PageHeader.jsx'
import PdfLink from '../components/PdfLink.jsx'
import { findIssuances, issuanceName, issuancePath, issuanceTypes, yearOptions } from '../data/issuances.js'
import useLoad from '../hooks/useLoad.js'

// The public list of memorandums, or of orders.
export default function IssuancesPage({ type }) {
  const { title, plural } = issuanceTypes[type]
  const load = useLoad(`/public/issuances?type=${type}`)
  const [text, setText] = useState('')
  const [year, setYear] = useState('')

  return (
    <>
      <PageHeader title={title} note={`School ${plural} of San Juan National High School`} />
      <div className="mx-auto w-full max-w-5xl px-4 pt-8 pb-14 xl:max-w-[74rem] xl:pt-[2.4rem]">
        <LoadState load={load}>
          {(items) => {
            const shown = findIssuances(items, { text, year })
            if (!items.length) return <p className="py-6 text-lg">No {plural} have been posted yet.</p>
            return (
              <>
                <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_12rem]">
                  <Field label="Search number or title" type="search" value={text} onChange={(event) => setText(event.target.value)} />
                  <Field label="Year" options={yearOptions(items)} value={year} onChange={(event) => setYear(event.target.value)} />
                </div>
                <p role="status" className="mt-4 text-school-lilac">
                  {shown.length} {shown.length === 1 ? issuanceTypes[type].label.toLowerCase() : plural}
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
              </>
            )
          }}
        </LoadState>
      </div>
    </>
  )
}
