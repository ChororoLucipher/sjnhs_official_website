// A turning ring in the current text color. The text beside it tells screen readers what is happening.
export default function Spinner({ className = 'size-5 border-3' }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 animate-spin rounded-full border-current border-t-transparent motion-reduce:animate-pulse ${className}`}
    />
  )
}
