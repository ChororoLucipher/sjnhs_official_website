import Icon from './Icon.jsx'

const NEAR = 1 // Pages shown on each side of the current one.

// 1 … 4 5 6 … 12
function pageList(page, pages) {
  const list = []
  for (let number = 1; number <= pages; number += 1) {
    if (number === 1 || number === pages || Math.abs(number - page) <= NEAR) list.push(number)
    else if (list.at(-1) !== '…') list.push('…')
  }
  return list
}

const base =
  'flex min-w-10 items-center justify-center gap-1.5 rounded-lg border px-3 py-2 font-semibold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-school-gold'

export default function Pagination({ page, pages, onChange, label = 'Pages' }) {
  if (pages <= 1) return null
  const go = (number) => () => onChange(number)
  const arrow = `${base} border-school-navy bg-white text-school-navy enabled:cursor-pointer enabled:hover:bg-school-lavender/60 disabled:opacity-40`

  return (
    <nav aria-label={label} className="mt-6 flex flex-wrap items-center justify-center gap-2">
      <button type="button" disabled={page === 1} onClick={go(page - 1)} className={arrow}>
        <Icon name="chevronLeft" className="size-4" />
        <span className="max-sm:sr-only">Previous</span>
      </button>
      <ul className="flex flex-wrap items-center gap-2">
        {pageList(page, pages).map((number, index) =>
          number === '…' ? (
            <li key={`gap${index}`} aria-hidden="true" className="px-1 text-school-lilac">
              …
            </li>
          ) : (
            <li key={number}>
              <button
                type="button"
                onClick={go(number)}
                aria-current={number === page ? 'page' : undefined}
                aria-label={`Page ${number}`}
                className={`${base} cursor-pointer ${
                  number === page ? 'border-school-navy bg-school-navy text-white' : 'border-school-lavender bg-white text-school-navy hover:bg-school-lavender/60'
                }`}
              >
                {number}
              </button>
            </li>
          ),
        )}
      </ul>
      <button type="button" disabled={page === pages} onClick={go(page + 1)} className={arrow}>
        <span className="max-sm:sr-only">Next</span>
        <Icon name="chevronRight" className="size-4" />
      </button>
    </nav>
  )
}
