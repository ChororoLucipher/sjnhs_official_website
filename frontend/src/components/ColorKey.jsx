export default function ColorKey({ color, className = '' }) {
  return <i aria-hidden="true" className={`inline-block size-2.75 shrink-0 rounded-[3px] ${color} ${className}`} />
}
