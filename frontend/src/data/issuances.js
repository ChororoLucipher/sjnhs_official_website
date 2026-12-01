export const issuanceTypes = {
  memorandum: { label: 'Memorandum', title: 'Memorandum', plural: 'memorandums' },
  order: { label: 'Order', title: 'Orders', plural: 'orders' },
}
export const issuanceName = (item) => `${issuanceTypes[item.type].label} No. ${item.number}, s. ${item.year}`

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
