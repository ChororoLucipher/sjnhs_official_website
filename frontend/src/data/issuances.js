export const issuanceTypes = {
  memorandum: { label: 'Memorandum', title: 'Memorandum', plural: 'memorandums', path: '/issuances/memorandum' },
  order: { label: 'Order', title: 'Orders', plural: 'orders', path: '/issuances/orders' },
}
export const issuanceName = (item) => `${issuanceTypes[item.type].label} No. ${item.number}, s. ${item.year}`

export const issuancePath = (item) => `${issuanceTypes[item.type].path}/${item.year}/${item.number}`
// Google Drive's own viewer, shown inside the page.
export const previewLink = (item) => item.link.replace(/\/view(\?|$)/, '/preview$1')

export function findIssuances(items, { text = '', year = '' }) {
  const search = text.trim().toLowerCase()
  return items.filter(
    (item) =>
      (!year || String(item.year) === year) &&
      (!search || `${issuanceName(item)} ${item.title}`.toLowerCase().includes(search)),
  )
}
export const yearOptions = (items) => [
  { value: '', label: 'All years' },
  ...[...new Set(items.map((item) => item.year))].sort((a, b) => b - a).map((year) => ({ value: String(year), label: String(year) })),
]
