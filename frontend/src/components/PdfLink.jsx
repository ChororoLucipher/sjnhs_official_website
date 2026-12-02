import Icon from './Icon.jsx'

// Opens the PDF in Google Drive, in a new tab.
export default function PdfLink({ item, name, small = false, label = 'Open PDF' }) {
  return (
    <a
      href={item.link}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border-school-navy bg-white font-semibold whitespace-nowrap text-school-navy hover:bg-school-lavender/60 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-school-gold ${
        small ? 'border px-3 py-1 text-sm' : 'border-2 px-4.5 py-2'
      }`}
    >
      <Icon name="document" className={small ? 'size-4' : 'size-5'} />
      {label}
      <span className="sr-only"> of {name}, opens in a new tab</span>
    </a>
  )
}
