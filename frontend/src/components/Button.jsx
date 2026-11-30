import { Link } from 'react-router'
import Delayed from './Delayed.jsx'
import Spinner from './Spinner.jsx'

const styles = {
  main: 'border-school-navy bg-school-navy text-white hover:bg-school-violet',
  plain: 'border-school-navy bg-white text-school-navy hover:bg-school-lavender/60',
}
const sizes = { normal: 'border-2 px-4.5 py-2', small: 'border px-3 py-1 text-sm' }

// Renders a link when `to` is given, otherwise a button.
export default function Button({ to, look = 'main', size = 'normal', busy = false, className = '', children, ...rest }) {
  const classes = `inline-block cursor-pointer rounded-lg text-center font-semibold whitespace-nowrap focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-school-gold disabled:cursor-wait disabled:opacity-70 ${styles[look]} ${sizes[size]} ${className}`

  if (to) {
    return (
      <Link to={to} className={classes} {...rest}>
        {children}
      </Link>
    )
  }
  return (
    <button type="button" disabled={busy} className={classes} {...rest}>
      {busy ? (
        <Delayed fallback={children}>
          <span role="status" className="inline-flex items-center gap-2">
            <Spinner className="size-4 border-2" />
            Please wait…
          </span>
        </Delayed>
      ) : (
        children
      )}
    </button>
  )
}
